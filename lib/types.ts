export type MessageDirection = 'outgoing' | 'incoming'

export type MessageStatus = 'sent' | 'speaking' | 'spoken' | 'failed' | 'transcribed'

export type SpeechLanguage = 'en' | 'hi' | 'mixed'

export type VoiceProfileKind = 'preset' | 'donor' | 'personal'

export type VoiceProfile = {
  id: string
  name: string
  kind: VoiceProfileKind
  description: string
  lang: SpeechLanguage
  rate: number
  pitch: number
  preferredVoiceName?: string
  consentNote?: string
  sampleCount?: number
  sampleClips?: string[]
  createdAt?: number
}

export type TtsVoiceSettings = {
  lang: SpeechLanguage
  rate: number
  pitch: number
  voiceName?: string
  profileName?: string
}

export type ChatMessage = {
  id: string
  direction: MessageDirection
  text: string
  ts: number
  /** tts = typed text converted to speech, stt = spoken words converted to text */
  source: 'tts' | 'stt'
  status: MessageStatus
  author: string
  simulated?: boolean
  voiceLabel?: string
}

export type CallMode = 'silent' | 'speaking'

export type CallPhase = 'idle' | 'joining' | 'waiting' | 'connecting' | 'connected' | 'ended'

export const createId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
