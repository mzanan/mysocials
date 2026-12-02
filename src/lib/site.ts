const vercelProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
  vercelProductionUrl ||
  'http://localhost:3030'
).replace(/\/$/, '')

export const SITE_HOST = new URL(SITE_URL).host

export const CONTACT_EMAIL = 'hello@livemural.app'

export const SITE_NAME = 'Livemural'
export const SITE_DESCRIPTION = 'One beautiful page for all your links.'
