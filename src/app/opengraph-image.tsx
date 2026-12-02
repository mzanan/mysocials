import { ImageResponse } from 'next/og'
import { OgMural } from '@/components/OgMural/OgMural'
import { OG_SIZE, loadMuralTiles, toPngDataUrl } from '@/lib/og/tiles'
import { SITE_NAME } from '@/lib/site'
import { SITE_HOST } from '@/lib/site'

export const alt = `${SITE_NAME}: your photos as a living mural, with your links on top`
export const size = OG_SIZE
export const contentType = 'image/png'

const LANDING_PHOTOS = Array.from({ length: 18 }, (_, i) => `/people/p${String(i * 3 + 1).padStart(2, '0')}.webp`)

export default async function Image() {
  const [tiles, logo] = await Promise.all([
    loadMuralTiles(LANDING_PHOTOS),
    toPngDataUrl('/app-icon-1024.png', 132),
  ])
  return new ImageResponse(
    <OgMural tiles={tiles} title={SITE_NAME} subtitle={`Your photos, alive. ${SITE_HOST}`} avatar={logo} avatarRound={false} />,
    { ...OG_SIZE },
  )
}
