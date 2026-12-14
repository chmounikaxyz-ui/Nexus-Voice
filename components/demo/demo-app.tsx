'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FlaskConical,
  GraduationCap,
  Languages,
  Mic,
  MicOff,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Play,
  RotateCcw,
  Sparkles,
  Stethoscope,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Composer } from '@/components/call/composer'
import { Conversation } from '@/components/call/conversation'
import { CallTimer } from '@/components/call/call-timer'
import { Waveform } from '@/components/call/waveform'
import { useSpeechRecognition } from '@/hooks/use-speech-recognition'
import { SCENARIOS, type Scenario } from '@/lib/scenarios'
import { getSpeechLocale, LANGUAGE_LABELS, loadVoices, speak, stopSpeaking } from '@/lib/speech'
import { createId, type ChatMessage, type SpeechLanguage, type VoiceProfile } from '@/lib/types'
import { cn } from '@/lib/utils'
import {
  BUILTIN_VOICE_PROFILES,
  getActiveVoiceProfile,
  loadAllVoiceProfiles,
  profileToTtsSettings,
  setActiveProfileId,
} from '@/lib/voice-profiles'

type DemoPhase = 'idle' | 'ringing' | 'active' | 'ended'
type Speaker = 'user' | 'caller' | null

function ScenarioArtwork({ scenario }: { scenario: Scenario }) {
  if (scenario.image) {
    return (
      <Image
        src={scenario.image}
        alt={`${scenario.user.name} in ${scenario.place}`}
        fill
        sizes="(min-width: 1024px) 40vw, 100vw"
        className="object-cover"
        priority
      />
    )
  }

  const Icon = scenario.id === 'classroom' ? GraduationCap : Stethoscope
  const subtitle = scenario.id === 'classroom' ? 'Classroom Speech Bridge' : 'App-to-App Sore Throat Call'
  return (
    <div className="grid-glow flex h-full w-full flex-col items-center justify-center gap-3 bg-surface/90 p-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl border border-primary/40 bg-primary/15 text-primary">
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{subtitle}</span>
        <span className="text-sm text-muted-foreground">{scenario.place}</span>
      </div>
    </div>
  )
}

export function DemoApp() {
  const [scenarioId, setScenarioId] = useState<Scenario['id']>('office')
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0]

  const [phase, setPhase] = useState<DemoPhase>('idle')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [replyIndex, setReplyIndex] = useState(0)
  const [speaking, setSpeaking] = useState<Speaker>(null)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [autoReply, setAutoReply] = useState(true)
  const [micAsCaller, setMicAsCaller] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [lang, setLang] = useState<SpeechLanguage>(scenario.defaultLang)
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>(BUILTIN_VOICE_PROFILES)
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile>(BUILTIN_VOICE_PROFILES[0])
  const runIdRef = useRef(0)

  useEffect(() => {
    void loadVoices()
    setVoiceProfiles(loadAllVoiceProfiles())
    setVoiceProfile(getActiveVoiceProfile())

    const param = new URLSearchParams(window.location.search).get('scenario')
    const matched = SCENARIOS.find((s) => s.id === param)
    if (matched) {
      setScenarioId(matched.id)
      setLang(matched.defaultLang)
    }

    return () => stopSpeaking()
  }, [])

  const update = (id: string, patch: Partial<ChatMessage>) =>
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))

  const callerSays = useCallback(
    async (text: string, simulated: boolean) => {
      const runId = runIdRef.current
      const id = createId()
      setMessages((prev) => [
        ...prev,
        { id, direction: 'incoming', text, ts: Date.now(), source: 'stt', status: 'transcribed', author: scenario.caller.name, simulated },
      ])
      if (!simulated) return
      setSpeaking('caller')
      try {
        await speak(text, { voice: 'alternate', lang, rate: 1.02, pitch: 0.95 })
      } catch {
        /* TTS unavailable; text is still shown */
      } finally {
        if (runIdRef.current === runId) setSpeaking(null)
      }
    },
    [lang, scenario.caller.name],
  )

  const playNextReply = useCallback(async () => {
    const text = scenario.callerReplies[replyIndex]
    if (!text) {
      setNotice('The scripted caller has finished. Keep typing or end the call.')
      return
    }
    setReplyIndex((i) => i + 1)
    await callerSays(text, true)
  }, [callerSays, replyIndex, scenario.callerReplies])

  const sendFromUser = async (text: string) => {
    const runId = runIdRef.current
    const id = createId()
    setNotice(null)
    const tts = profileToTtsSettings(voiceProfile, lang)
    setMessages((prev) => [
      ...prev,
      { id, direction: 'outgoing', text, ts: Date.now(), source: 'tts', status: 'sent', author: scenario.user.name, voiceLabel: tts.profileName },
    ])
    setSpeaking('user')
    try {
      await speak(text, {
        voice: 'primary',
        lang: tts.lang,
        rate: tts.rate,
        pitch: tts.pitch,
        voiceName: tts.voiceName,
        onStart: () => update(id, { status: 'speaking' }),
      })
      update(id, { status: 'spoken' })
    } catch {
      update(id, { status: 'failed' })
      setNotice('Text-to-speech is not available in this browser.')
    } finally {
      if (runIdRef.current === runId) setSpeaking(null)
    }
    if (runIdRef.current === runId && autoReply && !micAsCaller) {
      await new Promise((r) => setTimeout(r, 700))
      if (runIdRef.current === runId) await playNextReply()
    }
  }

  const recognition = useSpeechRecognition({
    enabled: micAsCaller && phase === 'active',
    paused: speaking !== null,
    lang: getSpeechLocale(lang),
    onFinal: (text) => void callerSays(text, false),
  })

  const resetState = () => {
    runIdRef.current += 1
    stopSpeaking()
    setMessages([])
    setReplyIndex(0)
    setSpeaking(null)
    setStartedAt(null)
    setNotice(null)
    setMicAsCaller(false)
  }

  const switchScenario = (nextScenario: Scenario) => {
    resetState()
    setPhase('idle')
    setScenarioId(nextScenario.id)
    setLang(nextScenario.defaultLang)
  }

  const handleProfileChange = (id: string) => {
    const found = voiceProfiles.find((p) => p.id === id)
    if (!found) return
    setVoiceProfile(found)
    setActiveProfileId(found.id)
  }

  const ring = () => {
    resetState()
    setPhase('ringing')
  }

  const accept = () => {
    setPhase('active')
    setStartedAt(Date.now())
    void callerSays(scenario.callerOpening, true)
  }

  const endCall = () => {
    runIdRef.current += 1
    stopSpeaking()
    setSpeaking(null)
    setMicAsCaller(false)
    setPhase('ended')
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:py-10">
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm leading-relaxed"
      >
        <FlaskConical className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-pretty">
          <strong className="font-semibold">Demonstration mode.</strong> This runs on one device with no network call. Text-to-speech and
          speech recognition are real; the other caller is a scripted simulation (tagged “Simulated”) unless you switch on{' '}
          <em>Speak as caller</em> and use your own microphone.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Demonstration scenario"
        className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-1.5 sm:w-fit"
      >
        {SCENARIOS.map((s, idx) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={s.id === scenarioId}
            onClick={() => switchScenario(s)}
            className={cn(
              'rounded-xl px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              s.id === scenarioId ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Scenario {String.fromCharCode(65 + idx)} · {s.title}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        <section aria-labelledby="scenario-title" className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card">
          <div className="relative aspect-[16/10]">
            <ScenarioArtwork scenario={scenario} />
          </div>
          <div className="flex flex-1 flex-col gap-4 p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{scenario.place}</p>
              <h2 id="scenario-title" className="mt-2 text-xl font-semibold">
                {scenario.user.name} · {scenario.user.role}
              </h2>
              <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">{scenario.context}</p>
            </div>

            <div className="grid gap-3 rounded-2xl border border-border bg-background p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-muted-foreground">
                  <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                  Voice &amp; Language
                </span>
                <Link href="/voices" className="text-primary hover:underline">
                  Customize voice
                </Link>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  aria-label="Personalized voice profile"
                  value={voiceProfile.id}
                  onChange={(e) => handleProfileChange(e.target.value)}
                  className="h-9 rounded-xl border border-input bg-card px-2.5 text-xs focus-visible:border-primary focus-visible:outline-none"
                >
                  {voiceProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5 rounded-xl border border-input bg-card px-2.5">
                  <Languages className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <select
                    aria-label="Speech language"
                    value={lang}
                    onChange={(e) => setLang(e.target.value as SpeechLanguage)}
                    className="h-9 w-full bg-transparent text-xs focus:outline-none"
                  >
                    {(Object.keys(LANGUAGE_LABELS) as SpeechLanguage[]).map((key) => (
                      <option key={key} value={key} className="bg-card text-foreground">
                        {LANGUAGE_LABELS[key].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-3 rounded-2xl border border-border bg-background p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Other caller controls</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => void playNextReply()}
                  disabled={phase !== 'active' || speaking !== null}
                  className="h-10 rounded-xl"
                >
                  <Play className="size-4" aria-hidden="true" />
                  Play scripted reply
                </Button>
                <Button
                  variant={micAsCaller ? 'default' : 'outline'}
                  aria-pressed={micAsCaller}
                  onClick={() => setMicAsCaller((v) => !v)}
                  disabled={phase !== 'active' || !recognition.supported}
                  className="h-10 rounded-xl"
                >
                  {micAsCaller ? <Mic className="size-4" aria-hidden="true" /> : <MicOff className="size-4" aria-hidden="true" />}
                  Speak as caller
                </Button>
              </div>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={autoReply}
                  onChange={(e) => setAutoReply(e.target.checked)}
                  className="size-4 accent-primary"
                />
                Auto-reply with the script after each message
              </label>
              {!recognition.supported && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Speech recognition isn&apos;t supported here. Use Chrome or Edge to speak as the caller.
                </p>
              )}
              {recognition.error && <p className="text-xs text-destructive">{recognition.error}</p>}
            </div>
          </div>
        </section>

        <section
          aria-label="Simulated call screen"
          className="flex h-[640px] max-h-[80dvh] flex-col overflow-hidden rounded-3xl border border-border bg-card"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border p-4 md:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary font-heading font-semibold" aria-hidden="true">
                {scenario.caller.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-semibold">{scenario.caller.name}</h2>
                <p className="truncate text-sm tabular-nums text-muted-foreground">
                  {scenario.caller.number} · {LANGUAGE_LABELS[lang].short}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <CallTimer startedAt={phase === 'active' ? startedAt : null} className="font-heading text-lg font-semibold" />
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                {speaking === 'user' && (
                  <>
                    <Waveform active className="h-3" /> Speaking your text
                  </>
                )}
                {speaking === 'caller' && (
                  <>
                    <Waveform active tone="accent" className="h-3" /> Caller speaking · transcribing
                  </>
                )}
                {speaking === null && recognition.listening && (
                  <>
                    <Waveform active tone="accent" className="h-3" /> Listening for caller
                  </>
                )}
                {speaking === null && !recognition.listening && (phase === 'active' ? 'Demo call active' : phase === 'ended' ? 'Call ended' : 'Idle')}
              </span>
            </div>
          </header>

          {phase === 'idle' || phase === 'ringing' ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
              {phase === 'ringing' ? (
                <>
                  <span className="relative flex size-20 items-center justify-center rounded-full bg-accent/15 text-accent">
                    <span className="absolute inset-0 animate-ping rounded-full border-2 border-accent/40" aria-hidden="true" />
                    <PhoneIncoming className="size-8" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-lg font-semibold">{scenario.caller.name} is calling</p>
                    <p className="mt-1 text-sm text-muted-foreground">{scenario.user.name} can&apos;t answer out loud.</p>
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={() => setPhase('idle')} variant="destructive" className="h-12 rounded-full px-5">
                      <PhoneOff className="size-4" aria-hidden="true" />
                      Decline
                    </Button>
                    <Button onClick={accept} className="h-12 rounded-full bg-accent px-5 text-accent-foreground hover:bg-accent/90">
                      <Phone className="size-4" aria-hidden="true" />
                      Answer silently
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
                    Turn your sound on. Start the scenario to receive a simulated incoming call and reply by typing.
                  </p>
                  <Button onClick={ring} size="lg" className="h-12 gap-2 rounded-xl px-6 text-base">
                    <PhoneIncoming className="size-4" aria-hidden="true" />
                    Simulate incoming call
                  </Button>
                </>
              )}
            </div>
          ) : (
            <>
              <Conversation messages={messages} className="min-h-0 flex-1" />
              {notice && <p className="px-4 pb-2 text-xs text-muted-foreground md:px-6">{notice}</p>}
              {phase === 'active' ? (
                <div className="flex flex-col">
                  <Composer onSend={(t) => void sendFromUser(t)} disabled={speaking === 'user'} quickReplies={scenario.suggestions} />
                  <div className="flex justify-end border-t border-border p-3">
                    <Button onClick={endCall} className="h-11 gap-2 rounded-full bg-destructive px-5 text-destructive-foreground hover:bg-destructive/90">
                      <PhoneOff className="size-4" aria-hidden="true" />
                      End call
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center border-t border-border p-4">
                  <Button onClick={ring} variant="outline" className="h-11 gap-2 rounded-xl px-5">
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Replay scenario
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
