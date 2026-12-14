import type { Metadata } from 'next'
import { CallApp } from '@/components/call/call-app'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Live call · NEXUS-VOICE',
  description: 'Start a two-person WebRTC call with live text-to-speech and speech-to-text.',
}

export default function CallPage() {
  return (
    <>
      <SiteHeader active="call" />
      <main className="grid-glow min-h-[calc(100dvh-4rem)]">
        <CallApp />
      </main>
    </>
  )
}
