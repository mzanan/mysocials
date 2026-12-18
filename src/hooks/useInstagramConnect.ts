'use client'

import { useCallback, useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  IG_CONNECT_ACK,
  IG_CONNECT_CHANNEL,
  IG_CONNECT_MESSAGE,
  IG_CONNECT_PATH,
  centeredPopupFeatures,
  isIgConnectStatus,
} from '@/lib/ig/connectPopup'

const POPUP_WIDTH = 520
const POPUP_HEIGHT = 720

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
      if (!popup || !('BroadcastChannel' in window)) {
        popup?.close()
        window.location.href = IG_CONNECT_PATH
        return
      }

      const channel = new BroadcastChannel(IG_CONNECT_CHANNEL)

      function cleanup() {
        channel.close()
        cleanupRef.current = null
      }

      channel.onmessage = (e: MessageEvent) => {
        const data = e.data as { type?: unknown; status?: unknown } | null
        if (data?.type !== IG_CONNECT_MESSAGE || !isIgConnectStatus(data.status)) return
        channel.postMessage({ type: IG_CONNECT_ACK })
        cleanup()
        router.replace(`${pathname}?ig=${data.status}`)
        if (data.status !== 'connected') return
        router.refresh()
        onConnected?.()
      }

      cleanupRef.current = cleanup
    },
    [router, pathname],
  )
}
