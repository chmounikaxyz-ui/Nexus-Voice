'use client'

import { Download, PhoneOff, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useNexusCall } from '@/hooks/use-nexus-call'
import { formatTranscriptText } from '@/lib/call-history'
import { ActiveCall } from './active-call'
import { CallSetup } from './call-setup'
import { Conversation } from './conversation'

export function CallApp() {
  const call = useNexusCall()

  if (call.phase === 'waiting' || call.phase === 'connecting' || call.phase === 'connected') {
    return <ActiveCall call={call} />
  }

  if (call.phase === 'ended') {
    const peerLabel = call.peer?.name ?? call.history.find((h) => h.room === call.room)?.peerName ?? 'Participant'
    const downloadTranscript = () => {
      const content = formatTranscriptText({
        room: call.room,
        peerName: peerLabel,
        startedAt: call.connectedAt ?? call.messages[0]?.ts ?? Date.now(),
        messages: call.messages,
      })
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `nexus-voice-call-${call.room || 'transcript'}.txt`
      a.click()
      URL.revokeObjectURL(url)
    }

    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <PhoneOff className="size-6" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold">Call ended</h1>
          <p className="text-sm text-muted-foreground">
            {call.error ?? `You disconnected from call #${call.room}`}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button onClick={call.reset} size="lg" className="h-11 gap-2 rounded-xl px-5">
              <RotateCcw className="size-4" aria-hidden="true" />
              Back to dashboard
            </Button>
            {call.messages.length > 0 && (
              <Button onClick={downloadTranscript} variant="outline" size="lg" className="h-11 gap-2 rounded-xl px-5">
                <Download className="size-4" aria-hidden="true" />
                Download transcript
              </Button>
            )}
          </div>
        </div>
        {call.messages.length > 0 && (
          <section aria-label="Call transcript" className="rounded-3xl border border-border bg-card">
            <h2 className="border-b border-border px-6 py-4 text-sm font-semibold">Transcript</h2>
            <Conversation messages={call.messages} className="max-h-[60vh]" />
          </section>
        )}
      </div>
    )
  }

  return <CallSetup call={call} />
}
