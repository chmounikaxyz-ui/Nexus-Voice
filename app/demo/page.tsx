import type { Metadata } from 'next'
import { DemoApp } from '@/components/demo/demo-app'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Demonstration mode · NEXUS-VOICE',
  description: 'Try NEXUS-VOICE in four scenarios: office meeting, university library, classroom communication, and a sore-throat app call.',
}

export default function DemoPage() {
  return (
    <>
      <SiteHeader active="demo" />
      <main className="grid-glow min-h-[calc(100dvh-4rem)]">
        <DemoApp />
      </main>
    </>
  )
}
