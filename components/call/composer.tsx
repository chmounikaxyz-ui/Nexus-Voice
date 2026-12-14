'use client'

import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { SendHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function Composer({
  onSend,
  disabled,
  quickReplies = [],
  placeholder = 'Type what you want the caller to hear…',
}: {
  onSend: (text: string) => void
  disabled?: boolean
  quickReplies?: string[]
  placeholder?: string
}) {
  const [value, setValue] = useState('')

  const submit = (text: string) => {
    const clean = text.trim()
    if (!clean || disabled) return
    onSend(clean)
    setValue('')
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    submit(value)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey) return
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    e.preventDefault()
    submit(value)
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border bg-surface/80 p-3 backdrop-blur md:p-4">
      {quickReplies.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Quick replies">
          {quickReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              disabled={disabled}
              onClick={() => submit(reply)}
              className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground disabled:opacity-50"
            >
              {reply}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <label htmlFor="nexus-composer" className="sr-only">
          Message to convert into speech
        </label>
        <textarea
          id="nexus-composer"
          rows={1}
          value={value}
          maxLength={1000}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-input bg-background px-4 py-2.5 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
        />
        <Button type="submit" size="lg" disabled={disabled || !value.trim()} className="h-11 gap-2 rounded-xl px-4">
          <SendHorizontal className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
          <span className="sr-only sm:hidden">Send</span>
        </Button>
      </form>
    </div>
  )
}
