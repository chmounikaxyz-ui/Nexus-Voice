import type { SpeechLanguage, TtsVoiceSettings, VoiceProfile } from './types'

export const BUILTIN_VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'preset-en-clear',
    name: 'Clear English (Preset)',
    kind: 'preset',
    description: 'Balanced neural-style English output tuned for calls, classrooms, and meetings.',
    lang: 'en',
    rate: 1.0,
    pitch: 1.0,
  },
  {
    id: 'preset-mixed-in',
    name: 'English + Hindi Mixed (Preset)',
    kind: 'preset',
    description: 'Indian English cadence designed for mixed English & Hindi (Hinglish) conversations.',
    lang: 'mixed',
    rate: 1.0,
    pitch: 1.02,
  },
  {
    id: 'preset-hi-natural',
    name: 'Hindi Natural (Preset)',
    kind: 'preset',
    description: 'Warm Hindi speech synthesis profile using available device Hindi voices.',
    lang: 'hi',
    rate: 0.98,
    pitch: 1.0,
  },
  {
    id: 'donor-aarav',
    name: 'Aarav · Donor Voice',
    kind: 'donor',
    description: 'Calm, steady lower-register voice donated with consent for users who cannot record.',
    lang: 'mixed',
    rate: 0.96,
    pitch: 0.88,
    consentNote: 'Consented donor profile · Licensed for assistive non-commercial voice use',
  },
  {
    id: 'donor-meera',
    name: 'Meera · Donor Voice',
    kind: 'donor',
    description: 'Clear, expressive mid-register voice donated with consent for daily communication.',
    lang: 'en',
    rate: 1.0,
    pitch: 1.08,
    consentNote: 'Consented donor profile · Licensed for assistive non-commercial voice use',
  },
]

export const VOICE_CALIBRATION_PROMPTS: { id: string; lang: SpeechLanguage; label: string; text: string }[] = [
  {
    id: 'sample-en',
    lang: 'en',
    label: 'Sample 1 · English',
    text: 'Hello, I am speaking through NEXUS-VOICE so we can communicate clearly.',
  },
  {
    id: 'sample-hi',
    lang: 'hi',
    label: 'Sample 2 · Hindi',
    text: 'नमस्ते, मैं अभी बोल नहीं सकता, लेकिन आप मेरी आवाज़ साफ सुन सकते हैं।',
  },
  {
    id: 'sample-mixed',
    lang: 'mixed',
    label: 'Sample 3 · Mixed speech',
    text: 'Hi, main abhi meeting mein hoon, please call ya message par update de dijiye.',
  },
]

const PERSONAL_PROFILES_KEY = 'nexus-voice.personal-profiles.v1'
const ACTIVE_PROFILE_KEY = 'nexus-voice.active-profile.v1'

export function loadPersonalProfiles(): VoiceProfile[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(PERSONAL_PROFILES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as VoiceProfile[]) : []
  } catch {
    return []
  }
}

export function loadAllVoiceProfiles(): VoiceProfile[] {
  return [...loadPersonalProfiles(), ...BUILTIN_VOICE_PROFILES]
}

export function savePersonalProfile(profile: VoiceProfile): { ok: boolean; savedWithoutAudio?: boolean } {
  if (typeof window === 'undefined') return { ok: false }
  const existing = loadPersonalProfiles().filter((p) => p.id !== profile.id)
  const next = [profile, ...existing]
  try {
    window.localStorage.setItem(PERSONAL_PROFILES_KEY, JSON.stringify(next))
    return { ok: true }
  } catch {
    // Retry without audio blobs if localStorage quota is tight
    const trimmed = next.map((p) => ({ ...p, sampleClips: undefined }))
    try {
      window.localStorage.setItem(PERSONAL_PROFILES_KEY, JSON.stringify(trimmed))
      return { ok: true, savedWithoutAudio: true }
    } catch {
      return { ok: false }
    }
  }
}

export function deletePersonalProfile(id: string): VoiceProfile[] {
  if (typeof window === 'undefined') return []
  const next = loadPersonalProfiles().filter((p) => p.id !== id)
  try {
    window.localStorage.setItem(PERSONAL_PROFILES_KEY, JSON.stringify(next))
    if (getActiveProfileId() === id) {
      setActiveProfileId(BUILTIN_VOICE_PROFILES[0].id)
    }
  } catch {
    /* ignore storage error */
  }
  return next
}

export function getActiveProfileId(): string {
  if (typeof window === 'undefined') return BUILTIN_VOICE_PROFILES[0].id
  try {
    return window.localStorage.getItem(ACTIVE_PROFILE_KEY) || BUILTIN_VOICE_PROFILES[0].id
  } catch {
    return BUILTIN_VOICE_PROFILES[0].id
  }
}

export function setActiveProfileId(id: string) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ACTIVE_PROFILE_KEY, id)
  } catch {
    /* ignore */
  }
}

export function getActiveVoiceProfile(): VoiceProfile {
  const all = loadAllVoiceProfiles()
  const activeId = getActiveProfileId()
  return all.find((p) => p.id === activeId) ?? BUILTIN_VOICE_PROFILES[0]
}

export function profileToTtsSettings(profile: VoiceProfile, overrideLang?: SpeechLanguage): TtsVoiceSettings {
  return {
    lang: overrideLang ?? profile.lang,
    rate: profile.rate,
    pitch: profile.pitch,
    voiceName: profile.preferredVoiceName,
    profileName: profile.name,
  }
}
