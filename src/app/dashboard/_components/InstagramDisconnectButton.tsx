'use client'

import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useInstagramDisconnect } from './useInstagramDisconnect'

export function InstagramDisconnectButton({ username }: { username: string | null }) {
  const { pending, disconnect } = useInstagramDisconnect()

  return (
    <ConfirmDialog
      title="Disconnect Instagram?"
      description="We delete the access token we stored. Photos you already imported stay on your page. You can reconnect anytime."
      confirmLabel="Disconnect"
      onConfirm={disconnect}
      trigger={(open) => (
        <Button variant="ghost" size="sm" onClick={open} disabled={pending} className="self-center">
          {pending ? 'Disconnecting…' : username ? `Disconnect @${username}` : 'Disconnect Instagram'}
        </Button>
      )}
    />
  )
}
