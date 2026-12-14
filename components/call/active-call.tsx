'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Captions,
  CaptionsOff,
  Check,
  Copy,
  ExternalLink,
  Headphones,
  Keyboard,
  Languages,
  Mic,
  MicOff,
  PhoneOff,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { NexusCall } from '@/hooks/use-nexus-call'
import { LANGUAGE_LABELS } from '@/lib/speech'
import type { SpeechLanguage } from '@/lib/types'
import { cn } from '@/lib/utils'
import { CallTimer } from './call-timer'
import { Composer } from './composer'
import { ControlToggle } from './control-toggle'
import { Conversation } from './conversation'
import { Waveform } from './waveform'

export function ActiveCall({ call }: { call: NexusCall }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    el.srcObject = call.remoteStream
    if (call.remoteStream) void el.play().catch(() => {})
  }, [call.remoteStream])

  const connected = call.phase === 'connected' && !!call.peer
  const peerName = call.peer?.name ?? 'Waiting for participant'
  const initial = (call.peer?.name ?? '?').charAt(0).toUpperCase()

  const statusText = !connected
    ? 'Waiting for the other person to join…'
    : call.audioLink === 'connected'
      ? 'Connected · WebRTC audio live'
      : call.audioLink === 'failed'
        ? 'Connected · audio link failed (text still works)'
        : 'Connected · establishing audio…'

  const peerModeText = call.peer ? (call.peer.mode === 'silent' ? 'Using silent mode (typing)' : 'Speaking normally') : null
  const silent = call.mode === 'silent'
  const oppositeMode = silent ? 'speaking' : 'silent'
  const invitePath = `/call?room=${call.room}&mode=${oppositeMode}`

  const copyInvite = async () => {
    if (typeof window === 'undefined') return
    const fullUrl = `${window.location.origin}${invitePath}`
    try {
      await navigator.clipboard.writeText(fullUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* ignore clipboard restrictions */
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-4xl flex-col px-0 md:px-4 md:py-6">
      <audio ref={audioRef} autoPlay muted={!call.speakerOn} className="hidden" />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-border bg-card md:rounded-3xl md:border">
        <header className="flex flex-col gap-4 border-b border-border p-4 md:p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={cn(
                  'relative flex size-12 shrink-0 items-center justify-center rounded-full font-heading text-lg font-semibold',
                  connected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                )}
                aria-hidden="true"
              >
                {initial}
                {connected && <span className="absolute inset-0 animate-ping rounded-full border border-primary/40" />}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold">{peerName}</h1>
                <p className="truncate text-sm text-muted-foreground">
                  Call #<span className="tabular-nums tracking-wider">{call.room}</span>
                  {peerModeText && <span className="hidden sm:inline"> · {peerModeText}</span>}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <CallTimer startedAt={call.connectedAt} className="font-heading text-xl font-semibold" />
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 text-xs',
                  connected ? (call.audioLink === 'failed' ? 'text-destructive' : 'text-accent') : 'text-muted-foreground',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn('size-1.5 rounded-full', connected ? 'bg-accent' : 'animate-pulse bg-muted-foreground')}
                />
                <span className="hidden sm:inline">{statusText}</span>
                <span className="sm:hidden">{connected ? 'Connected' : 'Waiting'}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1',
                  call.localSpeaking ? 'border-primary/50 text-primary' : 'border-border text-muted-foreground',
                )}
              >
                <Waveform active={call.localSpeaking} className="h-3" />
                TTS {call.localSpeaking ? 'playing' : 'idle'}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1',
                  call.recognition.listening ? 'border-accent/50 text-accent' : 'border-border text-muted-foreground',
                )}
              >
                <Waveform active={call.recognition.listening} tone="accent" className="h-3" />
                STT {call.recognition.listening ? 'listening' : call.transcribing ? 'paused' : 'off'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-muted-foreground">
                <Sparkles className="size-3 text-primary" aria-hidden="true" />
                {call.voiceProfile.name}
              </span>
              {call.remoteInterim && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 px-2.5 py-1 text-accent">
                  <span className="size-1.5 animate-pulse rounded-full bg-accent" aria-hidden="true" />
                  Live transcription
                </span>
              )}
            </div>

            <label className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-muted-foreground">
              <Languages className="size-3.5 text-primary" aria-hidden="true" />
              <span className="sr-only">Call language</span>
              <select
                value={call.lang}
                onChange={(e) => call.setLang(e.target.value as SpeechLanguage)}
                aria-label="Call language"
                className="bg-transparent text-xs font-medium text-foreground focus:outline-none"
              >
                {(Object.keys(LANGUAGE_LABELS) as SpeechLanguage[]).map((key) => (
                  <option key={key} value={key} className="bg-card text-foreground">
                    {LANGUAGE_LABELS[key].short}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!connected && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/30 bg-primary/10 px-3.5 py-2.5 text-xs">
              <span className="text-foreground">
                Share call <strong>#{call.room}</strong> or test locally in a second tab:
              </span>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => void copyInvite()} className="h-8 gap-1.5 rounded-lg px-2.5 text-xs">
                  {copied ? <Check className="size-3.5 text-accent" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                  {copied ? 'Copied link' : 'Copy invite'}
                </Button>
                <a
                  href={invitePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Open 2nd caller tab
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          {(call.recognition.error || call.micPermission === 'denied') && (
            <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
              {call.recognition.error ??
                'Microphone permission is blocked. You can still type and read messages; allow the microphone in your browser settings to speak.'}
            </p>
          )}
          {call.transcribing && !call.recognition.supported && (
            <p className="rounded-xl border border-border bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              This browser has no SpeechRecognition support. Use Chrome or Edge on the speaking device for live transcription.
            </p>
          )}
        </header>

        <Conversation
          messages={call.messages}
          interim={call.remoteInterim}
          interimAuthor={call.peer?.name}
          className="min-h-0 flex-1"
          emptyHint={
            connected
              ? silent
                ? 'Type a message below — the caller will hear it in your selected voice. Their spoken replies appear here as text.'
                : 'Just talk — your words are transcribed for the other person. Their typed messages will be read aloud to you.'
              : `Share call number ${call.room} with the other person. Ask them to open NEXUS-VOICE and join with the same number.`
          }
        />

        <Composer
          onSend={call.sendText}
          disabled={!connected}
          quickReplies={silent ? call.quickPhrases : []}
          placeholder={connected ? 'Type what you want the caller to hear…' : 'Waiting for the other person…'}
        />

        <footer className="flex items-center justify-between gap-2 border-t border-border p-3 md:px-6">
          <div className="flex items-center gap-0.5 overflow-x-auto">
            <ControlToggle
              pressed={call.micOn}
              onPressedChange={call.setMicOn}
              icon={Mic}
              offIcon={MicOff}
              label={call.micOn ? 'Mic on' : 'Mic off'}
              disabled={call.micPermission !== 'granted'}
            />
            <ControlToggle
              pressed={call.speakerOn}
              onPressedChange={call.setSpeakerOn}
              icon={Volume2}
              offIcon={VolumeX}
              label="Speaker"
            />
            <ControlToggle
              pressed={call.transcribing}
              onPressedChange={call.setTranscribing}
              icon={Captions}
              offIcon={CaptionsOff}
              label="Transcribe me"
              disabled={!call.recognition.supported}
            />
            <ControlToggle
              pressed={call.monitorLocal}
              onPressedChange={call.setMonitorLocal}
              icon={Headphones}
              label="Hear my TTS"
            />
            <ControlToggle
              pressed={silent}
              onPressedChange={(on) => call.setMode(on ? 'silent' : 'speaking')}
              icon={Keyboard}
              label="Silent mode"
            />
          </div>
          <Button
            onClick={call.hangUp}
            aria-label="End call"
            className="h-12 shrink-0 gap-2 rounded-full bg-destructive px-5 text-destructive-foreground hover:bg-destructive/90"
          >
            <PhoneOff className="size-5" aria-hidden="true" />
            <span className="hidden sm:inline">End call</span>
          </Button>
        </footer>
      </div>
    </div>
  )
}
