'use client'

import type { SpeechLanguage } from './types'

type SpeechRecognitionAlternativeLike = { transcript: string; confidence: number }
type SpeechRecognitionResultLike = {
  isFinal: boolean
  length: number
  [index: number]: SpeechRecognitionAlternativeLike
}
export type SpeechRecognitionEventLike = {
  resultIndex: number
  results: { length: number; [index: number]: SpeechRecognitionResultLike }
}
export type SpeechRecognitionErrorEventLike = { error: string; message?: string }

export type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  onstart: (() => void) | null
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

export const LANGUAGE_LABELS: Record<SpeechLanguage, { label: string; short: string; locale: string; hint: string }> = {
  en: {
    label: 'English',
    short: 'EN',
    locale: 'en-IN',
    hint: 'English speech recognition and synthesis',
  },
  hi: {
    label: 'Hindi (हिन्दी)',
    short: 'HI',
    locale: 'hi-IN',
    hint: 'Hindi speech recognition and Devanagari/Hindi synthesis',
  },
  mixed: {
    label: 'Mixed (English + Hindi)',
    short: 'EN+HI',
    locale: 'en-IN',
    hint: 'Indian English & Hinglish mixed speech recognition',
  },
}

export function getSpeechLocale(lang: SpeechLanguage = 'en'): string {
  return LANGUAGE_LABELS[lang]?.locale ?? 'en-IN'
}

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const isTtsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

export const isSttSupported = () => getSpeechRecognitionCtor() !== null

let voicesCache: SpeechSynthesisVoice[] = []

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isTtsSupported()) return []
  const current = window.speechSynthesis.getVoices()
  if (current.length) voicesCache = current
  return voicesCache
}

export function getOfflineVoiceCount(): number {
  return getAvailableVoices().filter((v) => v.localService).length
}

export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isTtsSupported()) return Promise.resolve([])
  const existing = window.speechSynthesis.getVoices()
  if (existing.length) {
    voicesCache = existing
    return Promise.resolve(existing)
  }
  return new Promise((resolve) => {
    const done = () => {
      voicesCache = window.speechSynthesis.getVoices()
      resolve(voicesCache)
    }
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true })
    setTimeout(done, 1500)
  })
}

function pickVoice(
  preference: 'primary' | 'alternate',
  lang: SpeechLanguage = 'en',
  preferredVoiceName?: string,
): SpeechSynthesisVoice | undefined {
  const voices = getAvailableVoices()
  if (!voices.length) return undefined

  if (preferredVoiceName) {
    const exact = voices.find((v) => v.name === preferredVoiceName)
    if (exact) return exact
  }

  let pool: SpeechSynthesisVoice[] = []
  if (lang === 'hi') {
    const hi = voices.filter((v) => v.lang.toLowerCase().startsWith('hi'))
    const enIn = voices.filter((v) => v.lang.toLowerCase() === 'en-in')
    pool = hi.length ? hi : enIn.length ? enIn : voices
  } else if (lang === 'mixed') {
    const inPool = voices.filter((v) => {
      const l = v.lang.toLowerCase()
      return l === 'en-in' || l.startsWith('hi')
    })
    const en = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
    pool = inPool.length ? inPool : en.length ? en : voices
  } else {
    const enIn = voices.filter((v) => v.lang.toLowerCase() === 'en-in')
    const en = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
    pool = enIn.length >= 2 ? enIn : en.length ? en : voices
  }

  const natural = pool.filter((v) => /natural|neural|google|samantha|aria|jenny|daniel|neerja|prabhat|swara|madhur/i.test(v.name))
  const ranked = natural.length >= 2 ? natural : pool
  return preference === 'primary' ? ranked[0] : (ranked[1] ?? ranked[0])
}

export type SpeakOptions = {
  voice?: 'primary' | 'alternate'
  voiceName?: string
  lang?: SpeechLanguage
  rate?: number
  pitch?: number
  onStart?: () => void
  onBoundary?: (charIndex: number) => void
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Speaks text with the browser's speech synthesis engine. Resolves when playback ends. */
export function speak(text: string, options: SpeakOptions = {}): Promise<void> {
  if (!isTtsSupported()) return Promise.reject(new Error('Text-to-speech is not supported in this browser.'))
  return new Promise((resolve, reject) => {
    const lang = options.lang ?? 'en'
    const utterance = new SpeechSynthesisUtterance(text)
    const voice = pickVoice(options.voice ?? 'primary', lang, options.voiceName)
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang || getSpeechLocale(lang)
    utterance.rate = clamp(options.rate ?? 1, 0.5, 2)
    utterance.pitch = clamp(options.pitch ?? 1, 0.5, 2)
    utterance.onstart = () => options.onStart?.()
    utterance.onboundary = (e) => options.onBoundary?.(e.charIndex)
    utterance.onend = () => resolve()
    utterance.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') resolve()
      else reject(new Error(e.error))
    }
    window.speechSynthesis.speak(utterance)
  })
}

export function stopSpeaking() {
  if (isTtsSupported()) window.speechSynthesis.cancel()
}
