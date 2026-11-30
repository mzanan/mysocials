import type { ProfilePublic } from '@/types/profile'

export function profilePhotoUrls(profile: ProfilePublic): string[] {
  return profile.tabs.flatMap((t) =>
    t.media.flatMap((m) => (m.kind === 'image' ? [m.url] : m.posterUrl ? [m.posterUrl] : [])),
  )
}
