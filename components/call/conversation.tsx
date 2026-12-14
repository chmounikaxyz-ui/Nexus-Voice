'use client'

import { useEffect, useRef } from 'react'
import { AudioLines, Keyboard, Mic, Volume2, VolumeX, CircleCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/lib/types'
import { Waveform } from './waveform'

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })

function StatusLine({ message }: { message: ChatMessage }) {
  if (message.source === 'stt') {
    return (
      <span className="inline-flex items-center gap-1">
        <Mic className="size-3" aria-hidden="true" />
        {message.direction === 'incoming' ? 'Spoken · transcribed' : 'Your speech · transcribed'}
      </span>
    )
  }
  if (message.direction === 'incoming') {
    return (
      <span className="inline-flex items-center gap-1">
        <Keyboard className="size-3" aria-hidden="true" />
        {message.status === 'speaking' ? 'Typed · playing aloud' : message.status === 'spoken' ? 'Typed · played aloud' : 'Typed'}
      </span>
    )
  }
  switch (message.status) {
    case 'speaking':
      return (
        <span className="inline-flex items-center gap-1.5 text-primary">
          <Waveform active className="h-3" />
          Speaking to caller…
        </span>
      )
    case 'spoken':
      return (
        <span className="inline-flex items-center gap-1">
          <CircleCheck className="size-3" aria-hidden="true" />
          Heard by caller
        </span>
      )
    case 'failed':
      return (
        <span className="inline-flex items-center gap-1 text-destructive">
          <VolumeX className="size-3" aria-hidden="true" />
          Not played (caller speaker off)
        </span>
      )
    default:
      return (
        <span className="inline-flex items-center gap-1">
          <Volume2 className="size-3" aria-hidden="true" />
          Converting to speech…
        </span>
      )
  }
}

export function Conversation({
  messages,
  interim,
  interimAuthor,
  emptyHint,
  className,
}: {
  messages: ChatMessage[]
  interim?: string
  interimAuthor?: string
  emptyHint?: string
  className?: string
}) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, interim])

  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="Conversation history"
      className={cn('flex flex-col gap-4 overflow-y-auto p-4 md:p-6', className)}
    >
      {messages.length === 0 && !interim && (
        <div className="m-auto flex max-w-xs flex-col items-center gap-3 text-center text-sm leading-relaxed text-muted-foreground">
          <AudioLines className="size-6 text-primary" aria-hidden="true" />
          <p className="text-pretty">{emptyHint ?? 'Messages and live transcripts will appear here.'}</p>
        </div>
      )}

      {messages.map((m) => {
        const outgoing = m.direction === 'outgoing'
        return (
          <div key={m.id} className={cn('flex animate-rise flex-col gap-1', outgoing ? 'items-end' : 'items-start')}>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground/80">{m.author}</span>
              <time className="tabular-nums" dateTime={new Date(m.ts).toISOString()}>
                {timeFormat.format(m.ts)}
              </time>
              {m.simulated && (
                <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                  Simulated
                </span>
              )}
            </div>
            <p
              className={cn(
                'max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed text-pretty md:max-w-[70%]',
                outgoing
                  ? 'rounded-br-md bg-primary text-primary-foreground'
                  : m.source === 'stt'
                    ? 'rounded-bl-md border border-accent/40 bg-accent/10 text-foreground'
                    : 'rounded-bl-md bg-secondary text-secondary-foreground',
              )}
            >
              {m.text}
            </p>
            <div className="text-xs text-muted-foreground">
              <StatusLine message={m} />
            </div>
          </div>
        )
      })}

      {interim ? (
        <div className="flex flex-col items-start gap-1">
          <div className="flex items-center gap-2 text-xs text-accent">
            <Waveform active tone="accent" className="h-3" />
            <span>{interimAuthor ?? 'Caller'} is speaking · live transcription</span>
          </div>
          <p className="max-w-[85%] rounded-2xl rounded-bl-md border border-dashed border-accent/50 px-4 py-2.5 text-[15px] italic leading-relaxed text-muted-foreground md:max-w-[70%]">
            {interim}
          </p>
        </div>
      ) : null}
      <div ref={endRef} />
    </div>
  )
}
