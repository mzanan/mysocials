'use client'

import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function BackButton({ children }: { children: ReactNode }) {
  const router = useRouter()
  return (
    <Button
      variant="ghost"
      onClick={() => router.back()}
      className="h-auto gap-1.5 p-0 text-fg-subtle hover:bg-transparent hover:text-fg"
    >
      <ArrowLeft size={15} /> {children}
    </Button>
  )
}
