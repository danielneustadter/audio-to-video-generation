export interface AudioMetadata {
  duration: number
  sampleRate: number
  channels: number
  bitRate?: number
  format: string
}

export interface AudioSegment {
  startTime: number
  endTime: number
  duration: number
  index: number
}

export class AudioProcessor {
  private audioContext: AudioContext | null = null
  private audioBuffer: AudioBuffer | null = null

  constructor() {
    // Initialize AudioContext in browser environment
    if (typeof window !== "undefined") {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
  }

  async processAudioFile(file: File): Promise<AudioMetadata> {
    try {
      // Use AudioContext for more accurate duration detection
      if (this.audioContext) {
        const arrayBuffer = await file.arrayBuffer()
        const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer.slice(0))

        const metadata: AudioMetadata = {
          duration: audioBuffer.duration, // More accurate than HTML Audio element
          sampleRate: audioBuffer.sampleRate,
          channels: audioBuffer.numberOfChannels,
          format: file.type,
        }

        return metadata
      }
    } catch (error) {
      console.warn("AudioContext failed, falling back to HTML Audio:", error)
    }

    // Fallback to HTML Audio element with better error handling
    return new Promise((resolve, reject) => {
      const audio = new Audio()
      const url = URL.createObjectURL(file)

      const cleanup = () => {
        URL.revokeObjectURL(url)
        audio.removeEventListener("loadedmetadata", onLoadedMetadata)
        audio.removeEventListener("error", onError)
        audio.removeEventListener("canplaythrough", onCanPlayThrough)
      }

      let metadataResolved = false

      const onLoadedMetadata = () => {
        if (metadataResolved) return

        // Wait a bit more for duration to stabilize
        setTimeout(() => {
          if (audio.duration && audio.duration !== Number.POSITIVE_INFINITY && !isNaN(audio.duration)) {
            metadataResolved = true
            const metadata: AudioMetadata = {
              duration: audio.duration,
              sampleRate: 44100, // Default
              channels: 2, // Default stereo
              format: file.type,
            }
            cleanup()
            resolve(metadata)
          }
        }, 100)
      }

      const onCanPlayThrough = () => {
        if (metadataResolved) return

        if (audio.duration && audio.duration !== Number.POSITIVE_INFINITY && !isNaN(audio.duration)) {
          metadataResolved = true
          const metadata: AudioMetadata = {
            duration: audio.duration,
            sampleRate: 44100,
            channels: 2,
            format: file.type,
          }
          cleanup()
          resolve(metadata)
        }
      }

      const onError = () => {
        cleanup()
        reject(new Error("Failed to load audio metadata"))
      }

      audio.addEventListener("loadedmetadata", onLoadedMetadata)
      audio.addEventListener("canplaythrough", onCanPlayThrough)
      audio.addEventListener("error", onError)

      // Set a timeout as fallback
      setTimeout(() => {
        if (!metadataResolved) {
          cleanup()
          reject(new Error("Audio metadata loading timeout"))
        }
      }, 10000)

      audio.src = url
      audio.load() // Explicitly load the audio
    })
  }

  async loadAudioBuffer(file: File): Promise<AudioBuffer> {
    if (!this.audioContext) {
      throw new Error("AudioContext not available")
    }

    const arrayBuffer = await file.arrayBuffer()
    this.audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)
    return this.audioBuffer
  }

  calculateSegments(duration: number, intervalSeconds: number): AudioSegment[] {
    const segments: AudioSegment[] = []
    const totalSegments = Math.ceil(duration / intervalSeconds)

    for (let i = 0; i < totalSegments; i++) {
      const startTime = i * intervalSeconds
      const endTime = Math.min((i + 1) * intervalSeconds, duration)

      segments.push({
        startTime,
        endTime,
        duration: endTime - startTime,
        index: i,
      })
    }

    return segments
  }

  async analyzeAudioSegment(
    startTime: number,
    duration: number,
  ): Promise<{
    averageAmplitude: number
    frequencyData: number[]
    energy: number
  }> {
    if (!this.audioBuffer || !this.audioContext) {
      throw new Error("Audio buffer not loaded")
    }

    const sampleRate = this.audioBuffer.sampleRate
    const startSample = Math.floor(startTime * sampleRate)
    const sampleCount = Math.floor(duration * sampleRate)
    const endSample = Math.min(startSample + sampleCount, this.audioBuffer.length)

    // Get audio data for the segment
    const channelData = this.audioBuffer.getChannelData(0) // Use first channel
    const segmentData = channelData.slice(startSample, endSample)

    // Calculate average amplitude
    let totalAmplitude = 0
    let energy = 0

    for (let i = 0; i < segmentData.length; i++) {
      const sample = Math.abs(segmentData[i])
      totalAmplitude += sample
      energy += sample * sample
    }

    const averageAmplitude = totalAmplitude / segmentData.length
    energy = energy / segmentData.length

    // Simple frequency analysis (would be more complex with FFT in real implementation)
    const frequencyData = this.simpleFrequencyAnalysis(segmentData)

    return {
      averageAmplitude,
      frequencyData,
      energy,
    }
  }

  private simpleFrequencyAnalysis(data: Float32Array): number[] {
    // Simplified frequency analysis - in a real implementation, you'd use FFT
    // This creates mock frequency bands for demonstration
    const bands = 8
    const bandSize = Math.floor(data.length / bands)
    const frequencies: number[] = []

    for (let i = 0; i < bands; i++) {
      let bandEnergy = 0
      const start = i * bandSize
      const end = Math.min(start + bandSize, data.length)

      for (let j = start; j < end; j++) {
        bandEnergy += Math.abs(data[j])
      }

      frequencies.push(bandEnergy / (end - start))
    }

    return frequencies
  }

  formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
  }

  cleanup() {
    if (this.audioContext && this.audioContext.state !== "closed") {
      this.audioContext.close()
    }
  }
}

export const audioProcessor = new AudioProcessor()
