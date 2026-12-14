# NEXUS-VOICE

**Neural Exchange System for Unified Voice and Speech Communication**

NEXUS-VOICE is an assistive, bidirectional communication application that lets people participate naturally in conversations and calls even when they cannot—or prefer not to—speak out loud. Type a reply to have it spoken aloud in a personalized voice, and read the other person's spoken words on your screen in real time.

---

## The Problem

Daily communication assumes everyone can speak aloud, often leaving people with permanent or temporary speech difficulties out. Existing assistive tools frequently suffer from robotic voices, limited regional language support, cloud-only dependencies, and narrow device compatibility.

### Who Has This Problem?
- **Individuals with speech impairments or temporary voice difficulties** (such as laryngitis, vocal strain, or a sore throat)
- **Students** who face difficulties communicating verbally in classrooms with teachers and classmates
- **Employees** needing alternative speech communication during meetings, calls, and professional discussions
- **People in libraries and quiet spaces** who prefer silent communication without disturbing others
- **Callers needing assistance during voice calls**
- **Users with limited or no internet** who need reliable communication tools on affordable devices

---

## The Solution

NEXUS-VOICE combines text input, personalized speech synthesis, speech recognition, and readable transcripts in one unified application:

- **Text-to-Personalized Voice**: Converts typed text into natural-sounding speech using a personalized, preset, or consented donor voice profile.
- **Speech-to-Text**: Recognizes spoken language in real time and converts it into readable, timestamped text.
- **Bidirectional Communication**: Seamless two-way exchange combining typed replies, synthesized speech output, live speech recognition, and readable transcripts in one screen.
- **Classroom Communication**: Helps students ask questions and follow lectures via text-to-voice and live captions.
- **Office & Meeting Communication**: Enables smooth participation in professional discussions and client calls.
- **Offline-Ready Architecture**: Designed to minimize cloud dependency—this web app caches its shell, demo mode, voice studio, and phrasebook as an installable PWA, targeting full on-device neural AI on affordable Android phones.
- **Cellular Call Integration (Roadmap)**: Designed to bridge ordinary SIM-based phone calls with personalized voice injection and live incoming transcription.

---

## Example: App-to-App Call

> A user recovering from a sore throat receives an incoming call. Instead of straining their voice, they answer in **Silent mode**, type a reply for NEXUS-VOICE to speak aloud to the caller, and read the caller's spoken words live on screen.

---

## Voice Personalization & Innovation

- **Personal Voice Calibration**: Users who can speak record short calibration samples (in English, Hindi, and mixed speech). In this web app, Web Audio API pitch analysis estimates your fundamental vocal frequency (`Hz`) and tunes your profile locally.
- **Preset & Consented Donor Voices**: Users who cannot record their own voice can select a curated preset or a consented donor voice (`Aarav · Donor Voice`, `Meera · Donor Voice`).
- **Multilingual Innovation**: Combines personalized voice output and speech recognition for **English**, **Hindi (`हिन्दी`)**, and **Mixed Speech (English + Hindi / Hinglish)** in one app designed for affordable Android phones.

---

## What Works in This Web Prototype

| Route | Feature | Description |
| :--- | :--- | :--- |
| `/` | **Overview** | Problem, target users, solution pillars, voice personalization, 4 scenarios, and honest roadmap |
| `/voices` | **Voice Studio** | Record voice samples with automatic vocal pitch (`Hz`) calibration, select preset/donor voices, and manage your offline Quick-Reply Phrasebook |
| `/demo` | **Demonstration Mode** | Single-device simulation with 4 scenarios (**Office Meeting**, **University Library**, **Classroom Communication**, **Sore Throat App Call**), plus optional live mic input |
| `/call` | **Live Two-Person Call** | Real-time browser-to-browser calls over **WebRTC** + **Socket.IO**, synced voice settings, `EN` / `HI` / `EN+HI` switching, 1-click invite links, call history, and `.txt` transcript export |

> **Honest Prototype Scope:** This repository is a Next.js + Express + WebRTC web prototype. Live audio and speech use WebRTC and the browser's Web Speech APIs (`speechSynthesis` and `SpeechRecognition`) over the internet. On-device offline neural TTS/STT models for budget Android hardware and native SIM/cellular dialing (`InCallService` / SIP-PSTN gateway) are target roadmap phases.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Real-Time Signaling & Media**: Node.js, Express 5, Socket.IO, WebRTC (`RTCPeerConnection`)
- **Speech & Audio**: Web Speech API (`speechSynthesis`, `SpeechRecognition`), `MediaRecorder`, Web Audio API pitch estimation
- **Offline & Persistence**: Installable PWA (`app/manifest.ts`, `public/sw.js`) + `localStorage` for voice profiles, quick phrases, and call transcripts

---

## Run Locally

**Requirements:** Node.js 20+ and `pnpm`

```bash
pnpm install
pnpm dev            # Starts Express + Socket.IO + Next.js at http://localhost:3000
```

Production build:

```bash
pnpm build
pnpm start
```

### Try a Live Two-Person Call

1. *(Optional)* Visit `http://localhost:3000/voices` to record calibration samples or pick a preset/donor voice and customize quick phrases.
2. Open `http://localhost:3000/call`.
3. Choose **Silent mode**, select your voice profile and language (`English`, `Hindi`, or `Mixed`), enter a 4–12 digit call number (or click the dice button), and click **Start call**.
4. Click **Open 2nd caller tab** (or open `http://localhost:3000/call` on another device on the same network) and join the same call number as **Speaking caller**.
5. Type a message in the Silent window to hear it spoken in the Speaking window; speak into the mic in the Speaking window to see live transcription appear in the Silent window.

*Note: Browser `SpeechRecognition` works best in Chrome or Edge. Microphone access requires `localhost` or HTTPS.*

---

## Project Structure

```text
├── server.mjs                          # Express + Socket.IO signaling & TTS-metadata relay
├── app/
│   ├── page.tsx                        # Landing page
│   ├── voices/page.tsx                 # Voice Personalization Studio route
│   ├── demo/page.tsx                   # 4-scenario Demonstration Mode route
│   ├── call/page.tsx                   # Live two-person WebRTC call route
│   ├── layout.tsx                      # Root layout + PWA service worker registration
│   └── manifest.ts                     # Installable PWA manifest
├── hooks/
│   ├── use-nexus-call.ts               # WebRTC, Socket.IO, TTS queue, STT, call history
│   └── use-speech-recognition.ts       # Continuous multilingual SpeechRecognition hook
├── lib/
│   ├── speech.ts                       # Multilingual TTS/STT helpers (en-IN, hi-IN, mixed)
│   ├── voice-profiles.ts               # Presets, consented donor voices, personal storage
│   ├── audio-analysis.ts               # Web Audio autocorrelation pitch (Hz) calibration
│   ├── phrasebook.ts                   # Offline custom quick-reply phrases
│   ├── call-history.ts                 # Call transcript persistence & .txt export
│   ├── scenarios.ts                    # Office, library, classroom & sore-throat scenarios
│   └── types.ts                        # Shared TypeScript types
├── components/
│   ├── voice/voice-studio.tsx          # Voice sample recorder, donor selector, phrasebook
│   ├── call/                           # Call setup, active call screen, conversation, composer
│   ├── demo/demo-app.tsx               # Interactive single-device scenario simulator
│   └── landing/                        # Hero, problem/audience, solutions, roadmap
└── public/sw.js                        # Service worker for offline app-shell caching
```
