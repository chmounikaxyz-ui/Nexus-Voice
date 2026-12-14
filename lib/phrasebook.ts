const PHRASEBOOK_KEY = 'nexus-voice.phrasebook.v1'

export const DEFAULT_QUICK_PHRASES: string[] = [
  'I am currently in a meeting. Please tell me what happened.',
  'I have a sore throat, so I am typing via NEXUS-VOICE.',
  'Please speak slowly, I am reading your words on screen.',
  'Excuse me Sir, could you repeat the last point?',
  'Main abhi call par bol nahi sakta, please message ya speech mein bataiye.',
  'Main library mein hoon, main type karke reply kar raha hoon.',
]

export function loadQuickPhrases(): string[] {
  if (typeof window === 'undefined') return DEFAULT_QUICK_PHRASES
  try {
    const raw = window.localStorage.getItem(PHRASEBOOK_KEY)
    if (!raw) return DEFAULT_QUICK_PHRASES
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_QUICK_PHRASES
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
  } catch {
    return DEFAULT_QUICK_PHRASES
  }
}

export function saveQuickPhrases(phrases: string[]): string[] {
  const cleaned = phrases.map((p) => p.trim()).filter(Boolean).slice(0, 20)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PHRASEBOOK_KEY, JSON.stringify(cleaned))
    } catch {
      /* ignore storage error */
    }
  }
  return cleaned
}
