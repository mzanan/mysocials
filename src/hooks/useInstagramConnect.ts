'use client'

import { useCallback, useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  IG_CONNECT_MESSAGE,
  IG_CONNECT_PATH,
  centeredPopupFeatures,
  isIgConnectStatus,
} from '@/lib/ig/connectPopup'

const POPUP_WIDTH = 520
const POPUP_HEIGHT = 720
const CLOSED_CHECK_MS = 500

export function useInstagramConnect() {
  const router = useRouter()
  const pathname = usePathname()
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => () => cleanupRef.current?.(), [])

  return useCallback(
    (onConnected?: () => void) => {
      cleanupRef.current?.()
      const popup = window.open(
        `${IG_CONNECT_PATH}?popup=1`,
        'ig-connect',
        centeredPopupFeatures(POPUP_WIDTH, POPUP_HEIGHT, window),
      )
      if (!popup) {
        window.location.href = IG_CONNECT_PATH
        return
      }

      function onMessage(e: MessageEvent) {
        if (e.origin !== window.location.origin) return
        const data = e.data as { type?: unknown; status?: unknown } | null
        if (data?.type !== IG_CONNECT_MESSAGE || !isIgConnectStatus(data.status)) return
        cleanup()
        router.replace(`${pathname}?ig=${data.status}`)
        if (data.status !== 'connected') return
        router.refresh()
        onConnected?.()
      }

      const timer = window.setInterval(() => {
        if (popup.closed) cleanup()
      }, CLOSED_CHECK_MS)

      function cleanup() {
        window.removeEventListener('message', onMessage)
        window.clearInterval(timer)
        cleanupRef.current = null
      }

      window.addEventListener('message', onMessage)
      cleanupRef.current = cleanup
    },
    [router, pathname],
  )
}
