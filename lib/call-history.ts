import type { CallMode, ChatMessage, SpeechLanguage } from './types'

export type CallRecord = {
  id: string
  room: string
  peerName: string
  mode: CallMode
  lang: SpeechLanguage
  startedAt: number
  endedAt: number
  messages: ChatMessage[]
}

const HISTORY_KEY = 'nexus-voice.call-history.v1'
const MAX_RECORDS = 15

export function loadCallHistory(): CallRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as CallRecord[]) : []
  } catch {
    return []
  }
}

export function saveCallRecord(record: CallRecord): CallRecord[] {
  if (typeof window === 'undefined' || record.messages.length === 0) return loadCallHistory()
  const next = [record, ...loadCallHistory().filter((r) => r.id !== record.id)].slice(0, MAX_RECORDS)
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  } catch {
    /* ignore quota errors */
  }
  return next
}

export function clearCallHistory(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(HISTORY_KEY)
  } catch {
    /* ignore */
  }
}

export function formatTranscriptText(record: Pick<CallRecord, 'room' | 'peerName' | 'startedAt' | 'messages'>): string {
  const header = [
    `NEXUS-VOICE Call Transcript`,
    `Call #${record.room} · With: ${record.peerName}`,
    `Date: ${new Date(record.startedAt).toLocaleString()}`,
    '----------------------------------------',
  ]
  const lines = record.messages.map((m) => {
    const time = new Date(m.ts).toLocaleTimeString()
    const tag = m.source === 'tts' ? 'Typed→Speech' : 'Speech→Text'
    return `[${time}] ${m.author} (${tag}): ${m.text}`
  })
  return [...header, ...lines].join('\n')
}
