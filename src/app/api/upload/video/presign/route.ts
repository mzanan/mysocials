import { randomUUID } from 'node:crypto'

import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'

import { auth } from '@/lib/auth'
import { forUser } from '@/lib/db/scope'
import { tabs } from '@/lib/db/schema'
import { checkMediaQuota } from '@/lib/media-quota'
import { storage } from '@/lib/storage'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { tabId } = (await req.json().catch(() => ({}))) as { tabId?: string }
  if (!tabId) return NextResponse.json({ error: 'Missing tabId' }, { status: 400 })

  const tab = await forUser(session.user.id).query.tabs.findFirst({
    where: and(eq(tabs.id, tabId), eq(tabs.user_id, session.user.id)),
  })
  if (!tab) return NextResponse.json({ error: 'Tab not found' }, { status: 404 })

  const quota = await checkMediaQuota(session.user.id, 'video')
  if (!quota.ok) {
    return NextResponse.json(
      { error: quota.message },
      { status: 409 },
    )
  }

  if (!storage.presignedPutUrl) {
    return NextResponse.json({ mode: 'local' })
  }

  const base = `media/${session.user.id}/${tabId}/${randomUUID()}`
  const clipKey = `${base}.mp4`
  const posterKey = `${base}.webp`
  const [clipUploadUrl, posterUploadUrl] = await Promise.all([
    storage.presignedPutUrl(clipKey, 'video/mp4'),
    storage.presignedPutUrl(posterKey, 'image/webp'),
  ])

  return NextResponse.json({ mode: 'r2', clipKey, clipUploadUrl, posterKey, posterUploadUrl })
}
