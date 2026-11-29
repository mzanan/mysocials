'use client'

import { Instagram } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useInstagramConnectButton } from './useInstagramConnectButton'

export function InstagramConnectButton({
  igUsesUsername,
  onConnected,
}: {
  igUsesUsername: boolean
  onConnected: () => void
}) {
  const ig = useInstagramConnectButton(onConnected)

  if (!igUsesUsername) {
    return (
      <Button variant="secondary" onClick={ig.connectWithPopup}>
        <Instagram size={14} /> Connect Instagram
      </Button>
    )
  }

  return (
    <>
      <Button variant="secondary" onClick={() => ig.setOpen(true)}>
        <Instagram size={14} /> Connect Instagram
      </Button>
      <Dialog open={ig.open} onOpenChange={ig.setOpen} size="sm" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Connect Instagram</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Field label="Your public Instagram username">
            <Input
              autoFocus
              value={ig.username}
              onChange={(e) => ig.setUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') ig.connectWithUsername()
              }}
              placeholder="@username"
            />
          </Field>
          <p className="mt-2 text-xs text-fg-subtle">
            We fetch photos from your public profile. No login needed.
          </p>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={() => ig.setOpen(false)} disabled={ig.submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={ig.connectWithUsername}
            disabled={ig.submitting || !ig.username.trim()}
          >
            {ig.submitting ? 'Connecting…' : 'Connect'}
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  )
}
