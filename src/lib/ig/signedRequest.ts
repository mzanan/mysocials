import { createHmac, timingSafeEqual } from 'node:crypto'

export type SignedRequestPayload = {
  algorithm?: string
  issued_at?: number
  user_id?: string | number
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
}

export function parseSignedRequest(signedRequest: string, secret: string): SignedRequestPayload | null {
  const [encodedSig, payload] = signedRequest.split('.')
  if (!encodedSig || !payload || !secret) return null
  const expected = createHmac('sha256', secret).update(payload).digest()
  const actual = base64UrlDecode(encodedSig)
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
  try {
    const data = JSON.parse(base64UrlDecode(payload).toString('utf8')) as SignedRequestPayload
    if (data.algorithm && data.algorithm.toUpperCase() !== 'HMAC-SHA256') return null
    return data
  } catch {
    return null
  }
}

export async function readSignedRequest(req: Request): Promise<SignedRequestPayload | null> {
  const form = await req.formData().catch(() => null)
  const signed = form?.get('signed_request')
  if (typeof signed !== 'string') return null
  return parseSignedRequest(signed, process.env.INSTAGRAM_APP_SECRET ?? '')
}
