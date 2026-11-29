'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useInstagramConnect } from '@/hooks/useInstagramConnect'
import { toast } from '@/lib/toast'

const CONNECT_ERROR = "We couldn't connect that Instagram profile."

export function useInstagramConnectButton(onConnected: () => void) {
  const router = useRouter()
  const connectWithPopup = useInstagramConnect()
  const [open, setOpen] = useState(false)
  const [username, setUsername] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function connectWithUsername() {
    const handle = username.trim()
    if (submitting || !handle) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/import/instagram/connect', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: handle }),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) {
        toast.error(data?.error ?? CONNECT_ERROR)
        return
      }
      setOpen(false)
      router.refresh()
      onConnected()
    } catch {
      toast.error(CONNECT_ERROR)
    } finally {
      setSubmitting(false)
    }
  }

  return {
    open,
    setOpen,
    username,
    setUsername,
    submitting,
    connectWithUsername,
    connectWithPopup: () => connectWithPopup(onConnected),
  }
}
