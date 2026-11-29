import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const ID_LENGTH = 12
const CODE_PATTERN = /^[0-9a-f]{28}$/

function sign(id: string): string {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('BETTER_AUTH_SECRET is not set')
  return createHmac('sha256', secret).update(`ig-deletion:${id}`).digest('hex').slice(0, 16)
}

export function createDeletionCode(): string {
  const id = randomBytes(ID_LENGTH / 2).toString('hex')
  return `${id}${sign(id)}`
}

export function isDeletionCode(code: string | undefined): code is string {
  if (!code || !CODE_PATTERN.test(code)) return false
  const expected = Buffer.from(sign(code.slice(0, ID_LENGTH)))
  const actual = Buffer.from(code.slice(ID_LENGTH))
  return timingSafeEqual(actual, expected)
}
