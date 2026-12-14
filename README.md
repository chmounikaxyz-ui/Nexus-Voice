# NEXUS-VOICE

Neural Exchange System for Unified Voice and Speech Communication — an assistive two-way call prototype.

- **Text-to-Personalized Voice**: typed messages are spoken aloud on the other caller's device using your selected preset, consented donor voice, or locally calibrated personal voice profile (Web Speech API).
- **Speech-to-Text**: the speaking caller's words are transcribed live and shown as timestamped text (`SpeechRecognition` API), with selectable **English**, **Hindi**, and **Mixed (English + Hindi)** language modes.
- **Voice Studio** (`/voices`): record short calibration voice samples in English, Hindi, and mixed speech (with automatic Web Audio vocal pitch calibration), pick a preset or consented donor voice, and customize your offline Quick-Reply Phrasebook.
- **Real call link** (`/call`): Node.js + Express + Socket.IO signaling, WebRTC peer-to-peer audio, voice tuning synced between participants, one-click second-caller invite links, local call transcript history, and `.txt` transcript export.
- **Installable Offline-Ready PWA**: Web App Manifest (`app/manifest.ts`) and service worker (`public/sw.js`) cache the app shell so Demo Mode, Voice Studio, and your Quick-Reply Phrasebook work offline.
- **Demonstration mode** (`/demo`): single-device, clearly labelled simulation with four scenarios:
  - Scenario A: Office meeting
  - Scenario B: University library
  - Scenario C: Classroom communication
  - Scenario D: Sore throat (App-to-App call)

> **Prototype scope:** This web app runs calls over the internet (WebRTC) and uses the browser's Web Speech APIs. On-device offline neural TTS/STT for affordable Android phones and SIM-based cellular call integration (`InCallService` / SIP bridge) are target roadmap phases rather than implemented in this browser build.

## Run locally

Requirements: Node.js 20+ and pnpm.

```bash
pnpm install
pnpm dev            # starts Express + Socket.IO + Next.js on http://localhost:3000
```

Production:

```bash
pnpm build
pnpm start
```

## Try a two-person call

1. (Optional) Open `http://localhost:3000/voices` to record short voice samples or select a preset/donor voice.
2. Open `http://localhost:3000/call` in **two windows** (or two devices on the same network using your machine's LAN IP).
3. Window A: choose **Silent mode**. Window B: choose **Speaking caller**. Select your preferred language (`English`, `Hindi`, or `Mixed`) and enter the same call number in both.
4. Allow microphone access when prompted.
5. In A, type a message and press Send — B hears it spoken with A's voice settings.
6. In B, speak — A sees a live transcription and the final text.

Speech recognition works best in Chrome or Edge. Microphone access requires `localhost` or HTTPS.

## Structure

- `server.mjs` — Express + Socket.IO signaling server (rooms of two, message + TTS settings relay, WebRTC offer/answer/ICE).
- `hooks/use-nexus-call.ts` — call state machine, WebRTC, TTS queue, STT wiring, language and voice profile state.
- `hooks/use-speech-recognition.ts` — resilient continuous `SpeechRecognition` hook.
- `lib/voice-profiles.ts` — preset voices, consented donor voices, and local personal voice profile storage.
- `lib/speech.ts` — multilingual Web Speech TTS/STT helpers (`en-IN`, `hi-IN`, mixed speech).
- `lib/scenarios.ts` — scripted demo scenarios (office, library, classroom, sore throat).
- `components/voice/voice-studio.tsx` — Voice Studio UI for sample recording and donor/preset selection.
- `components/call/*` — dashboard, active-call screen, conversation, composer.
- `components/demo/demo-app.tsx` — demonstration mode.
