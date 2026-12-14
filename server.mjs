import { createServer } from 'node:http'
import express from 'express'
import next from 'next'
import { Server } from 'socket.io'

const dev = process.env.NODE_ENV !== 'production'
const port = Number(process.env.PORT) || 3000
// Bind to 0.0.0.0 on cloud hosts like Render (where HOSTNAME is set to the container ID)
const hostname = process.env.HOST || '0.0.0.0'

const ROOM_PATTERN = /^[0-9]{4,12}$/
const MAX_TEXT = 1000
const MAX_NAME = 40
const MAX_SIGNAL_BYTES = 64_000

const nextApp = next({ dev, hostname, port })
const handle = nextApp.getRequestHandler()

const sanitizeName = (value) =>
  typeof value === 'string' ? value.trim().slice(0, MAX_NAME) || 'Guest' : 'Guest'

const sanitizeText = (value) =>
  typeof value === 'string' ? value.trim().slice(0, MAX_TEXT) : ''

const clamp = (value, min, max, fallback) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback

const sanitizeTts = (tts) => {
  if (!tts || typeof tts !== 'object') return undefined
  const lang = ['en', 'hi', 'mixed'].includes(tts.lang) ? tts.lang : 'en'
  return {
    lang,
    rate: clamp(tts.rate, 0.5, 2, 1),
    pitch: clamp(tts.pitch, 0.5, 2, 1),
    voiceName: typeof tts.voiceName === 'string' ? tts.voiceName.slice(0, 80) : undefined,
    profileName: typeof tts.profileName === 'string' ? tts.profileName.slice(0, 40) : undefined,
  }
}

try {
  await nextApp.prepare()
} catch (err) {
  console.error('Failed to prepare Next.js app (did pnpm build run?):', err)
  process.exit(1)
}

const app = express()
app.disable('x-powered-by')

app.get('/healthz', (_req, res) => {
  res.json({ ok: true })
})

const httpServer = createServer(app)
const io = new Server(httpServer, {
  path: '/socket.io',
  maxHttpBufferSize: MAX_SIGNAL_BYTES,
  destroyUpgrade: false,
})

const handleUpgrade = nextApp.getUpgradeHandler()
httpServer.on('upgrade', (req, socket, head) => {
  if (req.url?.startsWith('/socket.io')) return
  handleUpgrade(req, socket, head)
})

io.on('connection', (socket) => {
  let currentRoom = null

  const leave = () => {
    if (!currentRoom) return
    socket.to(currentRoom).emit('peer-left')
    socket.leave(currentRoom)
    currentRoom = null
  }

  socket.on('join', async (payload, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {}
    const room = typeof payload?.room === 'string' ? payload.room.replace(/\D/g, '') : ''
    if (!ROOM_PATTERN.test(room)) {
      reply({ ok: false, error: 'Call number must be 4–12 digits.' })
      return
    }

    const members = await io.in(room).fetchSockets()
    if (members.length >= 2) {
      reply({ ok: false, error: 'This call already has two participants.' })
      return
    }

    leave()
    currentRoom = room
    socket.data.name = sanitizeName(payload?.name)
    socket.data.mode = payload?.mode === 'speaking' ? 'speaking' : 'silent'
    socket.join(room)

    const peer = members[0]
    reply({
      ok: true,
      peer: peer ? { name: peer.data.name, mode: peer.data.mode } : null,
    })

    if (peer) {
      socket.to(room).emit('peer-joined', {
        name: socket.data.name,
        mode: socket.data.mode,
      })
    }
  })

  socket.on('signal', (data) => {
    if (!currentRoom || typeof data !== 'object' || data === null) return
    socket.to(currentRoom).emit('signal', data)
  })

  socket.on('message', (data) => {
    if (!currentRoom) return
    const text = sanitizeText(data?.text)
    const id = typeof data?.id === 'string' ? data.id.slice(0, 64) : null
    const kind = data?.kind === 'stt' ? 'stt' : 'tts'
    if (!text || !id) return
    const tts = kind === 'tts' ? sanitizeTts(data?.tts) : undefined
    socket.to(currentRoom).emit('message', { id, text, kind, ts: Date.now(), tts })
  })

  socket.on('interim', (data) => {
    if (!currentRoom) return
    socket.to(currentRoom).emit('interim', { text: sanitizeText(data?.text) })
  })

  socket.on('tts-status', (data) => {
    if (!currentRoom) return
    const id = typeof data?.id === 'string' ? data.id.slice(0, 64) : null
    const state = ['speaking', 'spoken', 'failed'].includes(data?.state) ? data.state : null
    if (!id || !state) return
    socket.to(currentRoom).emit('tts-status', { id, state })
  })

  socket.on('mode', (data) => {
    if (!currentRoom) return
    socket.data.mode = data?.mode === 'speaking' ? 'speaking' : 'silent'
    socket.to(currentRoom).emit('peer-mode', { mode: socket.data.mode })
  })

  socket.on('leave', leave)
  socket.on('disconnect', leave)
})

app.all('/{*splat}', (req, res) => handle(req, res))

httpServer.listen(port, hostname, () => {
  console.log(`> NEXUS-VOICE ready on http://localhost:${port} (${dev ? 'dev' : 'prod'})`)
})
