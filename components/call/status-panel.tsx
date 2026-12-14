import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type StatusTone = 'ok' | 'warn' | 'off' | 'live'

export function StatusRow({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode
  label: string
  value: string
  tone: StatusTone
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <span className="flex items-center gap-3 text-sm text-foreground">
        <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">{icon}</span>
        {label}
      </span>
      <span
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium',
          tone === 'ok' && 'text-accent',
          tone === 'live' && 'text-primary',
          tone === 'warn' && 'text-destructive',
          tone === 'off' && 'text-muted-foreground',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'size-1.5 rounded-full',
            tone === 'ok' && 'bg-accent',
            tone === 'live' && 'animate-pulse bg-primary',
            tone === 'warn' && 'bg-destructive',
            tone === 'off' && 'bg-muted-foreground',
          )}
        />
        {value}
      </span>
    </li>
  )
}
