import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SITE_NAME } from '@/lib/site'
import { cn } from '@/lib/utils'

export function SignupCta({ className }: { className?: string }) {
  return (
    <Button asChild variant="glass" size="pill" className={cn('absolute left-4 top-4 z-30 gap-1.5', className)}>
      <Link href="/">
        Create your own on {SITE_NAME}
        <ArrowUpRight />
      </Link>
    </Button>
  )
}
