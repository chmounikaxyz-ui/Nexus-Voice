import { cn } from '@/lib/utils'

const BARS = [0.5, 0.9, 0.6, 1, 0.7, 0.85, 0.45]

export function Waveform({
  active,
  tone = 'primary',
  className,
}: {
  active: boolean
  tone?: 'primary' | 'accent'
  className?: string
}) {
  return (
    <span aria-hidden="true" className={cn('inline-flex h-4 items-center gap-0.5', className)}>
      {BARS.map((h, i) => (
        <span
          key={i}
          className={cn(
            'w-0.5 rounded-full transition-all',
            tone === 'primary' ? 'bg-primary' : 'bg-accent',
            active ? 'animate-wave' : 'opacity-40',
          )}
          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.11}s`, transform: active ? undefined : 'scaleY(0.3)' }}
        />
      ))}
    </span>
  )
}
