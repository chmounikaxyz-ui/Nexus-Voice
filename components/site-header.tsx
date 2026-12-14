import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function SiteHeader({ active }: { active?: 'call' | 'demo' | 'voices' }) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border/70 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-1">
          <Link
            href="/voices"
            aria-current={active === 'voices' ? 'page' : undefined}
            className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'rounded-lg', active === 'voices' && 'text-primary')}
          >
            Voice studio
          </Link>
          <Link
            href="/demo"
            aria-current={active === 'demo' ? 'page' : undefined}
            className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'rounded-lg', active === 'demo' && 'text-primary')}
          >
            Demo mode
          </Link>
          <Link
            href="/call"
            aria-current={active === 'call' ? 'page' : undefined}
            className={cn(buttonVariants({ size: 'lg' }), 'rounded-lg px-4 hover:bg-primary/85')}
          >
            Live call
          </Link>
        </nav>
      </div>
    </header>
  )
}
