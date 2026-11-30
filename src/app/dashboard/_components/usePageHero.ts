'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setPublished, updateSearchVisibility } from '../actions'
import { toast } from '@/lib/toast'
import type { DashboardData } from '@/types/dashboard'
import { useCheckout } from './useCheckout'

export function usePageHero(data: DashboardData, billingEnabled: boolean) {
  const router = useRouter()
  const [published, setPublishedState] = useState(data.published)
  const [hideFromSearch, setHideFromSearch] = useState(data.hideFromSearch)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const { checkout, loading: checkoutLoading } = useCheckout()

  const showUpgrade = billingEnabled && data.plan === 'free'

  function togglePublished() {
    setError(null)
    const next = !published
    startTransition(async () => {
      const res = await setPublished(next)
      if (!res.ok) {
        setError(res.error)
        return
      }
      setPublishedState(next)
      router.refresh()
    })
  }

  function toggleHideFromSearch(hidden: boolean) {
    const previous = hideFromSearch
    setHideFromSearch(hidden)
    startTransition(async () => {
      const res = await updateSearchVisibility(hidden)
      if (res.ok) {
        router.refresh()
      } else {
        setHideFromSearch(previous)
        toast.error(res.error)
      }
    })
  }

  return {
    published,
    hideFromSearch,
    error,
    pending,
    showUpgrade,
    checkout,
    checkoutLoading,
    togglePublished,
    toggleHideFromSearch,
  }
}
