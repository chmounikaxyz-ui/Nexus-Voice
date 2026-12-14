import Link from 'next/link'
import { ArrowRight, FlaskConical, Sparkles } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ExchangeDiagram } from './exchange-diagram'

export function Hero() {
  return (
    <section className="grid-glow border-b border-border">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:py-24 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex animate-rise flex-col gap-6">
          <p className="w-fit rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            Neural Exchange System for Unified Voice and Speech Communication
          </p>
          <h1 className="text-balance font-heading text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
            Breaking Communication Barriers. <span className="text-primary">Connecting Every Voice.</span>
          </h1>
          <p className="max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
            NEXUS-VOICE combines text-to-personalized voice and live speech-to-text in one bidirectional app—built for English, Hindi, and
            mixed speech when you can&apos;t speak aloud.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/call" className={cn(buttonVariants({ size: 'lg' }), 'h-12 gap-2 rounded-xl px-6 text-base hover:bg-primary/85')}>
              Get started
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/demo" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-12 gap-2 rounded-xl px-6 text-base')}>
              <FlaskConical className="size-4" aria-hidden="true" />
              Try demonstration mode
            </Link>
            <Link href="/voices" className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'h-12 gap-2 rounded-xl px-5 text-base')}>
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              Personalize voice
            </Link>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Web prototype: calls run browser-to-browser over WebRTC using Web Speech APIs, modeling the target offline Android experience.
          </p>
        </div>
        <ExchangeDiagram />
      </div>
    </section>
  )
}
