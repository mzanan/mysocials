'use client'

import { useTransition } from 'react'
import { disconnectInstagram } from '../actions'
import { toast } from '@/lib/toast'

export function useInstagramDisconnect() {
  const [pending, startTransition] = useTransition()

  function disconnect() {
    startTransition(async () => {
      const res = await disconnectInstagram().catch(() => null)
      if (res?.ok) toast.success('Instagram disconnected')
      else toast.error("We couldn't disconnect Instagram. Try again.")
    })
  }

  return { pending, disconnect }
}
