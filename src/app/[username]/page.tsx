import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PublicProfile } from '@/components/PublicProfile/PublicProfile'
import { JsonLd } from '@/components/ui/JsonLd'
import { getPublicProfileByUsername } from '@/lib/profile/getPublicProfile'
import { profileJsonLd } from '@/lib/seo'
import { SITE_NAME } from '@/lib/site'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ username: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username } = await params
  const profile = await getPublicProfileByUsername(username)
  if (!profile) return { title: 'Not found' }
  const name = profile.displayName || `@${profile.username}`
  const description = profile.bio ?? `${name} — all links in one place`
  return {
    title: name,
    description,
    openGraph: {
      type: 'profile',
      siteName: SITE_NAME,
      locale: 'en_US',
      title: name,
      description,
    },
    alternates: { canonical: `/${profile.username}` },
    ...(profile.hideFromSearch ? { robots: { index: false, follow: true } } : {}),
  }
}

export default async function UserPage({ params }: Params) {
  const { username } = await params
  const profile = await getPublicProfileByUsername(username)
  if (!profile) notFound()
  return (
    <>
      <JsonLd data={profileJsonLd(profile)} />
      <PublicProfile profile={profile} />
    </>
  )
}
