import Link from 'next/link'
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-8', className)}>
      <rect width="32" height="32" rx="9" className="fill-surface stroke-border" strokeWidth="1" />
      <g strokeLinecap="round" strokeWidth="2.6">
        <path d="M8 13v6" className="stroke-primary" />
        <path d="M12.5 9v14" className="stroke-primary" />
        <path d="M17 11h7" className="stroke-accent" />
        <path d="M17 16h7" className="stroke-accent" />
        <path d="M17 21h4.5" className="stroke-accent" />
      </g>
    </svg>
  )
}

export function Logo({ className, href = '/' }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn('flex items-center gap-2.5', className)} aria-label="NEXUS-VOICE home">
      <LogoMark />
      <span className="font-heading text-base font-semibold tracking-tight text-foreground">
        NEXUS<span className="text-primary">-</span>VOICE
      </span>
    </Link>
  )
}
