'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getSpeechRecognitionCtor, type SpeechRecognitionLike } from '@/lib/speech'

type Options = {
  /** Whether recognition should be running. */
  enabled: boolean
  /** Temporarily suspend recognition (e.g. while synthesized speech is playing, to avoid echo). */
  paused?: boolean
  lang?: string
  onFinal: (text: string) => void
  onInterim?: (text: string) => void
}

const subscribeNoop = () => () => {}

export function useSpeechRecognition({ enabled, paused = false, lang = 'en-US', onFinal, onInterim }: Options) {
  const supported = useSyncExternalStore(
    subscribeNoop,
    () => getSpeechRecognitionCtor() !== null,
    () => false,
  )
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const shouldRunRef = useRef(false)
  const callbacksRef = useRef({ onFinal, onInterim })
  callbacksRef.current = { onFinal, onInterim }

  const active = enabled && !paused

  useEffect(() => {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor || !active) return

    shouldRunRef.current = true
    const recognition = new Ctor()
    recognition.lang = lang
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognitionRef.current = recognition

    recognition.onstart = () => {
      setListening(true)
      setError(null)
    }
    recognition.onresult = (event) => {
      let interimText = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const transcript = result[0]?.transcript ?? ''
        if (result.isFinal) {
          const clean = transcript.trim()
          if (clean) callbacksRef.current.onFinal(clean)
        } else {
          interimText += transcript
        }
      }
      setInterim(interimText)
      callbacksRef.current.onInterim?.(interimText)
    }
    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        shouldRunRef.current = false
        setError('Microphone access was blocked. Allow microphone permission to enable live transcription.')
        return
      }
      setError(`Speech recognition error: ${event.error}`)
    }
    recognition.onend = () => {
      setListening(false)
      setInterim('')
      callbacksRef.current.onInterim?.('')
      if (shouldRunRef.current) {
        setTimeout(() => {
          if (shouldRunRef.current && recognitionRef.current === recognition) {
            try {
              recognition.start()
            } catch {
              /* already started */
            }
          }
        }, 250)
      }
    }

    try {
      recognition.start()
    } catch {
      /* already started */
    }

    return () => {
      shouldRunRef.current = false
      recognitionRef.current = null
      recognition.onend = null
      recognition.abort()
      setListening(false)
      setInterim('')
    }
  }, [active, lang])

  const clearError = useCallback(() => setError(null), [])

  return { supported, listening, interim, error, clearError }
}
