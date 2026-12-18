'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useInstagramConnect, type ConnectInstagram } from '@/hooks/useInstagramConnect'

const InstagramConnectContext = createContext<ConnectInstagram | null>(null)

export function InstagramConnectProvider({ children }: { children: ReactNode }) {
  const connectInstagram = useInstagramConnect()
  return (
    <InstagramConnectContext.Provider value={connectInstagram}>
      {children}
    </InstagramConnectContext.Provider>
  )
}

export function useConnectInstagram(): ConnectInstagram {
  const connectInstagram = useContext(InstagramConnectContext)
  if (!connectInstagram) {
    throw new Error('useConnectInstagram must be used inside InstagramConnectProvider')
  }
  return connectInstagram
}
