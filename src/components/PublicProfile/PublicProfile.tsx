'use client'

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react'
import { LazyMotion, domAnimation, m } from 'motion/react'
import { Eye, EyeOff, Moon, Sun } from 'lucide-react'
import { usePublicProfile } from './usePublicProfile'
import { ProfileCard } from './ProfileCard'
import { PersonalBackground } from '@/components/Backgrounds/PersonalBackground/PersonalBackground'
import { VideoWall } from '@/components/Backgrounds/VideoWall/VideoWall'
import { BrandFooter } from '@/components/ui/BrandFooter'
import { Button } from '@/components/ui/button'
import { SignupCta } from '@/components/ui/SignupCta'
import type { Theme } from '@/lib/appearance'
import type { ProfilePublic } from '@/types/profile'

const PUB_THEME_KEY = 'ms-pub-theme'
const pubThemeListeners = new Set<() => void>()
function subscribePubTheme(cb: () => void) {
  pubThemeListeners.add(cb)
  return () => pubThemeListeners.delete(cb)
}
function getPubTheme(): Theme | null {
  try {
    const t = localStorage.getItem(PUB_THEME_KEY)
    return t === 'dark' || t === 'light' ? t : null
  } catch {
    return null
  }
}
function setPubTheme(next: Theme) {
  try {
    localStorage.setItem(PUB_THEME_KEY, next)
  } catch {}
  pubThemeListeners.forEach((l) => l())
}

export function PublicProfile({ profile }: { profile: ProfilePublic }) {
  const {
    tabs,
    activeTabId,
    setActiveTabId,
    handleLinkClick,
    cardHidden,
    toggleCard,
    handleStageClick,
  } = usePublicProfile(profile)

  const [everActivated, setEverActivated] = useState<Set<string>>(() => new Set([activeTabId]))
  if (!everActivated.has(activeTabId)) {
    setEverActivated((prev) => new Set(prev).add(activeTabId))
  }

  const [showCard, setShowCard] = useState(false)
  const [cardTabId, setCardTabId] = useState(activeTabId)
  if (cardTabId !== activeTabId) {
    setCardTabId(activeTabId)
    setShowCard(false)
  }
  const revealCard = useCallback(() => setShowCard(true), [])

  const storedTheme = useSyncExternalStore(subscribePubTheme, getPubTheme, () => null)
  const theme: Theme = storedTheme ?? profile.theme
  function toggleTheme() {
    setPubTheme(theme === 'dark' ? 'light' : 'dark')
  }

  useEffect(() => {
    const t = setTimeout(() => setShowCard(true), 4000)
    return () => clearTimeout(t)
  }, [activeTabId])

  return (
    <LazyMotion features={domAnimation}>
      <div
        data-theme={theme}
        className="relative flex h-dvh flex-col items-center justify-center overflow-hidden bg-app-bg"
        style={{ ['--accent-glow' as string]: profile.accent }}
        onClick={handleStageClick}
      >
        {profile.showBranding && <SignupCta />}

        <div className="absolute right-4 top-4 z-30 flex gap-2">
          <Button
            variant="glass"
            size="icon"
            onClick={toggleCard}
            aria-label={cardHidden ? 'Show profile' : 'Hide profile'}
            aria-pressed={cardHidden}
          >
            {cardHidden ? <Eye /> : <EyeOff />}
          </Button>
          <Button variant="glass" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun /> : <Moon />}
          </Button>
        </div>

        {tabs.map((tab) =>
          everActivated.has(tab.id) ? (
            <div
              key={tab.id}
              className={
                tab.id === activeTabId ? 'visible' : 'invisible fixed inset-0 pointer-events-none'
              }
            >
              {tab.type === 'video' ? (
                <VideoWall
                  isActive={tab.id === activeTabId}
                  videos={tab.media.map((md) => ({
                    url: md.url,
                    posterUrl: md.posterUrl,
                    width: md.width,
                    height: md.height,
                  }))}
                  onReady={revealCard}
                />
              ) : (
                <PersonalBackground
                  isActive={tab.id === activeTabId}
                  initialImages={tab.media.map((md) => md.url)}
                  onReady={revealCard}
                />
              )}
            </div>
          ) : null,
        )}

        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[5] bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.6)_100%)]"
        />

        <m.div
          data-card
          className="relative z-10 flex flex-col items-center justify-center"
          style={{
            visibility: showCard ? 'visible' : 'hidden',
            pointerEvents: showCard && !cardHidden ? 'auto' : 'none',
          }}
          animate={{ scale: cardHidden ? 0.96 : 1 }}
          transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
        >
          <ProfileCard
            reveal={showCard && !cardHidden}
            profile={profile}
            tabs={tabs}
            activeTabId={activeTabId}
            setActiveTabId={setActiveTabId}
            handleLinkClick={handleLinkClick}
          />
        </m.div>

        {cardHidden && (
          <Button
            variant="glass"
            size="pill"
            onClick={toggleCard}
            className="absolute bottom-20 z-30 lg:bottom-24"
          >
            <Eye /> Show profile
          </Button>
        )}

        {profile.showBranding && <BrandFooter overlay />}
        <div aria-hidden className="grain-overlay" />
      </div>
    </LazyMotion>
  )
}
