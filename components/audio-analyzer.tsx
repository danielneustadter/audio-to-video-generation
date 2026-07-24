"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Clock, Music, ImageIcon, Zap, AlertCircle } from "lucide-react"
import { AudioProcessor } from "@/lib/audio-processor"

interface AudioSegment {
  index: number
  startTime: number
  endTime: number
  duration: number
}

interface AudioMetadata {
  duration: number
  format: string
  size: number
  name: string
}

interface AudioAnalyzerProps {
  file: File
  intervalSeconds: number
  onAnalysisComplete: (data: { metadata: AudioMetadata; segments: AudioSegment[] }) => void
}

export function AudioAnalyzer({ file, intervalSeconds, onAnalysisComplete }: AudioAnalyzerProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [metadata, setMetadata] = useState<AudioMetadata | null>(null)
  const [segments, setSegments] = useState<AudioSegment[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    analyzeAudio()
  }, [file, intervalSeconds])

  const analyzeAudio = async () => {
    setIsAnalyzing(true)
    setProgress(0)
    setError(null)

    console.log("[v0] Starting client-side audio analysis for:", file.name)

    try {
      const audioProcessor = new AudioProcessor()

      setProgress(20)
      console.log("[v0] Processing audio metadata...")

      const audioMetadata = await audioProcessor.processAudioFile(file)
      console.log("[v0] Audio metadata:", audioMetadata)

      setProgress(60)

      const audioSegments = audioProcessor.calculateSegments(audioMetadata.duration, intervalSeconds)
      console.log("[v0] Generated", audioSegments.length, "segments")

      setProgress(100)

      const metadata: AudioMetadata = {
        duration: audioMetadata.duration,
        format: file.type,
        size: file.size,
        name: file.name,
      }

      setMetadata(metadata)
      setSegments(audioSegments)

      onAnalysisComplete({ metadata, segments: audioSegments })

      // Clean up
      audioProcessor.cleanup()
    } catch (error) {
      console.error("[v0] Client-side audio analysis failed:", error)
      setError(error instanceof Error ? error.message : "Unknown error occurred")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          Audio Analysis
        </CardTitle>
        <CardDescription>Analyzing your audio file to determine optimal image generation points</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isAnalyzing && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Analyzing audio...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        )}

        {metadata && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="h-3 w-3" />
                Duration
              </div>
              <div className="font-semibold">{formatDuration(metadata.duration)}</div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Music className="h-3 w-3" />
                Format
              </div>
              <Badge variant="secondary">{metadata.format.split("/")[1]?.toUpperCase()}</Badge>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <ImageIcon className="h-3 w-3" />
                Images
              </div>
              <div className="font-semibold">{segments.length}</div>
            </div>

            <div className="space-y-1">
              <div className="text-sm text-muted-foreground">Size</div>
              <div className="font-semibold">{formatFileSize(metadata.size)}</div>
            </div>
          </div>
        )}

        {segments.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">Image Generation Timeline</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-32 overflow-y-auto">
              {segments.slice(0, 12).map((segment) => (
                <div key={segment.index} className="flex items-center justify-between p-2 bg-muted rounded text-sm">
                  <span>Image {segment.index + 1}</span>
                  <span className="text-muted-foreground">{formatDuration(segment.startTime)}</span>
                </div>
              ))}
              {segments.length > 12 && (
                <div className="flex items-center justify-center p-2 bg-muted rounded text-sm text-muted-foreground">
                  +{segments.length - 12} more
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
