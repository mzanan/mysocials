'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  PREVIEW_PING_MESSAGE,
  PREVIEW_READY_MESSAGE,
  dashboardToPublicProfile,
  postPreviewProfile,
} from '@/lib/profile/fromDashboard'
import type { DashboardData } from '@/types/dashboard'
import { useDashboardStore } from './DashboardStore'

const UPDATE_DEBOUNCE_MS = 300

export function useLivePreview(data: DashboardData) {
  const { tabs, links } = useDashboardStore()
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [loaded, setLoaded] = useState(false)
  const profile = useMemo(() => dashboardToPublicProfile(data, tabs, links), [data, tabs, links])
  const profileRef = useRef(profile)

  useEffect(() => {
    profileRef.current = profile
  }, [profile])

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return
      if (e.source !== frameRef.current?.contentWindow) return
      if ((e.data as { type?: unknown } | null)?.type !== PREVIEW_READY_MESSAGE) return
      postPreviewProfile(frameRef.current?.contentWindow, profileRef.current)
      setLoaded(true)
    }
    window.addEventListener('message', onMessage)
    frameRef.current?.contentWindow?.postMessage(
      { type: PREVIEW_PING_MESSAGE },
      window.location.origin,
    )
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    if (!loaded) return
    const id = setTimeout(
      () => postPreviewProfile(frameRef.current?.contentWindow, profile),
      UPDATE_DEBOUNCE_MS,
    )
    return () => clearTimeout(id)
  }, [profile, loaded])

  return { frameRef, loaded }
}
