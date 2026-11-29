import { NextResponse } from 'next/server'

import { createDeletionCode } from '@/lib/ig/deletionCode'
import { removeInstagramConnection } from '@/lib/ig/removeConnection'
import { readSignedRequest } from '@/lib/ig/signedRequest'
import { SITE_URL } from '@/lib/site'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const payload = await readSignedRequest(req)
  if (!payload?.user_id) return NextResponse.json({ error: 'Invalid signed_request' }, { status: 400 })
  const removed = await removeInstagramConnection(String(payload.user_id))
  const code = createDeletionCode()
  console.info('[ig-data-deletion]', { igUserId: String(payload.user_id), removed, code })
  return NextResponse.json({
    url: `${SITE_URL}/data-deletion?code=${code}`,
    confirmation_code: code,
  })
}
