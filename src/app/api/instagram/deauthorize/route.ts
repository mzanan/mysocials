import { NextResponse } from 'next/server'

import { removeInstagramConnection } from '@/lib/ig/removeConnection'
import { readSignedRequest } from '@/lib/ig/signedRequest'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const payload = await readSignedRequest(req)
  if (!payload?.user_id) return NextResponse.json({ error: 'Invalid signed_request' }, { status: 400 })
  const removed = await removeInstagramConnection(String(payload.user_id))
  console.info('[ig-deauthorize]', { igUserId: String(payload.user_id), removed })
  return NextResponse.json({ ok: true })
}
