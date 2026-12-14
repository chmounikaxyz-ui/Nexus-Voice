import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'NEXUS-VOICE — Assistive Voice & Speech Exchange',
    short_name: 'NEXUS-VOICE',
    description:
      'Bidirectional text-to-personalized voice and live speech-to-text communication for English, Hindi, and mixed speech.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b1230',
    theme_color: '#0b1230',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  }
}
