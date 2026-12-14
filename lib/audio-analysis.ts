/**
 * Estimates fundamental vocal frequency (Hz) from a recorded audio data URL
 * using time-domain autocorrelation and maps it to a Web Speech pitch multiplier.
 */
export type PitchAnalysis = {
  hz: number
  suggestedPitch: number
  registerLabel: string
}

function estimatePitchHz(samples: Float32Array, sampleRate: number): number | null {
  const size = Math.min(samples.length, sampleRate * 2)
  if (size < 1024) return null

  // Find a voiced window with sufficient RMS energy
  const windowSize = 2048
  let bestOffset = 0
  let bestRms = 0
  for (let offset = 0; offset + windowSize <= size; offset += 512) {
    let sum = 0
    for (let i = 0; i < windowSize; i++) {
      const s = samples[offset + i]
      sum += s * s
    }
    const rms = Math.sqrt(sum / windowSize)
    if (rms > bestRms) {
      bestRms = rms
      bestOffset = offset
    }
  }

  if (bestRms < 0.01) return null

  const minLag = Math.floor(sampleRate / 320) // ~320 Hz
  const maxLag = Math.floor(sampleRate / 70) // ~70 Hz
  let bestLag = -1
  let bestCorrelation = 0

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0
    let normA = 0
    let normB = 0
    for (let i = 0; i < windowSize - lag; i++) {
      const a = samples[bestOffset + i]
      const b = samples[bestOffset + i + lag]
      corr += a * b
      normA += a * a
      normB += b * b
    }
    const denom = Math.sqrt(normA * normB)
    const normalized = denom > 0 ? corr / denom : 0
    if (normalized > bestCorrelation) {
      bestCorrelation = normalized
      bestLag = lag
    }
  }

  if (bestLag <= 0 || bestCorrelation < 0.35) return null
  return Math.round(sampleRate / bestLag)
}

export async function analyzeRecordedVoice(dataUrl: string): Promise<PitchAnalysis | null> {
  if (typeof window === 'undefined' || !('AudioContext' in window || 'webkitAudioContext' in window)) {
    return null
  }
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null

  const ctx = new AudioCtx()
  try {
    const res = await fetch(dataUrl)
    const buf = await res.arrayBuffer()
    const audioBuffer = await ctx.decodeAudioData(buf)
    const channel = audioBuffer.getChannelData(0)
    const hz = estimatePitchHz(channel, audioBuffer.sampleRate)
    if (!hz) return null

    // Map typical human F0 (85 Hz - 260 Hz) onto Web Speech pitch range (0.80 - 1.25)
    const normalized = (hz - 145) / 115
    const rawPitch = 1 + normalized * 0.22
    const suggestedPitch = Math.round(Math.min(1.3, Math.max(0.75, rawPitch)) * 20) / 20
    const registerLabel = hz < 130 ? 'Deep / Baritone' : hz < 185 ? 'Mid / Balanced' : 'Higher / Bright'
    return { hz, suggestedPitch, registerLabel }
  } catch {
    return null
  } finally {
    await ctx.close().catch(() => {})
  }
}
