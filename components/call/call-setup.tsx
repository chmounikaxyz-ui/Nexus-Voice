'use client'

import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react'
import { Dices, Download, Ear, History, Info, Keyboard, Languages, Mic, Phone, Speaker, Sparkles, Trash2, Volume2, Wifi } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatTranscriptText, type CallRecord } from '@/lib/call-history'
import { getOfflineVoiceCount, isSttSupported, isTtsSupported, LANGUAGE_LABELS, loadVoices, speak } from '@/lib/speech'
import type { CallMode, SpeechLanguage } from '@/lib/types'
import { cn } from '@/lib/utils'
import type { NexusCall } from '@/hooks/use-nexus-call'
import { profileToTtsSettings } from '@/lib/voice-profiles'
import { StatusRow } from './status-panel'

const subscribeNoop = () => () => {}
const randomNumber = () => String(Math.floor(100000 + Math.random() * 900000))

const MODE_OPTIONS: { value: CallMode; title: string; description: string; icon: typeof Keyboard }[] = [
  {
    value: 'silent',
    title: 'Silent mode',
    description: 'I will type. NEXUS speaks for me and shows me what the caller says.',
    icon: Keyboard,
  },
  {
    value: 'speaking',
    title: 'Speaking caller',
    description: 'I will talk normally. My speech is transcribed and I hear typed replies aloud.',
    icon: Ear,
  },
]

const TEST_PHRASE: Record<SpeechLanguage, string> = {
  en: 'NEXUS VOICE is ready. Your typed messages will sound like this.',
  hi: 'नेक्सस वॉइस तैयार है। आपके टाइप किए गए संदेश इस आवाज़ में सुनाई देंगे।',
  mixed: 'NEXUS VOICE ready hai. Aapke typed messages is personalized voice mein play honge.',
}

function downloadRecord(record: CallRecord) {
  const blob = new Blob([formatTranscriptText(record)], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `nexus-voice-call-${record.room}.txt`
  a.click()
  URL.revokeObjectURL(url)
}

export function CallSetup({ call }: { call: NexusCall }) {
  const [name, setName] = useState('')
  const [room, setRoom] = useState('')
  const [mode, setMode] = useState<CallMode>('silent')
  const [testing, setTesting] = useState<'voice' | 'mic' | null>(null)
  const [online, setOnline] = useState(true)
  const [offlineVoices, setOfflineVoices] = useState(0)

  const tts = useSyncExternalStore(subscribeNoop, isTtsSupported, () => false)
  const stt = useSyncExternalStore(subscribeNoop, isSttSupported, () => false)

  useEffect(() => {
    setOnline(navigator.onLine)
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    void loadVoices().then(() => setOfflineVoices(getOfflineVoiceCount()))

    const params = new URLSearchParams(window.location.search)
    const roomParam = params.get('room')?.replace(/\D/g, '').slice(0, 12)
    const modeParam = params.get('mode')
    if (roomParam) setRoom(roomParam)
    if (modeParam === 'speaking' || modeParam === 'silent') setMode(modeParam)

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const roomValid = /^\d{4,12}$/.test(room)
  const joining = call.phase === 'joining'

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!roomValid || joining) return
    void call.join({ room, name: name.trim() || (mode === 'silent' ? 'NEXUS user' : 'Caller'), mode })
  }

  const testVoice = async () => {
    setTesting('voice')
    try {
      await loadVoices()
      setOfflineVoices(getOfflineVoiceCount())
      const settings = profileToTtsSettings(call.voiceProfile, call.lang)
      await speak(TEST_PHRASE[call.lang], {
        lang: settings.lang,
        rate: settings.rate,
        pitch: settings.pitch,
        voiceName: settings.voiceName,
      })
    } catch {
      /* unsupported */
    } finally {
      setTesting(null)
    }
  }

  const testMic = async () => {
    setTesting('mic')
    const stream = await call.requestMicrophone()
    stream?.getTracks().forEach((t) => t.stop())
    setOnline(navigator.onLine)
    setTesting(null)
  }

  const micLabel = {
    unknown: 'Not checked',
    prompt: 'Permission needed',
    granted: 'Allowed',
    denied: 'Blocked',
    unsupported: 'Unsupported',
  }[call.micPermission]
  const micTone = call.micPermission === 'granted' ? 'ok' : call.micPermission === 'denied' || call.micPermission === 'unsupported' ? 'warn' : 'off'

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 md:py-12 lg:grid-cols-[1.4fr_1fr]">
      <div className="flex flex-col gap-6">
        <section aria-labelledby="start-call-title" className="rounded-3xl border border-border bg-card p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Communication dashboard</p>
          <h1 id="start-call-title" className="mt-2 text-balance text-2xl font-semibold tracking-tight md:text-3xl">
            Start a NEXUS-VOICE call
          </h1>
          <p className="mt-2 max-w-prose text-pretty text-sm leading-relaxed text-muted-foreground">
            Two people enter the same call number on two devices (or two browser windows). The call runs over the internet using WebRTC
            audio — not a cellular network.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6">
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-sm font-medium">How will you take part?</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon
                  const selected = mode === opt.value
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        'flex cursor-pointer flex-col gap-2 rounded-2xl border p-4 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                        selected ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-muted-foreground/50',
                      )}
                    >
                      <input
                        type="radio"
                        name="mode"
                        value={opt.value}
                        checked={selected}
                        onChange={() => setMode(opt.value)}
                        className="sr-only"
                      />
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <Icon className={cn('size-4', selected ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
                        {opt.title}
                      </span>
                      <span className="text-sm leading-relaxed text-muted-foreground">{opt.description}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="voice-profile-select" className="flex items-center justify-between text-sm font-medium">
                  <span>Personalized voice</span>
                  <Link href="/voices" className="text-xs font-normal text-primary hover:underline">
                    Record / manage
                  </Link>
                </label>
                <select
                  id="voice-profile-select"
                  value={call.voiceProfile.id}
                  onChange={(e) => call.selectVoiceProfile(e.target.value)}
                  className="h-11 rounded-xl border border-input bg-background px-3.5 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {call.voiceProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="call-language-select" className="text-sm font-medium">
                  Speech &amp; transcript language
                </label>
                <select
                  id="call-language-select"
                  value={call.lang}
                  onChange={(e) => call.setLang(e.target.value as SpeechLanguage)}
                  className="h-11 rounded-xl border border-input bg-background px-3.5 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {(Object.keys(LANGUAGE_LABELS) as SpeechLanguage[]).map((key) => (
                    <option key={key} value={key}>
                      {LANGUAGE_LABELS[key].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="contact-name" className="text-sm font-medium">
                  Your display name
                </label>
                <input
                  id="contact-name"
                  value={name}
                  maxLength={40}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={mode === 'silent' ? 'e.g. Arjun (in meeting)' : 'e.g. Priya'}
                  autoComplete="name"
                  className="h-11 rounded-xl border border-input bg-background px-4 text-[15px] placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="call-number" className="text-sm font-medium">
                  Call number
                </label>
                <div className="flex gap-2">
                  <input
                    id="call-number"
                    inputMode="numeric"
                    value={room}
                    onChange={(e) => setRoom(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="4–12 digits"
                    aria-describedby="call-number-help"
                    aria-invalid={room.length > 0 && !roomValid}
                    className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-4 font-heading text-[15px] tracking-widest tabular-nums placeholder:font-sans placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className="size-11 rounded-xl"
                    onClick={() => setRoom(randomNumber())}
                    aria-label="Generate a call number"
                  >
                    <Dices className="size-4" aria-hidden="true" />
                  </Button>
                </div>
                <p id="call-number-help" className="text-xs leading-relaxed text-muted-foreground">
                  Share this number with the other person. It&apos;s a prototype room ID, not a phone number.
                </p>
              </div>
            </div>

            {call.error && (
              <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {call.error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={!roomValid || joining} className="h-12 gap-2 rounded-xl text-base">
              <Phone className="size-4" aria-hidden="true" />
              {joining ? 'Connecting…' : 'Start call'}
            </Button>
          </form>
        </section>

        {call.history.length > 0 && (
          <section aria-labelledby="recent-calls-title" className="rounded-3xl border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 id="recent-calls-title" className="flex items-center gap-2 text-base font-semibold">
                <History className="size-4 text-primary" aria-hidden="true" />
                Recent call transcripts
              </h2>
              <Button variant="ghost" size="sm" onClick={call.clearHistory} className="h-8 gap-1.5 text-xs text-muted-foreground">
                <Trash2 className="size-3.5" aria-hidden="true" />
                Clear
              </Button>
            </div>
            <ul className="mt-4 divide-y divide-border">
              {call.history.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {item.peerName} · Call #{item.room}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(item.startedAt).toLocaleString()} · {item.messages.length} message{item.messages.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadRecord(item)}
                    className="h-8 shrink-0 gap-1.5 rounded-lg px-2.5 text-xs"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    Save .txt
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="flex flex-col gap-6">
        <section aria-labelledby="system-status-title" className="rounded-3xl border border-border bg-card p-6">
          <h2 id="system-status-title" className="text-base font-semibold">
            System status
          </h2>
          <ul className="mt-2 divide-y divide-border">
            <StatusRow icon={<Wifi className="size-4" />} label="Connection" value={online ? 'Ready · Online' : 'Offline (Demo works)'} tone={online ? 'ok' : 'warn'} />
            <StatusRow icon={<Mic className="size-4" />} label="Microphone" value={micLabel} tone={micTone} />
            <StatusRow icon={<Speaker className="size-4" />} label="Speaker" value="Default output" tone="ok" />
            <StatusRow icon={<Sparkles className="size-4" />} label="Voice profile" value={call.voiceProfile.name} tone="live" />
            <StatusRow icon={<Languages className="size-4" />} label="Language" value={LANGUAGE_LABELS[call.lang].short} tone="ok" />
            <StatusRow
              icon={<Volume2 className="size-4" />}
              label="Text-to-Speech"
              value={tts ? (offlineVoices > 0 ? `Available (${offlineVoices} offline)` : 'Available') : 'Unsupported'}
              tone={tts ? 'ok' : 'warn'}
            />
            <StatusRow
              icon={<Ear className="size-4" />}
              label="Speech-to-Text"
              value={stt ? 'Available' : 'Unsupported'}
              tone={stt ? 'ok' : 'warn'}
            />
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={testVoice} disabled={!tts || testing !== null} className="h-10 rounded-xl">
              <Volume2 className="size-4" aria-hidden="true" />
              {testing === 'voice' ? 'Playing…' : 'Test voice'}
            </Button>
            <Button variant="outline" onClick={testMic} disabled={testing !== null} className="h-10 rounded-xl">
              <Mic className="size-4" aria-hidden="true" />
              {testing === 'mic' ? 'Requesting…' : 'Allow mic'}
            </Button>
          </div>
        </section>

        <section className="flex gap-3 rounded-3xl border border-border bg-surface p-6 text-sm leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-pretty">
            Live speech-to-text uses the browser&apos;s SpeechRecognition API (supporting English, Hindi, and mixed Indian speech) and works
            best in Chrome or Edge. Open this page in a second window or device, choose the other mode, and enter the same number.
          </p>
        </section>
      </aside>
    </div>
  )
}
