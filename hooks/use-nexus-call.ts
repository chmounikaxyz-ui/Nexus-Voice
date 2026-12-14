'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { clearCallHistory, loadCallHistory, saveCallRecord, type CallRecord } from '@/lib/call-history'
import { DEFAULT_QUICK_PHRASES, loadQuickPhrases } from '@/lib/phrasebook'
import { getSpeechLocale, loadVoices, speak, stopSpeaking } from '@/lib/speech'
import {
  createId,
  type CallMode,
  type CallPhase,
  type ChatMessage,
  type SpeechLanguage,
  type TtsVoiceSettings,
  type VoiceProfile,
} from '@/lib/types'
import {
  BUILTIN_VOICE_PROFILES,
  getActiveVoiceProfile,
  loadAllVoiceProfiles,
  profileToTtsSettings,
  setActiveProfileId,
} from '@/lib/voice-profiles'
import { useSpeechRecognition } from './use-speech-recognition'

export type MicPermission = 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported'
export type AudioLinkState = 'idle' | 'connecting' | 'connected' | 'failed'

type Peer = { name: string; mode: CallMode }

type SignalPayload =
  | { type: 'offer'; sdp: RTCSessionDescriptionInit }
  | { type: 'answer'; sdp: RTCSessionDescriptionInit }
  | { type: 'candidate'; candidate: RTCIceCandidateInit }

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

export function useNexusCall() {
  const [phase, setPhase] = useState<CallPhase>('idle')
  const [room, setRoom] = useState('')
  const [selfName, setSelfName] = useState('')
  const [mode, setModeState] = useState<CallMode>('silent')
  const [lang, setLang] = useState<SpeechLanguage>('en')
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>(BUILTIN_VOICE_PROFILES)
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile>(BUILTIN_VOICE_PROFILES[0])
  const [quickPhrases, setQuickPhrases] = useState<string[]>(DEFAULT_QUICK_PHRASES)
  const [history, setHistory] = useState<CallRecord[]>([])
  const [peer, setPeer] = useState<Peer | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [remoteInterim, setRemoteInterim] = useState('')
  const [micPermission, setMicPermission] = useState<MicPermission>('unknown')
  const [micOn, setMicOnState] = useState(false)
  const [speakerOn, setSpeakerOn] = useState(true)
  const [transcribing, setTranscribing] = useState(false)
  const [monitorLocal, setMonitorLocal] = useState(false)
  const [localSpeaking, setLocalSpeaking] = useState(false)
  const [audioLink, setAudioLink] = useState<AudioLinkState>('idle')
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [connectedAt, setConnectedAt] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const socketRef = useRef<Socket | null>(null)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([])
  const speechQueueRef = useRef<Promise<void>>(Promise.resolve())
  const speakerOnRef = useRef(speakerOn)
  const selfNameRef = useRef(selfName)
  const peerRef = useRef<Peer | null>(null)
  const langRef = useRef(lang)
  const voiceProfileRef = useRef(voiceProfile)
  const messagesRef = useRef(messages)
  const roomRef = useRef(room)
  const modeRef = useRef(mode)
  const connectedAtRef = useRef(connectedAt)

  useEffect(() => {
    speakerOnRef.current = speakerOn
  }, [speakerOn])
  useEffect(() => {
    selfNameRef.current = selfName
  }, [selfName])
  useEffect(() => {
    peerRef.current = peer
  }, [peer])
  useEffect(() => {
    langRef.current = lang
  }, [lang])
  useEffect(() => {
    voiceProfileRef.current = voiceProfile
  }, [voiceProfile])
  useEffect(() => {
    messagesRef.current = messages
  }, [messages])
  useEffect(() => {
    roomRef.current = room
  }, [room])
  useEffect(() => {
    modeRef.current = mode
  }, [mode])
  useEffect(() => {
    connectedAtRef.current = connectedAt
  }, [connectedAt])

  const refreshVoiceProfiles = useCallback(() => {
    const profiles = loadAllVoiceProfiles()
    const active = getActiveVoiceProfile()
    setVoiceProfiles(profiles)
    setVoiceProfile(active)
    setLang(active.lang)
    setQuickPhrases(loadQuickPhrases())
    setHistory(loadCallHistory())
  }, [])

  useEffect(() => {
    refreshVoiceProfiles()
  }, [refreshVoiceProfiles])

  const selectVoiceProfile = useCallback((id: string) => {
    const profiles = loadAllVoiceProfiles()
    const found = profiles.find((p) => p.id === id)
    if (!found) return
    setActiveProfileId(found.id)
    setVoiceProfiles(profiles)
    setVoiceProfile(found)
    setLang(found.lang)
  }, [])

  const persistCurrentCall = useCallback(() => {
    const currentMsgs = messagesRef.current
    if (!currentMsgs.length || !roomRef.current) return
    const nextHistory = saveCallRecord({
      id: `${roomRef.current}-${connectedAtRef.current ?? Date.now()}`,
      room: roomRef.current,
      peerName: peerRef.current?.name ?? 'Participant',
      mode: modeRef.current,
      lang: langRef.current,
      startedAt: connectedAtRef.current ?? currentMsgs[0].ts,
      endedAt: Date.now(),
      messages: currentMsgs,
    })
    setHistory(nextHistory)
  }, [])

  const clearHistory = useCallback(() => {
    clearCallHistory()
    setHistory([])
  }, [])

  useEffect(() => {
    void loadVoices()
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicPermission('unsupported')
      return
    }
    if (!navigator.permissions?.query) return
    let status: PermissionStatus | null = null
    navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((s) => {
        status = s
        setMicPermission(s.state as MicPermission)
        s.onchange = () => setMicPermission(s.state as MicPermission)
      })
      .catch(() => {})
    return () => {
      if (status) status.onchange = null
    }
  }, [])

  const updateMessage = useCallback((id: string, patch: Partial<ChatMessage>) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }, [])

  const enqueueSpeech = useCallback((text: string, tts?: TtsVoiceSettings, onStart?: () => void) => {
    const run = async () => {
      setLocalSpeaking(true)
      try {
        await speak(text, {
          lang: tts?.lang,
          rate: tts?.rate,
          pitch: tts?.pitch,
          voiceName: tts?.voiceName,
          onStart,
        })
      } finally {
        setLocalSpeaking(false)
      }
    }
    const next = speechQueueRef.current.then(run, run)
    speechQueueRef.current = next.catch(() => {})
    return next
  }, [])

  const requestMicrophone = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicPermission('unsupported')
      return null
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      setMicPermission('granted')
      return stream
    } catch {
      setMicPermission('denied')
      return null
    }
  }, [])

  const teardown = useCallback(() => {
    socketRef.current?.emit('leave')
    socketRef.current?.disconnect()
    socketRef.current = null
    pcRef.current?.close()
    pcRef.current = null
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    pendingCandidatesRef.current = []
    stopSpeaking()
    setRemoteStream(null)
    setRemoteInterim('')
    setAudioLink('idle')
    setTranscribing(false)
    setLocalSpeaking(false)
  }, [])

  useEffect(() => teardown, [teardown])

  const createPeerConnection = useCallback((socket: Socket) => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
    const local = localStreamRef.current
    if (local) {
      local.getTracks().forEach((track) => pc.addTrack(track, local))
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' })
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) socket.emit('signal', { type: 'candidate', candidate: e.candidate.toJSON() })
    }
    pc.ontrack = (e) => {
      setRemoteStream(e.streams[0] ?? new MediaStream([e.track]))
    }
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState
      if (state === 'connected') setAudioLink('connected')
      else if (state === 'failed') setAudioLink('failed')
      else if (state === 'connecting' || state === 'new') setAudioLink('connecting')
    }
    pcRef.current = pc
    return pc
  }, [])

  const flushCandidates = useCallback(async (pc: RTCPeerConnection) => {
    const queued = pendingCandidatesRef.current
    pendingCandidatesRef.current = []
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(candidate)
      } catch {
        /* ignore stale candidates */
      }
    }
  }, [])

  const handlePeerPresent = useCallback((p: Peer) => {
    setPeer(p)
    setPhase('connected')
    setConnectedAt((prev) => prev ?? Date.now())
    setAudioLink((prev) => (prev === 'connected' ? prev : 'connecting'))
  }, [])

  const join = useCallback(
    async ({ room: roomCode, name, mode: joinMode }: { room: string; name: string; mode: CallMode }) => {
      setError(null)
      setMessages([])
      setPeer(null)
      setConnectedAt(null)
      setRoom(roomCode)
      setSelfName(name)
      setModeState(joinMode)
      setPhase('joining')

      const stream = await requestMicrophone()
      localStreamRef.current = stream
      const startMicOn = joinMode === 'speaking' && !!stream
      stream?.getAudioTracks().forEach((t) => (t.enabled = startMicOn))
      setMicOnState(startMicOn)
      setTranscribing(joinMode === 'speaking')

      const socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] })
      socketRef.current = socket
      const pc = createPeerConnection(socket)

      socket.on('connect_error', () => {
        setError('Could not reach the NEXUS-VOICE signaling server.')
      })

      socket.on('peer-joined', async (p: Peer) => {
        handlePeerPresent(p)
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        socket.emit('signal', { type: 'offer', sdp: offer })
      })

      socket.on('peer-mode', ({ mode: peerMode }: { mode: CallMode }) => {
        setPeer((prev) => (prev ? { ...prev, mode: peerMode } : prev))
      })

      socket.on('signal', async (data: SignalPayload) => {
        try {
          if (data.type === 'offer') {
            await pc.setRemoteDescription(data.sdp)
            await flushCandidates(pc)
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            socket.emit('signal', { type: 'answer', sdp: answer })
          } else if (data.type === 'answer') {
            await pc.setRemoteDescription(data.sdp)
            await flushCandidates(pc)
          } else if (data.type === 'candidate') {
            if (pc.remoteDescription) await pc.addIceCandidate(data.candidate)
            else pendingCandidatesRef.current.push(data.candidate)
          }
        } catch (err) {
          console.log('[v0] signaling error', err)
        }
      })

      socket.on('message', (data: { id: string; text: string; kind: 'tts' | 'stt'; ts: number; tts?: TtsVoiceSettings }) => {
        const author = peerRef.current?.name ?? 'Caller'
        if (data.kind === 'stt') {
          setRemoteInterim('')
          setMessages((prev) => [
            ...prev,
            { id: data.id, direction: 'incoming', text: data.text, ts: data.ts, source: 'stt', status: 'transcribed', author },
          ])
          return
        }
        setMessages((prev) => [
          ...prev,
          {
            id: data.id,
            direction: 'incoming',
            text: data.text,
            ts: data.ts,
            source: 'tts',
            status: 'sent',
            author,
            voiceLabel: data.tts?.profileName,
          },
        ])
        if (!speakerOnRef.current) {
          socket.emit('tts-status', { id: data.id, state: 'failed' })
          return
        }
        enqueueSpeech(data.text, data.tts, () => {
          updateMessage(data.id, { status: 'speaking' })
          socket.emit('tts-status', { id: data.id, state: 'speaking' })
        })
          .then(() => {
            updateMessage(data.id, { status: 'spoken' })
            socket.emit('tts-status', { id: data.id, state: 'spoken' })
          })
          .catch(() => {
            updateMessage(data.id, { status: 'failed' })
            socket.emit('tts-status', { id: data.id, state: 'failed' })
          })
      })

      socket.on('interim', ({ text }: { text: string }) => setRemoteInterim(text))

      socket.on('tts-status', ({ id, state }: { id: string; state: 'speaking' | 'spoken' | 'failed' }) => {
        updateMessage(id, { status: state })
      })

      socket.on('peer-left', () => {
        persistCurrentCall()
        setPeer(null)
        setPhase('ended')
        setError('The other participant ended the call.')
        teardown()
      })

      socket.emit(
        'join',
        { room: roomCode, name, mode: joinMode },
        (res: { ok: boolean; error?: string; peer: Peer | null }) => {
          if (!res.ok) {
            setError(res.error ?? 'Unable to join the call.')
            setPhase('idle')
            teardown()
            return
          }
          if (res.peer) handlePeerPresent(res.peer)
          else setPhase('waiting')
        },
      )
    },
    [createPeerConnection, enqueueSpeech, flushCandidates, handlePeerPresent, persistCurrentCall, requestMicrophone, teardown, updateMessage],
  )

  const hangUp = useCallback(() => {
    persistCurrentCall()
    teardown()
    setPeer(null)
    setPhase('ended')
  }, [persistCurrentCall, teardown])

  const reset = useCallback(() => {
    setPhase('idle')
    setMessages([])
    setConnectedAt(null)
    setError(null)
  }, [])

  const sendText = useCallback(
    (text: string) => {
      const socket = socketRef.current
      const clean = text.trim()
      if (!socket || !clean || !peerRef.current) return
      const id = createId()
      const tts = profileToTtsSettings(voiceProfileRef.current, langRef.current)
      setMessages((prev) => [
        ...prev,
        {
          id,
          direction: 'outgoing',
          text: clean,
          ts: Date.now(),
          source: 'tts',
          status: 'sent',
          author: selfNameRef.current,
          voiceLabel: tts.profileName,
        },
      ])
      socket.emit('message', { id, text: clean, kind: 'tts', tts })
      if (monitorLocal) void enqueueSpeech(clean, tts).catch(() => {})
    },
    [enqueueSpeech, monitorLocal],
  )

  const handleFinalTranscript = useCallback((text: string) => {
    const socket = socketRef.current
    if (!socket || !peerRef.current) return
    const id = createId()
    setMessages((prev) => [
      ...prev,
      { id, direction: 'outgoing', text, ts: Date.now(), source: 'stt', status: 'transcribed', author: selfNameRef.current },
    ])
    socket.emit('message', { id, text, kind: 'stt' })
    socket.emit('interim', { text: '' })
  }, [])

  const handleInterim = useCallback((text: string) => {
    socketRef.current?.emit('interim', { text })
  }, [])

  const recognition = useSpeechRecognition({
    enabled: transcribing && phase === 'connected',
    paused: localSpeaking,
    lang: getSpeechLocale(lang),
    onFinal: handleFinalTranscript,
    onInterim: handleInterim,
  })

  const setMicOn = useCallback((on: boolean) => {
    const tracks = localStreamRef.current?.getAudioTracks() ?? []
    if (!tracks.length && on) return
    tracks.forEach((t) => (t.enabled = on))
    setMicOnState(on)
  }, [])

  const setMode = useCallback(
    (next: CallMode) => {
      setModeState(next)
      socketRef.current?.emit('mode', { mode: next })
      setMicOn(next === 'speaking')
      setTranscribing(next === 'speaking')
    },
    [setMicOn],
  )

  return {
    phase,
    room,
    selfName,
    mode,
    lang,
    voiceProfile,
    voiceProfiles,
    quickPhrases,
    history,
    peer,
    messages,
    remoteInterim,
    micPermission,
    micOn,
    speakerOn,
    transcribing,
    monitorLocal,
    localSpeaking,
    audioLink,
    remoteStream,
    connectedAt,
    error,
    hasLocalMic: () => !!localStreamRef.current,
    recognition,
    join,
    hangUp,
    reset,
    sendText,
    setMicOn,
    setSpeakerOn,
    setTranscribing,
    setMonitorLocal,
    setMode,
    setLang,
    selectVoiceProfile,
    refreshVoiceProfiles,
    clearHistory,
    requestMicrophone,
  }
}

export type NexusCall = ReturnType<typeof useNexusCall>
