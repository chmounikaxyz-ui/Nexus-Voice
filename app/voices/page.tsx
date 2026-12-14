import type { Metadata } from 'next'
import { SiteHeader } from '@/components/site-header'
import { VoiceStudio } from '@/components/voice/voice-studio'

export const metadata: Metadata = {
  title: 'Voice studio · NEXUS-VOICE',
  description: 'Record short samples for a personalized voice or pick a preset or consented donor voice in English, Hindi, or mixed speech.',
}

export default function VoicesPage() {
  return (
    <>
      <SiteHeader active="voices" />
      <main className="grid-glow min-h-[calc(100dvh-4rem)]">
        <VoiceStudio />
      </main>
    </>
  )
}
