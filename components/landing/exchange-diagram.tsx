import { Ear, Keyboard } from 'lucide-react'
import { Waveform } from '@/components/call/waveform'

export function ExchangeDiagram() {
  return (
    <figure aria-label="How a NEXUS-VOICE exchange works" className="relative flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Call #482913</span>
        <span className="inline-flex items-center gap-1.5 text-accent">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          Connected · 02:14
        </span>
      </div>

      <div className="flex flex-col items-end gap-1">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Keyboard className="size-3" aria-hidden="true" /> You typed
        </span>
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] leading-relaxed text-primary-foreground">
          I am currently in a meeting. Please tell me what happened.
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs text-primary">
          <Waveform active className="h-3" /> Text-to-Speech · caller hears your voice
        </span>
      </div>

      <div className="flex items-center gap-3 py-1" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="font-heading text-[10px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">Exchange</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Ear className="size-3" aria-hidden="true" /> Caller spoke
        </span>
        <p className="max-w-[85%] rounded-2xl rounded-bl-md border border-accent/40 bg-accent/10 px-4 py-2.5 text-[15px] leading-relaxed">
          The supplier delayed the shipment by two days. The client wants an update before five.
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs text-accent">
          <Waveform active tone="accent" className="h-3" /> Speech-to-Text · live transcription
        </span>
      </div>
      <figcaption className="sr-only">
        Typed messages are spoken to the caller, and the caller&apos;s speech is shown to you as text.
      </figcaption>
    </figure>
  )
}
