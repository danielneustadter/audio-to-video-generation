"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { VideoCreator, type VideoFrame } from "@/lib/video-creator"
import { Download, Play, Video, AlertCircle } from "lucide-react"

interface VideoCreatorComponentProps {
  audioFile: File
  images: string[]
  segments: Array<{
    index: number
    startTime: number
    endTime: number
    duration: number
  }>
  videoFormat: "webm" | "mp4" | "mov"
}

export function VideoCreatorComponent({ audioFile, images, segments, videoFormat }: VideoCreatorComponentProps) {
  const [isCreating, setIsCreating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const createVideo = async () => {
    setIsCreating(true)
    setProgress(0)
    setError(null)

    try {
      const videoCreator = new VideoCreator()

      // Create video frames from images and segments
      const frames: VideoFrame[] = segments.map((segment, index) => ({
        imageUrl: images[index] || "/loading-screen-animation.png",
        startTime: segment.startTime,
        duration: segment.duration,
        index: segment.index,
      }))

      console.log("[v0] Creating video with format:", videoFormat)
      console.log("[v0] Total frames:", frames.length)

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 5, 90))
      }, 500)

      const blob = await videoCreator.createVideo(audioFile, frames, {
        width: 1920,
        height: 1080,
        fps: 30,
        quality: "medium",
        format: videoFormat,
      })

      clearInterval(progressInterval)
      setProgress(100)
      setVideoBlob(blob)

      videoCreator.cleanup()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create video")
      console.error("Video creation failed:", err)
    } finally {
      setIsCreating(false)
    }
  }

  const downloadVideo = () => {
    if (!videoBlob) return

    const url = URL.createObjectURL(videoBlob)
    const a = document.createElement("a")
    a.href = url
    const extension = videoFormat === "mov" ? "mov" : videoFormat === "mp4" ? "mp4" : "webm"
    a.download = `audio-video-${Date.now()}.${extension}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const previewVideo = () => {
    if (!videoBlob) return

    const url = URL.createObjectURL(videoBlob)
    const video = document.createElement("video")
    video.src = url
    video.controls = true
    video.style.maxWidth = "100%"
    video.style.height = "auto"

    const newWindow = window.open("", "_blank")
    if (newWindow) {
      newWindow.document.body.appendChild(video)
      newWindow.document.title = "Video Preview"
    }
  }

  const formatDisplayName = videoFormat.toUpperCase()

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5" />
          Video Creation
        </CardTitle>
        <CardDescription>Combine your audio with AI-generated images to create the final video</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-muted-foreground">Audio Duration</div>
            <div className="font-semibold">
              {Math.floor(segments[segments.length - 1]?.endTime / 60)}:
              {Math.floor(segments[segments.length - 1]?.endTime % 60)
                .toString()
                .padStart(2, "0")}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Total Images</div>
            <div className="font-semibold">{images.length}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Video Format</div>
            <Badge variant="secondary">{formatDisplayName}</Badge>
          </div>
          <div>
            <div className="text-muted-foreground">Resolution</div>
            <div className="font-semibold">1920x1080</div>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <span className="text-sm text-destructive">{error}</span>
          </div>
        )}

        {isCreating && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Creating video...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="w-full" />
            <p className="text-xs text-muted-foreground">
              This may take a few minutes depending on the length of your audio file.
            </p>
          </div>
        )}

        <div className="flex gap-3">
          {!videoBlob ? (
            <Button onClick={createVideo} disabled={isCreating || images.length === 0} size="lg" className="flex-1">
              {isCreating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Creating Video...
                </>
              ) : (
                <>
                  <Video className="h-4 w-4 mr-2" />
                  Create Video
                </>
              )}
            </Button>
          ) : (
            <>
              <Button onClick={previewVideo} variant="outline" size="lg">
                <Play className="h-4 w-4 mr-2" />
                Preview
              </Button>
              <Button onClick={downloadVideo} size="lg" className="flex-1">
                <Download className="h-4 w-4 mr-2" />
                Download Video
              </Button>
            </>
          )}
        </div>

        {videoBlob && (
          <div className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
              <Video className="h-4 w-4" />
              <span className="font-medium">Video created successfully!</span>
            </div>
            <p className="text-sm text-green-600 dark:text-green-500 mt-1">
              Your video is ready for download or preview.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
