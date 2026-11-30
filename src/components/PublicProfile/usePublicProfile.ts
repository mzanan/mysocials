'use client'

import { useState, type MouseEvent } from 'react'
import { isInteractiveTarget } from '@/lib/dom'
import type { LinkPublic, ProfilePublic, TabPublic } from '@/types/profile'

export const iconContainerClasses = 'w-8 h-8 flex items-center justify-center'

export function usePublicProfile(profile: ProfilePublic) {
  const tabs = profile.tabs
  const [activeTabId, setActiveTabId] = useState<string>(tabs[0]?.id ?? '')

  const activeTab: TabPublic | undefined = tabs.find((t) => t.id === activeTabId) ?? tabs[0]
  const links: LinkPublic[] = activeTab?.links ?? []

  const [cardHidden, setCardHidden] = useState(false)
  const toggleCard = () => setCardHidden((h) => !h)
  const handleStageClick = (e: MouseEvent) => {
    if (!isInteractiveTarget(e.target)) toggleCard()
  }

  const handleLinkClick = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return {
    profile,
    tabs,
    activeTab,
    activeTabId,
    setActiveTabId,
    links,
    handleLinkClick,
    cardHidden,
    toggleCard,
    handleStageClick,
  }
}
