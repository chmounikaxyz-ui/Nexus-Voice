import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeftRight,
  ArrowRight,
  AudioLines,
  BookOpen,
  Briefcase,
  Cpu,
  GraduationCap,
  Languages,
  Mic,
  Network,
  PhoneCall,
  RadioTower,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  UserCheck,
  Volume2,
  WifiOff,
} from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { SCENARIOS } from '@/lib/scenarios'
import { cn } from '@/lib/utils'

const AUDIENCE = [
  {
    icon: Stethoscope,
    title: 'Speech impairments & temporary voice loss',
    body: 'Individuals with permanent speech impairments or temporary difficulties like a sore throat or vocal strain.',
  },
  {
    icon: GraduationCap,
    title: 'Students in classrooms',
    body: 'Learners who face difficulties speaking verbally in lectures and want to communicate with teachers and classmates.',
  },
  {
    icon: Briefcase,
    title: 'Employees in meetings',
    body: 'Professionals needing alternative speech communication during discussions, team calls, and presentations.',
  },
  {
    icon: BookOpen,
    title: 'Libraries & quiet places',
    body: 'Anyone who needs to answer calls or communicate silently without disturbing people around them.',
  },
  {
    icon: PhoneCall,
    title: 'Voice call assistance',
    body: 'People who need typed-reply voice generation and live readable caller captions during voice calls.',
  },
  {
    icon: WifiOff,
    title: 'Limited or no internet',
    body: 'Users in low-connectivity areas who cannot rely on heavy cloud-only voice and transcription tools.',
  },
]

const SOLUTIONS = [
  {
    icon: Volume2,
    title: 'Text-to-Personalized Voice',
    body: 'Converts typed text into natural-sounding speech using a personalized, preset, or consented donor voice profile.',
  },
  {
    icon: AudioLines,
    title: 'Speech-to-Text',
    body: 'Recognizes spoken language in real time and displays interim and final transcripts as readable text.',
  },
  {
    icon: Cpu,
    title: 'Offline AI Processing',
    body: 'Designed to run speech recognition and voice synthesis directly on-device without depending on cloud services.',
  },
  {
    icon: GraduationCap,
    title: 'Classroom Communication',
    body: 'Enables students to ask questions and participate with teachers and classmates via text-to-voice and live captions.',
  },
  {
    icon: Briefcase,
    title: 'Office & Meeting Communication',
    body: 'Helps individuals contribute smoothly in discussions, client reviews, and presentations.',
  },
  {
    icon: RadioTower,
    title: 'Cellular Call Integration',
    body: 'Targets ordinary SIM-based calls with personalized voice injection and incoming speech transcription.',
  },
  {
    icon: ArrowLeftRight,
    title: 'Bidirectional Communication',
    body: 'Combines text input, personalized speech output, speech recognition, and readable transcripts in one app.',
  },
  {
    icon: Network,
    title: 'Live Two-User WebRTC Link',
    body: 'Working today in this prototype over Express, Socket.IO signaling, and peer-to-peer WebRTC audio.',
  },
]

export function ProblemAndAudience() {
  return (
    <section aria-labelledby="problem-title" className="border-b border-border bg-surface/40">
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">The problem</p>
          <h2 id="problem-title" className="mt-2 text-balance font-heading text-3xl font-semibold tracking-tight">
            Daily communication depends on speaking, leaving millions out.
          </h2>
          <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">
            Existing assistive tools often have limited language support, robotic voices, and narrow device compatibility. NEXUS-VOICE is
            built for everyone who needs a reliable voice when speaking aloud isn&apos;t possible.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCE.map(({ icon: Icon, title, body }) => (
            <article key={title} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6">
              <Icon className="size-5 text-accent" aria-hidden="true" />
              <h3 className="font-semibold">{title}</h3>
              <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Pipeline() {
  return (
    <section aria-labelledby="pipeline-title" className="mx-auto max-w-6xl px-4 py-16 md:py-20">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">The solution</p>
      <h2 id="pipeline-title" className="mt-2 max-w-2xl text-balance font-heading text-3xl font-semibold tracking-tight">
        Two directions of conversation, one unified application.
      </h2>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SOLUTIONS.map(({ icon: Icon, title, body }) => (
          <article key={title} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6">
            <Icon className="size-5 text-primary" aria-hidden="true" />
            <h3 className="font-semibold">{title}</h3>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export function PersonalizationAndInnovation() {
  return (
    <section aria-labelledby="personalization-title" className="border-t border-border bg-surface/40">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 md:grid-cols-2 md:py-20">
        <article className="flex flex-col justify-between gap-6 rounded-3xl border border-border bg-card p-6 md:p-8">
          <div className="flex flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Mic className="size-3.5" aria-hidden="true" /> Voice personalization
            </span>
            <h2 id="personalization-title" className="font-heading text-2xl font-semibold tracking-tight">
              Your own voice, a preset, or a consented donor voice.
            </h2>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
              Users who can speak record short calibration samples to create a voice profile modeled like their own. Others can choose a
              natural preset or a verified consented donor voice in the Voice Studio.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/voices" className={cn(buttonVariants({ size: 'lg' }), 'h-11 gap-2 rounded-xl px-5')}>
              <Sparkles className="size-4" aria-hidden="true" />
              Open Voice Studio
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <UserCheck className="size-3.5 text-accent" aria-hidden="true" />
              Consent-first donor profiles
            </span>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-6 rounded-3xl border border-border bg-card p-6 md:p-8">
          <div className="flex flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
              <Languages className="size-3.5" aria-hidden="true" /> Core innovation
            </span>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              English, Hindi &amp; mixed speech on affordable Android phones.
            </h2>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
              Instead of splitting TTS, live speech recognition, and multilingual code-switching across separate cloud-only apps,
              NEXUS-VOICE unites English, Hindi, and Hinglish mixed speech in one lightweight experience.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="size-4 text-primary" aria-hidden="true" />
              Designed for budget Android hardware
            </span>
            <span className="inline-flex items-center gap-1.5">
              <WifiOff className="size-4 text-accent" aria-hidden="true" />
              Offline-first architecture target
            </span>
          </div>
        </article>
      </div>
    </section>
  )
}

export function ScenarioShowcase() {
  return (
    <section aria-labelledby="scenarios-title" className="border-y border-border bg-surface/50">
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="scenarios-title" className="max-w-xl text-balance font-heading text-3xl font-semibold tracking-tight">
            Built for the moments you can&apos;t talk.
          </h2>
          <Link href="/demo" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
            Open demonstration mode <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {SCENARIOS.map((s, i) => {
            const Icon = s.id === 'classroom' ? GraduationCap : Stethoscope
            return (
              <article key={s.id} className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card">
                <div className="relative aspect-[16/9]">
                  {s.image ? (
                    <Image
                      src={s.image}
                      alt={`${s.user.name} in ${s.place}`}
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid-glow flex h-full w-full flex-col items-center justify-center gap-2 bg-surface/80 p-6 text-center">
                      <span className="flex size-12 items-center justify-center rounded-2xl border border-primary/40 bg-primary/15 text-primary">
                        <Icon className="size-6" aria-hidden="true" />
                      </span>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{s.place}</p>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                    Scenario {String.fromCharCode(65 + i)}
                  </p>
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{s.context}</p>
                  <Link
                    href={`/demo?scenario=${s.id}`}
                    className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-medium text-primary hover:underline"
                  >
                    Try this scenario <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

const ROADMAP = [
  {
    icon: PhoneCall,
    title: 'Today: WebRTC & Voice Studio',
    body: 'Two browsers join the same call number with WebRTC audio, Socket.IO messaging, Voice Studio profiles, and English/Hindi/mixed speech.',
  },
  {
    icon: Cpu,
    title: 'Next: Offline Android AI & Bridge',
    body: 'On-device quantized neural TTS + multilingual STT on affordable Android phones, paired with a SIP/PSTN gateway for real calls.',
  },
  {
    icon: ShieldCheck,
    title: 'Later: Native SIM Dialer',
    body: 'Android InCallService / iOS CallKit integration so NEXUS-VOICE handles ordinary SIM-based calls without the other person installing an app.',
  },
]

export function Roadmap() {
  return (
    <section aria-labelledby="roadmap-title" className="mx-auto max-w-6xl px-4 py-16 md:py-20">
      <h2 id="roadmap-title" className="max-w-2xl text-balance font-heading text-3xl font-semibold tracking-tight">
        Honest about what this prototype is.
      </h2>
      <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
        This web prototype runs over the internet via WebRTC and browser Speech APIs rather than offline Android models or SIM calls. Here is
        the path to full native telephony.
      </p>
      <ol className="mt-10 grid gap-4 md:grid-cols-3">
        {ROADMAP.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6">
            <Icon className="size-5 text-accent" aria-hidden="true" />
            <h3 className="font-semibold">{title}</h3>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p>NEXUS-VOICE · Neural Exchange System for Unified Voice and Speech Communication</p>
        <p>Next.js · Tailwind CSS · Web Speech API · WebRTC · Socket.IO · Express</p>
      </div>
    </footer>
  )
}
