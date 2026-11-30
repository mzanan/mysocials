'use client'

import { ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NetworkIcon } from '@/components/SocialIcon/NetworkIcon'
import { FaviconIcon } from '@/components/ui/FaviconIcon'
import { LINK_ICONS } from '@/lib/linkIcons'
import { networkFromUrl } from '@/lib/networks'
import { iconContainerClasses } from './usePublicProfile'
import type { LinkPublic } from '@/types/profile'

export function ProfileLinkButton({ link, onClick }: { link: LinkPublic; onClick: () => void }) {
  const Icon = link.icon ? LINK_ICONS[link.icon] : null
  const network = networkFromUrl(link.url)

  return (
    <Button
      variant="secondary"
      className="group link-btn flex h-12 w-full cursor-pointer items-center justify-start gap-3 rounded-2xl px-4 text-sm font-medium backdrop-blur-md sm:h-14 sm:text-base"
      onClick={onClick}
    >
      <span className={`${iconContainerClasses} shrink-0 text-fg-muted`}>
        {Icon ? (
          <Icon size={22} strokeWidth={1.8} />
        ) : network ? (
          <NetworkIcon slug={network} size={22} />
        ) : (
          <FaviconIcon url={link.url} size={22} />
        )}
      </span>
      <span className="min-w-0 flex-1 truncate text-left">{link.title}</span>
      <ChevronRight className="link-chev size-5 -translate-x-1 text-fg-subtle opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
    </Button>
  )
}
