'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  Check,
  MessageSquarePlus,
  Mic,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Waveform } from '@/components/call/waveform'
import { analyzeRecordedVoice, type PitchAnalysis } from '@/lib/audio-analysis'
import { loadQuickPhrases, saveQuickPhrases } from '@/lib/phrasebook'
import { getAvailableVoices, getOfflineVoiceCount, isTtsSupported, LANGUAGE_LABELS, loadVoices, speak, stopSpeaking } from '@/lib/speech'
import type { SpeechLanguage, VoiceProfile } from '@/lib/types'
import { cn } from '@/lib/utils'
import {
  BUILTIN_VOICE_PROFILES,
  deletePersonalProfile,
  getActiveProfileId,
  loadPersonalProfiles,
  profileToTtsSettings,
  savePersonalProfile,
  setActiveProfileId,
  VOICE_CALIBRATION_PROMPTS,
} from '@/lib/voice-profiles'

const subscribeNoop = () => () => {}

const SAMPLE_PREVIEW_TEXT: Record<SpeechLanguage, string> = {
  en: 'Hello, this is my personalized voice on NEXUS-VOICE.',
  hi: 'नमस्ते, यह नेक्सस वॉइस पर मेरी आवाज़ है।',
  mixed: 'Hi, main abhi meeting mein hoon, please tell me what happened.',
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Could not read recorded audio.'))
    }
    reader.onerror = () => reject(new Error('Could not read recorded audio.'))
    reader.readAsDataURL(blob)
  })
}

export function VoiceStudio() {
  const ttsSupported = useSyncExternalStore(subscribeNoop, isTtsSupported, () => false)
  const [personalProfiles, setPersonalProfiles] = useState<VoiceProfile[]>([])
  const [activeId, setActiveId] = useState<string>(BUILTIN_VOICE_PROFILES[0].id)
  const [deviceVoices, setDeviceVoices] = useState<SpeechSynthesisVoice[]>([])
  const [offlineVoiceCount, setOfflineVoiceCount] = useState(0)
  const [previewingId, setPreviewingId] = useState<string | null>(null)
  const [testText, setTestText] = useState(SAMPLE_PREVIEW_TEXT.en)

  // Custom voice builder state
  const [customName, setCustomName] = useState('')
  const [customLang, setCustomLang] = useState<SpeechLanguage>('mixed')
  const [customRate, setCustomRate] = useState(1.0)
  const [customPitch, setCustomPitch] = useState(1.0)
  const [preferredVoiceName, setPreferredVoiceName] = useState('')
  const [samples, setSamples] = useState<Record<string, string>>({})
  const [pitchAnalysis, setPitchAnalysis] = useState<PitchAnalysis | null>(null)
  const [recordingId, setRecordingId] = useState<string | null>(null)
  const [recordError, setRecordError] = useState<string | null>(null)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)

  // Quick phrasebook state
  const [phrases, setPhrases] = useState<string[]>([])
  const [newPhrase, setNewPhrase] = useState('')

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])

  useEffect(() => {
    setPersonalProfiles(loadPersonalProfiles())
    setActiveId(getActiveProfileId())
    setPhrases(loadQuickPhrases())
    void loadVoices().then((voices) => {
      setDeviceVoices(voices)
      setOfflineVoiceCount(getOfflineVoiceCount())
    })
    return () => {
      stopSpeaking()
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const allProfiles = [...personalProfiles, ...BUILTIN_VOICE_PROFILES]
  const activeProfile = allProfiles.find((p) => p.id === activeId) ?? BUILTIN_VOICE_PROFILES[0]

  const selectProfile = (profile: VoiceProfile) => {
    setActiveId(profile.id)
    setActiveProfileId(profile.id)
    setTestText(SAMPLE_PREVIEW_TEXT[profile.lang])
  }

  const previewProfile = async (profile: VoiceProfile, customPhrase?: string) => {
    if (!ttsSupported) return
    stopSpeaking()
    setPreviewingId(profile.id)
    try {
      await loadVoices()
      const settings = profileToTtsSettings(profile)
      await speak(customPhrase || SAMPLE_PREVIEW_TEXT[profile.lang], {
        lang: settings.lang,
        rate: settings.rate,
        pitch: settings.pitch,
        voiceName: settings.voiceName,
      })
    } catch {
      /* ignore TTS failure */
    } finally {
      setPreviewingId(null)
    }
  }

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
  }

  const startRecording = async (promptId: string) => {
    setRecordError(null)
    setSaveNotice(null)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecordError('Microphone recording is not supported in this browser.')
      return
    }
    if (recordingId) {
      stopRecording()
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const recorder = new MediaRecorder(stream)
      recorderRef.current = recorder
      setRecordingId(promptId)

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        streamRef.current = null
        recorderRef.current = null
        setRecordingId(null)
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        chunksRef.current = []
        if (blob.size === 0) return
        try {
          const dataUrl = await readBlobAsDataUrl(blob)
          setSamples((prev) => ({ ...prev, [promptId]: dataUrl }))
          const analysis = await analyzeRecordedVoice(dataUrl)
          if (analysis) {
            setPitchAnalysis(analysis)
            setCustomPitch(analysis.suggestedPitch)
          }
        } catch {
          setRecordError('Could not store the audio sample.')
        }
      }
      recorder.start()
    } catch {
      setRecordError('Microphone access was denied. Allow mic access to record short voice samples.')
      setRecordingId(null)
    }
  }

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault()
    setSaveNotice(null)
    const clipList = Object.values(samples)
    const cleanName = customName.trim() || 'My Personal Voice'
    const profile: VoiceProfile = {
      id: `personal-${Date.now()}`,
      name: cleanName,
      kind: 'personal',
      description: pitchAnalysis
        ? `Calibrated at ${pitchAnalysis.hz} Hz (${pitchAnalysis.registerLabel}) from ${clipList.length} sample${clipList.length === 1 ? '' : 's'}.`
        : `Personalized voice built from ${clipList.length} local sample${clipList.length === 1 ? '' : 's'} (${LANGUAGE_LABELS[customLang].label}).`,
      lang: customLang,
      rate: customRate,
      pitch: customPitch,
      preferredVoiceName: preferredVoiceName || undefined,
      sampleCount: clipList.length,
      sampleClips: clipList,
      createdAt: Date.now(),
    }

    const res = savePersonalProfile(profile)
    if (!res.ok) {
      setRecordError('Could not save profile to local browser storage.')
      return
    }
    const updated = loadPersonalProfiles()
    setPersonalProfiles(updated)
    selectProfile(profile)
    setCustomName('')
    setSamples({})
    setPitchAnalysis(null)
    setSaveNotice(
      res.savedWithoutAudio
        ? 'Profile saved and activated. Recorded audio clips exceeded browser storage quota so only tuning parameters were kept.'
        : 'Personal voice profile saved locally and set as your active NEXUS-VOICE output.',
    )
  }

  const handleDelete = (id: string) => {
    const remaining = deletePersonalProfile(id)
    setPersonalProfiles(remaining)
    setActiveId(getActiveProfileId())
  }

  const addPhrase = (e: FormEvent) => {
    e.preventDefault()
    const clean = newPhrase.trim()
    if (!clean) return
    const next = saveQuickPhrases([clean, ...phrases.filter((p) => p !== clean)])
    setPhrases(next)
    setNewPhrase('')
  }

  const removePhrase = (phrase: string) => {
    setPhrases(saveQuickPhrases(phrases.filter((p) => p !== phrase)))
  }

  const recordedCount = Object.keys(samples).length
  const relevantVoices = deviceVoices.length ? deviceVoices : getAvailableVoices()

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 md:py-12">
      <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Voice personalization</p>
          <h1 className="mt-2 text-balance font-heading text-2xl font-semibold tracking-tight md:text-4xl">
            Sound like yourself, or pick a consented voice.
          </h1>
          <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground md:text-base">
            Users who can speak record short samples in English, Hindi, or mixed speech to calibrate a personalized voice profile. Others
            can choose a preset or consented donor voice for live calls and demo mode.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/demo" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-11 gap-2 rounded-xl px-4')}>
            Try in demo
          </Link>
          <Link href="/call" className={cn(buttonVariants({ size: 'lg' }), 'h-11 gap-2 rounded-xl px-5')}>
            Use in live call
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="active-voice-title" className="rounded-3xl border border-primary/40 bg-primary/5 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Active voice profile</p>
            <h2 id="active-voice-title" className="mt-1 text-xl font-semibold">
              {activeProfile.name}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {LANGUAGE_LABELS[activeProfile.lang].label} · Rate {activeProfile.rate.toFixed(2)}× · Pitch {activeProfile.pitch.toFixed(2)} ·{' '}
              {offlineVoiceCount} local offline device voice{offlineVoiceCount === 1 ? '' : 's'} detected
            </p>
          </div>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row md:max-w-lg">
            <input
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              aria-label="Test phrase for active voice"
              className="h-11 flex-1 rounded-xl border border-input bg-background px-4 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
            <Button
              type="button"
              disabled={!ttsSupported}
              onClick={() => void previewProfile(activeProfile, testText)}
              className="h-11 gap-2 rounded-xl px-5"
            >
              {previewingId === activeProfile.id ? <Waveform active className="h-3" /> : <Volume2 className="size-4" aria-hidden="true" />}
              Speak sample
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
        <section aria-labelledby="profiles-list-title" className="flex flex-col gap-4">
          <div>
            <h2 id="profiles-list-title" className="text-xl font-semibold">
              Presets, consented donor voices &amp; saved profiles
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your selection automatically applies to Demo Mode and Live Calls on this device.
            </p>
          </div>

          <div className="grid gap-3">
            {allProfiles.map((profile) => {
              const selected = profile.id === activeProfile.id
              const badge =
                profile.kind === 'personal' ? 'Personal' : profile.kind === 'donor' ? 'Consented donor' : 'Preset'
              return (
                <article
                  key={profile.id}
                  className={cn(
                    'flex flex-col gap-3 rounded-2xl border p-5 transition-colors',
                    selected ? 'border-primary bg-primary/10' : 'border-border bg-card',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{profile.name}</h3>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider',
                            profile.kind === 'personal'
                              ? 'bg-primary/20 text-primary'
                              : profile.kind === 'donor'
                                ? 'bg-accent/20 text-accent'
                                : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {badge}
                        </span>
                        <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                          {LANGUAGE_LABELS[profile.lang].short}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{profile.description}</p>
                      {profile.consentNote && (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-accent">
                          <UserCheck className="size-3.5" aria-hidden="true" />
                          {profile.consentNote}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!ttsSupported}
                        onClick={() => void previewProfile(profile)}
                        className="h-9 gap-1.5 rounded-xl px-3"
                      >
                        <Play className="size-3.5" aria-hidden="true" />
                        {previewingId === profile.id ? 'Playing…' : 'Preview'}
                      </Button>
                      <Button
                        type="button"
                        variant={selected ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => selectProfile(profile)}
                        className="h-9 gap-1.5 rounded-xl px-3"
                      >
                        {selected && <Check className="size-3.5" aria-hidden="true" />}
                        {selected ? 'Active' : 'Use voice'}
                      </Button>
                      {profile.kind === 'personal' && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${profile.name}`}
                          onClick={() => handleDelete(profile.id)}
                          className="size-9 rounded-xl text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {profile.sampleClips && profile.sampleClips.length > 0 && (
                    <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
                      {profile.sampleClips.map((src, i) => (
                        <div key={i} className="flex items-center gap-2 rounded-xl bg-background px-3 py-1.5 text-xs">
                          <span className="text-muted-foreground">Sample {i + 1}</span>
                          <audio controls src={src} className="h-7 max-w-44" />
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="record-personal-title" className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Create personal voice
              </p>
              <h2 id="record-personal-title" className="mt-1.5 text-xl font-semibold">
                Record short voice samples
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Record 1 to 3 short phrases below. NEXUS-VOICE analyzes your fundamental vocal pitch (Hz) and calibrates your profile
                automatically.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {VOICE_CALIBRATION_PROMPTS.map((prompt) => {
                const isRecording = recordingId === prompt.id
                const recordedSrc = samples[prompt.id]
                return (
                  <div key={prompt.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-background p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-primary">{prompt.label}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant={isRecording ? 'destructive' : 'outline'}
                        onClick={() => (isRecording ? stopRecording() : void startRecording(prompt.id))}
                        className="h-8 gap-1.5 rounded-lg px-3"
                      >
                        {isRecording ? (
                          <>
                            <Square className="size-3" aria-hidden="true" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Mic className="size-3.5" aria-hidden="true" />
                            {recordedSrc ? 'Re-record' : 'Record'}
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="text-sm leading-relaxed">&ldquo;{prompt.text}&rdquo;</p>
                    {isRecording && (
                      <span className="inline-flex items-center gap-2 text-xs text-destructive">
                        <Waveform active tone="accent" className="h-3" /> Recording sample… speak clearly
                      </span>
                    )}
                    {recordedSrc && !isRecording && <audio controls src={recordedSrc} className="mt-1 h-8 w-full" />}
                  </div>
                )
              })}
            </div>

            {pitchAnalysis && (
              <div className="flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent/10 px-3.5 py-2.5 text-xs text-accent">
                <Activity className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  Detected vocal pitch: <strong>{pitchAnalysis.hz} Hz</strong> ({pitchAnalysis.registerLabel}) → auto-tuned pitch to{' '}
                  <strong>{pitchAnalysis.suggestedPitch.toFixed(2)}</strong>
                </span>
              </div>
            )}

            {recordError && (
              <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {recordError}
              </p>
            )}

            <form onSubmit={handleSaveProfile} className="flex flex-col gap-4 border-t border-border pt-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-name" className="text-sm font-medium">
                  Voice profile name
                </label>
                <input
                  id="profile-name"
                  value={customName}
                  maxLength={40}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Arjun's Personal Voice"
                  className="h-10 rounded-xl border border-input bg-background px-3.5 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="profile-lang" className="text-sm font-medium">
                    Primary language
                  </label>
                  <select
                    id="profile-lang"
                    value={customLang}
                    onChange={(e) => setCustomLang(e.target.value as SpeechLanguage)}
                    className="h-10 rounded-xl border border-input bg-background px-3 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="mixed">Mixed (English + Hindi)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="base-synth-voice" className="text-sm font-medium">
                    Base synthesizer voice
                  </label>
                  <select
                    id="base-synth-voice"
                    value={preferredVoiceName}
                    onChange={(e) => setPreferredVoiceName(e.target.value)}
                    className="h-10 rounded-xl border border-input bg-background px-3 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    <option value="">Auto-select best device voice</option>
                    {relevantVoices.map((v) => (
                      <option key={`${v.name}-${v.lang}`} value={v.name}>
                        {v.name} ({v.lang}){v.localService ? ' · Offline' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                  <span>Speaking rate ({customRate.toFixed(2)}×)</span>
                  <input
                    type="range"
                    min={0.75}
                    max={1.3}
                    step={0.05}
                    value={customRate}
                    onChange={(e) => setCustomRate(Number(e.target.value))}
                    className="accent-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                  <span>Pitch ({customPitch.toFixed(2)})</span>
                  <input
                    type="range"
                    min={0.7}
                    max={1.35}
                    step={0.05}
                    value={customPitch}
                    onChange={(e) => setCustomPitch(Number(e.target.value))}
                    className="accent-primary"
                  />
                </label>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-border bg-surface p-3 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                <p>
                  Samples stay on your device in browser storage and calibrate your Web Speech playback pitch. The planned offline Android
                  engine uses these samples for on-device neural voice synthesis.
                </p>
              </div>

              {saveNotice && (
                <p role="status" className="rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-accent">
                  {saveNotice}
                </p>
              )}

              <Button type="submit" size="lg" className="h-11 gap-2 rounded-xl">
                <Sparkles className="size-4" aria-hidden="true" />
                Save &amp; activate voice {recordedCount > 0 ? `(${recordedCount} sample${recordedCount === 1 ? '' : 's'})` : '(tuning only)'}
              </Button>
            </form>
          </section>

          <section aria-labelledby="phrasebook-title" className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6">
            <div>
              <h2 id="phrasebook-title" className="flex items-center gap-2 text-lg font-semibold">
                <MessageSquarePlus className="size-4 text-primary" aria-hidden="true" />
                Quick-reply phrasebook
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Saved phrases appear as one-tap buttons in live calls—even offline.
              </p>
            </div>

            <form onSubmit={addPhrase} className="flex gap-2">
              <input
                value={newPhrase}
                maxLength={140}
                onChange={(e) => setNewPhrase(e.target.value)}
                placeholder="Add a phrase in English, Hindi, or Hinglish…"
                aria-label="New quick-reply phrase"
                className="h-10 flex-1 rounded-xl border border-input bg-background px-3.5 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              />
              <Button type="submit" variant="outline" className="h-10 rounded-xl px-4">
                Add
              </Button>
            </form>

            <ul className="flex flex-wrap gap-2">
              {phrases.map((phrase) => (
                <li
                  key={phrase}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-background py-1 pr-2 pl-3 text-xs text-muted-foreground"
                >
                  <button
                    type="button"
                    disabled={!ttsSupported}
                    onClick={() => void speak(phrase, { lang: activeProfile.lang, rate: activeProfile.rate, pitch: activeProfile.pitch })}
                    className="truncate text-left hover:text-foreground"
                    title="Click to preview aloud"
                  >
                    {phrase}
                  </button>
                  <button
                    type="button"
                    onClick={() => removePhrase(phrase)}
                    aria-label={`Remove phrase ${phrase}`}
                    className="rounded-full p-0.5 text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
