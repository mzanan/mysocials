'use client'

import { useEffect, useState } from 'react'
import {
  PREVIEW_PING_MESSAGE,
  PREVIEW_READY_MESSAGE,
  PREVIEW_UPDATE_MESSAGE,
} from '@/lib/profile/fromDashboard'
import type { ProfilePublic } from '@/types/profile'

export function usePreviewProfile(initial: ProfilePublic) {
  const [profile, setProfile] = useState(initial)

  useEffect(() => {
    function announceReady() {
      if (window.parent === window) return
      window.parent.postMessage({ type: PREVIEW_READY_MESSAGE }, window.location.origin)
    }
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return
      const data = e.data as { type?: unknown; profile?: ProfilePublic } | null
      if (data?.type === PREVIEW_PING_MESSAGE) announceReady()
      if (data?.type === PREVIEW_UPDATE_MESSAGE && data.profile) setProfile(data.profile)
    }
    window.addEventListener('message', onMessage)
    announceReady()
    return () => window.removeEventListener('message', onMessage)
  }, [])

  return profile
}
