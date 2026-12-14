import type { SpeechLanguage } from './types'

export type Scenario = {
  id: 'office' | 'library' | 'classroom' | 'sore-throat'
  title: string
  place: string
  user: { name: string; role: string }
  caller: { name: string; number: string }
  context: string
  defaultLang: SpeechLanguage
  suggestions: string[]
  callerOpening: string
  callerReplies: string[]
  image?: string
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'office',
    title: 'Office meeting',
    place: 'Quarterly review, Conference Room B',
    user: { name: 'Arjun Mehta', role: 'Product manager' },
    caller: { name: 'Neha (Operations)', number: '+91 98•• ••• 214' },
    context: 'Arjun is presenting in a client meeting when an urgent call comes in. He cannot speak aloud without interrupting.',
    defaultLang: 'en',
    suggestions: [
      'I am currently in a meeting. Please tell me what happened.',
      'Okay. Please send the shipment details by email.',
      'Escalate it to Rahul and I will join at 4 PM.',
    ],
    callerOpening: 'Hi Arjun, sorry to disturb you. Can you hear me?',
    callerReplies: [
      'The supplier delayed the shipment by two days, and the client is asking for an update before five.',
      'Sure, I will send everything by email in ten minutes. Should I inform the client now?',
      'Got it. I will loop in Rahul right away. Good luck with the meeting.',
    ],
    image: '/images/scenario-office.png',
  },
  {
    id: 'library',
    title: 'University library',
    place: 'Silent study floor, Central Library',
    user: { name: 'Sara Iqbal', role: 'Final-year student' },
    caller: { name: 'Mom', number: '+91 90•• ••• 587' },
    context: 'Sara is preparing for exams on a silent floor. Her mother calls, and talking would disturb everyone around her.',
    defaultLang: 'mixed',
    suggestions: [
      'Hi Mom, main library mein hoon and cannot talk. Kya hua?',
      'Yes, I have eaten. Main 8 baje tak ghar aa jaungi.',
      'Please pick me up from the main gate. Love you.',
    ],
    callerOpening: 'Hello beta, are you there? I can only hear silence.',
    callerReplies: [
      'Oh okay, no problem. Main bas pooch rahi thi if you had lunch and kab tak ghar aaogi.',
      'Good. Do you want me to pick you up, ya bus se aaogi?',
      'Alright, I will be at the main gate at eight. Study well.',
    ],
    image: '/images/scenario-library.png',
  },
  {
    id: 'classroom',
    title: 'Classroom communication',
    place: 'Lecture Hall 3, Engineering Block',
    user: { name: 'Rohan Verma', role: 'B.Tech student' },
    caller: { name: 'Prof. Nair', number: 'Classroom Link · Room 304' },
    context:
      'Rohan has a speech difficulty in front of large groups. He types questions for NEXUS-VOICE to speak clearly and reads his teacher’s explanation as live text.',
    defaultLang: 'en',
    suggestions: [
      'Excuse me Sir, could you repeat the second step of the algorithm?',
      'Yes, that makes sense now. Thank you!',
      'Can I submit the lab output after this lecture?',
    ],
    callerOpening: 'Good morning everyone. Does anyone have a question on the state diagram?',
    callerReplies: [
      'Great question, Rohan. The second step checks if the local buffer is ready before synthesizing audio.',
      'You are welcome. Let me know if you need the Hindi summary slides as well.',
      'Yes, please upload your lab output before five this evening.',
    ],
  },
  {
    id: 'sore-throat',
    title: 'Sore throat (App call)',
    place: 'At home · Recovering from laryngitis',
    user: { name: 'Ananya Rao', role: 'Software engineer' },
    caller: { name: 'Kabir (Team lead)', number: '+91 97•• ••• 402' },
    context:
      'Ananya wakes up with a severe sore throat when Kabir calls on the app. She types a reply for NEXUS-VOICE to speak and reads Kabir’s words on screen.',
    defaultLang: 'mixed',
    suggestions: [
      'Hi Kabir, mera gala kharab hai so I am typing via NEXUS-VOICE.',
      'Build pass ho gaya hai, I will push the fix in 15 minutes.',
      'Thank you! Main afternoon tak rest kar rahi hoon.',
    ],
    callerOpening: 'Hey Ananya, morning! Are we good for the release check?',
    callerReplies: [
      'Oh take care! Your typed voice is super clear. Did the Android build pass?',
      'Awesome, no rush on the call then. Just ping once it is pushed.',
      'Get plenty of rest. Talk when your voice is back!',
    ],
  },
]
