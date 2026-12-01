import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'

import { auth } from '@/lib/auth'
import { forUser } from '@/lib/db/scope'
import { tabs } from '@/lib/db/schema'
import { insertVideoWithinCap } from '@/lib/media-ingest'
import { checkMediaQuota } from '@/lib/media-quota'
import { mediaLimitMessage } from '@/lib/plan/limits'
import { sanitizeVideoDimensions } from '@/lib/media/video'
import { storage } from '@/lib/storage'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { tabId, clipKey, posterKey, width, height } = (await req.json().catch(() => ({}))) as {
    tabId?: string
    clipKey?: string
    posterKey?: string | null
    width?: number | null
    height?: number | null
  }
  if (!tabId || !clipKey) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const dims = sanitizeVideoDimensions(width, height)

  const prefix = `media/${session.user.id}/${tabId}/`
  if (!clipKey.startsWith(prefix) || (posterKey && !posterKey.startsWith(prefix))) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 400 })
  }

  const tab = await forUser(session.user.id).query.tabs.findFirst({
    where: and(eq(tabs.id, tabId), eq(tabs.user_id, session.user.id)),
  })
  if (!tab) return NextResponse.json({ error: 'Tab not found' }, { status: 404 })

  const quota = await checkMediaQuota(session.user.id, 'video')
  if (!quota.ok) {
    await storage.delete(clipKey).catch(() => {})
    if (posterKey) await storage.delete(posterKey).catch(() => {})
    return NextResponse.json(
      { error: quota.message },
      { status: 409 },
    )
  }

  const row = await insertVideoWithinCap({
    userId: session.user.id,
    tabId,
    maxVideos: quota.limits.videos,
    clipKey,
    posterKey: posterKey ?? null,
    width: dims?.width ?? null,
    height: dims?.height ?? null,
  })
  if (!row) {
    await storage.delete(clipKey).catch(() => {})
    if (posterKey) await storage.delete(posterKey).catch(() => {})
    return NextResponse.json(
      { error: mediaLimitMessage(quota.plan, 'video', quota.limits.videos) },
      { status: 409 },
    )
  }

  return NextResponse.json({ media: row })
}
