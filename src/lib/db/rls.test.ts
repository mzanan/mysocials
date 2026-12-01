import { eq, getTableName, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  findUserIdsForInstagramUser,
  findUsernameOwner,
  listUsersForAdmin,
  publishedReader,
} from './crossUser'
import { pool } from './index'
import { getPublicProfileByUsername } from '@/lib/profile/getPublicProfile'
import { runtimeRoleProblems } from './runtimeRole'
import * as schema from './schema'
import { forUser, TENANT_TABLES } from './scope'
import { USER_SETTING } from './userContext'

const ownerPool = new Pool({ connectionString: process.env.DATABASE_URL_OWNER })
const owner = drizzle(ownerPool, { schema })
const appPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 })
const app = drizzle(appPool, { schema })

const DRAFT = 'rls-draft'
const LIVE = 'rls-live'
const TABLE_NAMES = TENANT_TABLES.map((table) => getTableName(table))
const PUBLIC_TABLES = ['profiles', 'tabs', 'media', 'links']
const PRIVATE_TABLES = ['ig_connections', 'import_jobs']

async function countAs(userId: string | null, table: string, where = sql``): Promise<number> {
  return app.transaction(async (tx) => {
    if (userId) {
      await tx.execute(sql`SELECT set_config(${USER_SETTING}, ${userId}, true)`)
    }
    const result = await tx.execute<{ n: number }>(
      sql`SELECT count(*)::int AS n FROM ${sql.identifier(table)} ${where}`,
    )
    return result.rows[0]?.n ?? 0
  })
}

async function seed(userId: string, published: boolean) {
  const scope = forUser(userId)
  await scope.insert(schema.profiles, { username: `${userId}-name`, published })
  await scope.insert(schema.tabs, { id: `${userId}-tab`, label: 'Travel' })
  await scope.insert(schema.media, {
    id: `${userId}-photo`,
    tab_id: `${userId}-tab`,
    r2_key: `media/${userId}/photo.webp`,
    url: `https://cdn.test/${userId}/photo.webp`,
  })
  await scope.insert(schema.links, [
    { id: `${userId}-global`, title: 'Site', url: 'https://example.com' },
    { id: `${userId}-tablink`, tab_id: `${userId}-tab`, title: 'Map', url: 'https://maps.test' },
  ])
  await scope.insert(schema.ig_connections, {
    ig_user_id: `ig-${userId}`,
    access_token: `token-${userId}`,
  })
  await scope.insert(schema.import_jobs, {
    id: `${userId}-job`,
    tab_id: `${userId}-tab`,
    source: 'instagram',
  })
}

beforeAll(async () => {
  const now = new Date()
  for (const id of [DRAFT, LIVE]) {
    await owner.insert(schema.user).values({
      id,
      email: `${id}@test.local`,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    })
  }
  await seed(DRAFT, false)
  await seed(LIVE, true)
})

afterAll(async () => {
  await appPool.end()
  await ownerPool.end()
  await pool().end()
})

describe('row level security', () => {
  it('is enabled with an owner policy on every tenant table', async () => {
    const result = await owner.execute<{ table: string; rls: boolean; policies: number }>(sql`
      SELECT c.relname AS table, c.relrowsecurity AS rls,
        (SELECT count(*)::int FROM pg_policies p
          WHERE p.tablename = c.relname AND 'app_rw' = ANY (p.roles)) AS policies
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'`)
    const byName = new Map(result.rows.map((row) => [row.table, row]))
    for (const name of TABLE_NAMES) {
      expect(byName.get(name)?.rls, name).toBe(true)
      expect(byName.get(name)?.policies ?? 0, name).toBeGreaterThan(0)
    }
  })

  it('shows only published pages to a query without a user', async () => {
    for (const name of PUBLIC_TABLES) {
      expect(await countAs(null, name, sql`WHERE user_id = ${DRAFT}`), name).toBe(0)
      expect(await countAs(null, name, sql`WHERE user_id = ${LIVE}`), name).toBeGreaterThan(0)
    }
    for (const name of PRIVATE_TABLES) {
      expect(await countAs(null, name), name).toBe(0)
    }
  })

  it('never shows another user’s private rows, published or not', async () => {
    for (const name of PRIVATE_TABLES) {
      expect(await countAs(DRAFT, name, sql`WHERE user_id IS DISTINCT FROM ${DRAFT}`), name).toBe(0)
      expect(await countAs(LIVE, name, sql`WHERE user_id IS DISTINCT FROM ${LIVE}`), name).toBe(0)
    }
    for (const name of PUBLIC_TABLES) {
      expect(await countAs(LIVE, name, sql`WHERE user_id = ${DRAFT}`), name).toBe(0)
    }
    expect(await countAs(DRAFT, 'links')).toBe(4)
  })

  it('rejects writing, moving or editing rows of another user', async () => {
    const asDraft = <R>(run: (tx: Parameters<Parameters<typeof app.transaction>[0]>[0]) => Promise<R>) =>
      app.transaction(async (tx) => {
        await tx.execute(sql`SELECT set_config(${USER_SETTING}, ${DRAFT}, true)`)
        return run(tx)
      })
    await expect(
      asDraft((tx) => tx.insert(schema.tabs).values({ user_id: LIVE, label: 'planted' })),
    ).rejects.toThrow()
    await expect(
      asDraft((tx) =>
        tx.update(schema.tabs).set({ user_id: LIVE }).where(eq(schema.tabs.id, `${DRAFT}-tab`)),
      ),
    ).rejects.toThrow()
    const edited = await asDraft((tx) =>
      tx
        .update(schema.tabs)
        .set({ label: 'hijacked' })
        .where(eq(schema.tabs.id, `${LIVE}-tab`))
        .returning({ id: schema.tabs.id }),
    )
    expect(edited).toEqual([])
    const removed = await asDraft((tx) =>
      tx.delete(schema.media).where(eq(schema.media.id, `${LIVE}-photo`)).returning({ id: schema.media.id }),
    )
    expect(removed).toEqual([])
  })

  it('rejects media or links pointing at another user’s tab', async () => {
    await expect(
      forUser(DRAFT).insert(schema.media, {
        tab_id: `${LIVE}-tab`,
        r2_key: 'planted',
        url: 'https://cdn.test/planted',
      }),
    ).rejects.toThrow()
    await expect(
      forUser(DRAFT).insert(schema.links, {
        tab_id: `${LIVE}-tab`,
        title: 'planted',
        url: 'https://planted.test',
      }),
    ).rejects.toThrow()
  })

  it('does not leak the user to the next query on the same connection', async () => {
    expect(await countAs(DRAFT, 'ig_connections')).toBe(1)
    const after = await app.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM ig_connections`)
    expect(after.rows[0]?.n).toBe(0)
  })

  it('keeps the runtime role isolated and flags the owner', async () => {
    expect(await runtimeRoleProblems()).toEqual([])
    expect(await runtimeRoleProblems(owner)).not.toEqual([])
  })
})

describe('reads across users', () => {
  it('loads a published page with its tabs, media and links', async () => {
    const page = await publishedReader().query.profiles.findFirst({
      where: eq(schema.profiles.user_id, LIVE),
      with: { tabs: { with: { media: true, links: true } }, links: true },
    })
    expect(page?.tabs[0]?.media).toHaveLength(1)
    expect(page?.tabs[0]?.links).toHaveLength(1)
    expect(page?.links).toHaveLength(2)
  })

  it('answers a malformed username with no page instead of an error', async () => {
    expect(await getPublicProfileByUsername(`${LIVE}\u0000-name`)).toBeNull()
    expect(await getPublicProfileByUsername(`${LIVE}-name`)).toBeNull()
  })

  it('hides a draft page', async () => {
    const page = await publishedReader().query.profiles.findFirst({
      where: eq(schema.profiles.user_id, DRAFT),
    })
    expect(page).toBeUndefined()
  })

  it('finds the owner of any username, drafts included', async () => {
    expect(await findUsernameOwner(`${DRAFT.toUpperCase()}-NAME`)).toBe(DRAFT)
    expect(await findUsernameOwner('missing')).toBeNull()
  })

  it('finds the users of an Instagram account only by its id', async () => {
    expect(await findUserIdsForInstagramUser(`ig-${DRAFT}`)).toEqual([DRAFT])
    expect(await findUserIdsForInstagramUser('ig-missing')).toEqual([])
  })

  it('lists every user for the admin page', async () => {
    const rows = await listUsersForAdmin(10)
    expect(rows.map((row) => row.id)).toEqual(expect.arrayContaining([DRAFT, LIVE]))
    expect(rows.find((row) => row.id === DRAFT)?.username).toBe(`${DRAFT}-name`)
    expect(rows[0]?.createdAt).toBeInstanceOf(Date)
  })
})
