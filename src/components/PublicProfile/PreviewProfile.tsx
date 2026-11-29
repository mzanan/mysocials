'use client'

import type { ProfilePublic } from '@/types/profile'
import { PublicProfile } from './PublicProfile'
import { usePreviewProfile } from './usePreviewProfile'

export function PreviewProfile({ initial }: { initial: ProfilePublic }) {
  const profile = usePreviewProfile(initial)
  return <PublicProfile profile={profile} />
}
