# mySocials

Multi-user link-in-bio SaaS. Users sign up, build a profile (avatar, bio, accent, theme) with tabs of photo grids or video walls plus links, then subscribe to publish it at `/<username>`.

Live: [links.itsmatias.com](https://links.itsmatias.com)

## Features

- Email-first auth (email + password, optional Google) with better-auth.
- Dashboard editor for profile, tabs, media and links with a live phone preview of the public page; tabs, media and links reorder by drag and drop.
- Links: 16 preset networks from an `@handle`, or custom title/URL/icon.
- Media: images compressed client-side and normalized with `sharp`; videos transcoded in the browser (WebCodecs) and uploaded straight to R2.
- Instagram import (Apify scraper), one import per user every 7 days.
- Public page with animated photo grid or video wall background, light/dark theme per profile.
- Paid publishing via Polar ($3/mo); viewing is never gated.
- SEO: sitemap of published profiles, per-profile JSON-LD, `llms.txt`, AI crawlers allowed; owners can hide their page from search engines (`noindex`).
- Privacy-first analytics: PostHog EU with a cookie consent banner; append `?notrack=1` to any URL to exclude your browser.
- Optional LLM dashboard agent (Groq).

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, motion, better-auth, Drizzle + Postgres (Neon, row-level security), Polar, Cloudflare R2, dnd-kit.

## Setup

Requires Node.js 20+.

```bash
npm install
npm run db:migrate   # as the owner role (DATABASE_URL_OWNER)
npm run db:create-app-role
npm run dev
```

Opens on [http://localhost:3030](http://localhost:3030) (the port must match `NEXT_PUBLIC_BETTER_AUTH_URL`).

### Environment

Secrets live in Infisical (`.infisical.json`). Minimum for local dev:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | runtime role (member of `app_rw`, no RLS bypass), pooled host; the only DB variable in Vercel |
| `DATABASE_URL_OWNER` | owner role, direct host; local only, for migrations and scripts |
| `APP_ROLE_NAME`, `APP_ROLE_PASSWORD` | read by `db:create-app-role` to create or update the runtime role |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_BETTER_AUTH_URL` | auth |
| `NEXT_PUBLIC_SITE_URL` | canonical site URL |
| `STORAGE_DRIVER` | `local` (dev) or `r2` (prod) |

Optional features activate only when their variables are set:

- Google login: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- R2 storage: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL`
- Billing: `POLAR_ACCESS_TOKEN`, `POLAR_PRODUCT_ID`, `POLAR_SERVER`, `POLAR_WEBHOOK_SECRET`
- Instagram import: `IG_PROVIDER`, `APIFY_TOKEN`, `APIFY_ACTOR` (or `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` for the official provider)
- Email: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- AI agent: `GROQ_API_KEY` or `AGENT_API_KEY`, `AGENT_BASE_URL`, `AGENT_MODEL`
- Analytics: `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` (PostHog EU, production only, proxied through `/relay`). Cookie consent banner with `cookieless_mode: "on_reject"`: requires **Cookieless server hash mode** enabled in the PostHog project settings.

## Scripts

```bash
npm run dev          # dev server on port 3030
npm run build        # production build
npm run start        # serve the build
npm run lint         # eslint
npm test             # RLS and data-layer tests on an embedded Postgres
npm run format       # prettier
npm run db:generate  # drizzle migration from schema
npm run db:migrate   # apply migrations
npm run db:studio    # drizzle studio
npm run db:copy-turso  # one-shot Turso copy: dry run by default, --apply commits
npm run make-admin <email>
```

## License

MIT
