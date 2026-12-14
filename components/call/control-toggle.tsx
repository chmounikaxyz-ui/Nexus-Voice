import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ControlToggle({
  pressed,
  onPressedChange,
  icon: Icon,
  offIcon: OffIcon,
  label,
  disabled,
}: {
  pressed: boolean
  onPressedChange: (next: boolean) => void
  icon: LucideIcon
  offIcon?: LucideIcon
  label: string
  disabled?: boolean
}) {
  const Shown = pressed || !OffIcon ? Icon : OffIcon
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={() => onPressedChange(!pressed)}
      className={cn(
        'flex min-w-16 flex-col items-center gap-1.5 rounded-2xl px-2 py-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40',
        pressed ? 'text-foreground' : 'text-muted-foreground',
      )}
    >
      <span
        className={cn(
          'flex size-11 items-center justify-center rounded-full border transition-colors',
          pressed ? 'border-primary bg-primary/15 text-primary' : 'border-border bg-muted',
        )}
      >
        <Shown className="size-5" aria-hidden="true" />
      </span>
      {label}
    </button>
  )
}
