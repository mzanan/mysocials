'use client'

import { AnimatePresence, m } from 'motion/react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ProfileLinkButton } from './ProfileLinkButton'
import type { ProfilePublic, TabPublic } from '@/types/profile'
import { EASE_OUT_QUAD } from '@/lib/motion'

export function ProfileCard({
  profile,
  tabs,
  activeTabId,
  setActiveTabId,
  handleLinkClick,
  reveal,
}: {
  profile: ProfilePublic
  tabs: TabPublic[]
  activeTabId: string
  setActiveTabId: (id: string) => void
  handleLinkClick: (url: string) => void
  reveal: boolean
}) {
  const displayName = profile.displayName || profile.username
  const multiTab = tabs.length > 1

  return (
    <div className="relative mx-auto flex max-h-[calc(100dvh-9rem)] w-[300px] max-w-[calc(100vw-3rem)] flex-col rounded-3xl sm:w-[340px]">
      <m.div
        aria-hidden
        className="absolute inset-0 rounded-3xl shadow-glass-lg"
        initial={{ opacity: 0 }}
        animate={{ opacity: reveal ? 1 : 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT_QUAD }}
      />
      <m.div
        aria-hidden
        className="absolute inset-0 rounded-3xl border border-hairline-strong bg-app-bg/25 backdrop-blur-md backdrop-saturate-150 [box-shadow:inset_0_1px_0_0_rgba(255,255,255,0.22)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: reveal ? 1 : 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT_QUAD }}
      />
      <m.div
        className="relative flex min-h-0 flex-col p-5 sm:p-8"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: reveal ? 1 : 0, y: reveal ? 0 : 12 }}
        transition={{ duration: 0.5, ease: EASE_OUT_QUAD }}
      >
        <div className="flex shrink-0 flex-row-reverse items-center justify-center gap-4 pb-3 sm:pb-4 md:flex-col-reverse md:gap-0">
          <div className="flex min-w-0 flex-col gap-1 text-left md:gap-2 md:text-center">
            <h1 className="text-xl font-semibold tracking-tight text-fg drop-shadow-md sm:text-[1.7rem]">
              {displayName}
            </h1>
            {profile.bio && (
              <AnimatePresence mode="wait">
                <m.p
                  key={activeTabId}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.95 }}
                  transition={{ duration: 0.4, ease: EASE_OUT_QUAD }}
                  className="whitespace-pre-line text-xs tracking-wide text-fg-muted drop-shadow-md sm:text-sm"
                >
                  {profile.bio}
                </m.p>
              </AnimatePresence>
            )}
          </div>
          <Avatar className="size-16 shrink-0 ring-2 ring-hairline-strong sm:size-24 md:mx-auto md:mb-2">
            {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={displayName} />}
            <AvatarFallback className="text-2xl">
              {displayName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>

        <Tabs value={activeTabId} onValueChange={setActiveTabId} className="min-h-0 w-full flex-1 gap-0">
          {multiTab && (
            <TabsList className="no-scrollbar mb-4 flex h-10 w-full shrink-0 justify-start overflow-x-auto rounded-xl border border-hairline bg-surface p-1 backdrop-blur-md sm:mb-6 sm:h-11">
              {tabs.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="h-full min-w-fit flex-1 shrink-0 rounded-lg px-3 text-fg-subtle shadow-none transition-colors hover:text-fg data-[state=active]:border-hairline-strong data-[state=active]:bg-surface-stronger data-[state=active]:text-fg data-[state=active]:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          )}

          {tabs.map((tab) => (
            <TabsContent
              key={tab.id}
              value={tab.id}
              className="thin-scrollbar -mr-2 min-h-0 space-y-2 overflow-y-auto pr-2 sm:space-y-3"
            >
              {tab.links.map((link, i) => (
                <ProfileLinkButton
                  key={`${tab.id}-${i}-${link.url}`}
                  link={link}
                  onClick={() => handleLinkClick(link.url)}
                />
              ))}
            </TabsContent>
          ))}
        </Tabs>
      </m.div>
    </div>
  )
}
