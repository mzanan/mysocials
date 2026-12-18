'use client'

import { useCallback, useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  IG_CONNECT_CHANNEL,
  IG_CONNECT_PATH,
  centeredPopupFeatures,
  igConnectAck,
  readIgConnectResult,
} from '@/lib/ig/connectPopup'

const POPUP_WIDTH = 520
const POPUP_HEIGHT = 720

export type ConnectInstagram = (onConnected?: () => void) => void

export function useInstagramConnect(): ConnectInstagram {
  const router = useRouter()
  const pathname = usePathname()
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => () => cleanupRef.current?.(), [])

  return useCallback(
    (onConnected?: () => void) => {
      cleanupRef.current?.()
      if (typeof BroadcastChannel === 'undefined') {
        window.location.href = IG_CONNECT_PATH
        return
      }
      const attempt = crypto.randomUUID()
      const popup = window.open(
        `${IG_CONNECT_PATH}?popup=${attempt}`,
        'ig-connect',
        centeredPopupFeatures(POPUP_WIDTH, POPUP_HEIGHT, window),
      )
      if (!popup) {
        window.location.href = IG_CONNECT_PATH
        return
      }

      const channel = new BroadcastChannel(IG_CONNECT_CHANNEL)

      function cleanup() {
        channel.close()
        cleanupRef.current = null
      }

      channel.onmessage = (e: MessageEvent) => {
        const status = readIgConnectResult(e.data, attempt)
        if (!status) return
        channel.postMessage(igConnectAck(attempt))
        cleanup()
        router.replace(`${pathname}?ig=${status}`)
        if (status !== 'connected') return
        router.refresh()
        onConnected?.()
      }

      cleanupRef.current = cleanup
    },
    [router, pathname],
  )
}
