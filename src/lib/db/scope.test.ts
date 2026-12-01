import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { claimImportJob, findActiveImportJob } from '@/lib/ig/importQuota'
import { insertVideoWithinCap } from '@/lib/media-ingest'
import { countUserMedia } from '@/lib/media-quota'
import * as schema from './schema'
import { forUser } from './scope'

const ownerPool = new Pool({ connectionString: process.env.DATABASE_URL_OWNER })
const owner = drizzle(ownerPool, { schema })

const USER = 'scope-user'
const OTHER = 'scope-other'
const TAB = `${USER}-tab`

beforeAll(async () => {
  const now = new Date()
  for (const id of [USER, OTHER]) {
    await owner.insert(schema.user).values({
      id,
      email: `${id}@test.local`,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    })
    await forUser(id).insert(schema.profiles, { username: `${id}-name` })
  }
  await forUser(USER).insert(schema.tabs, { id: TAB, label: 'Clips', type: 'video' })
})

afterAll(async () => {
  await ownerPool.end()
})

describe('forUser', () => {
  it('stamps the owner on insert and filters reads by it', async () => {
    await forUser(OTHER).insert(schema.tabs, { id: `${OTHER}-tab`, label: 'Other' })
    const rows = await forUser(USER).selectFrom(schema.tabs)
    expect(rows.map((row) => row.id)).toEqual([TAB])
  })

  it('refuses to change the owner of a row', () => {
    expect(() =>
      forUser(USER).update(schema.tabs, { user_id: OTHER } as never, eq(schema.tabs.id, TAB)),
    ).toThrow()
  })

  it('reorders by position on Postgres', async () => {
    await forUser(USER).insert(schema.tabs, { id: `${USER}-second`, label: 'Second', position: 1 })
    await forUser(USER).update(schema.tabs, { position: 5 }, eq(schema.tabs.id, `${USER}-second`))
    const [row] = await forUser(USER).selectFrom(schema.tabs, eq(schema.tabs.id, `${USER}-second`))
    expect(row?.position).toBe(5)
  })
})

describe('caps under concurrent requests', () => {
  it('never lets simultaneous video uploads pass the plan cap', async () => {
    const attempts = Array.from({ length: 6 }, (_, i) =>
      insertVideoWithinCap({
        userId: USER,
        tabId: TAB,
        maxVideos: 2,
        clipKey: `media/${USER}/${TAB}/clip-${i}.mp4`,
        posterKey: null,
        width: 720,
        height: 1280,
      }),
    )
    const inserted = (await Promise.all(attempts)).filter((row) => row !== null)
    expect(inserted).toHaveLength(2)
    expect(await countUserMedia(USER, 'video')).toBe(2)
    expect(new Set(inserted.map((row) => row?.position)).size).toBe(2)
  })

  it('starts only one Instagram import when two start at once', async () => {
    const claims = await Promise.all([claimImportJob(USER, TAB), claimImportJob(USER, TAB)])
    expect(claims.filter((claim) => claim.ok)).toHaveLength(1)
    expect((await findActiveImportJob(USER))?.tabId).toBe(TAB)
    expect(await findActiveImportJob(OTHER)).toBeNull()
  })
})
