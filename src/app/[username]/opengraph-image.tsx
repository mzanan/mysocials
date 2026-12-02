import { ImageResponse } from 'next/og'
import { OgMural } from '@/components/OgMural/OgMural'
import { OG_SIZE, loadMuralTiles, toPngDataUrl } from '@/lib/og/tiles'
import { profilePhotoUrls } from '@/lib/og/profilePhotos'
import { getPublicProfileByUsername } from '@/lib/profile/getPublicProfile'
import { SITE_NAME } from '@/lib/site'
import { SITE_HOST } from '@/lib/site'

export const alt = `A ${SITE_NAME} page`
export const size = OG_SIZE
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const profile = await getPublicProfileByUsername(username)
  const sources = profile ? profilePhotoUrls(profile) : []
  const [tiles, avatar] = await Promise.all([
    loadMuralTiles(sources),
    profile?.avatarUrl
      ? toPngDataUrl(profile.avatarUrl, 132).catch(() => null)
      : toPngDataUrl('/app-icon-1024.png', 132),
  ])
  const title = profile?.displayName || (profile ? `@${profile.username}` : SITE_NAME)
  return new ImageResponse(
    <OgMural
      tiles={tiles}
      title={title}
      subtitle={`${SITE_HOST}/${profile?.username ?? username}`}
      avatar={avatar}
      avatarRound={Boolean(profile?.avatarUrl)}
    />,
    { ...OG_SIZE },
  )
}
