"use client"

import { useState } from "react"
import { AudioUpload } from "@/components/audio-upload"
import { AudioAnalyzer } from "@/components/audio-analyzer"
import { VideoCreatorComponent } from "@/components/video-creator"
import { VideoFormatSelector } from "@/components/video-format-selector"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { generatePromptVariations } from "@/lib/prompt-variations"
import { Sparkles, Clock, ImageIcon, Zap, CheckCircle } from "lucide-react"

interface AudioMetadata {
  duration: number
  format: string
  size: number
  name: string
}

interface AudioSegment {
  index: number
  startTime: number
  endTime: number
  duration: number
}

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imageInterval, setImageInterval] = useState(8)
  const [basePrompt, setBasePrompt] = useState("")
  const [videoFormat, setVideoFormat] = useState<"webm" | "mp4" | "mov">("mp4")
  const [audioData, setAudioData] = useState<{
    metadata: AudioMetadata
    segments: AudioSegment[]
  } | null>(null)
  const [generatedImages, setGeneratedImages] = useState<string[]>([])
  const [isGeneratingImages, setIsGeneratingImages] = useState(false)
  const [imageProgress, setImageProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState(1)

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    setCurrentStep(2)
    setAudioData(null)
    setGeneratedImages([])
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
    setCurrentStep(1)
    setAudioData(null)
    setGeneratedImages([])
  }

  const handleAnalysisComplete = (data: { metadata: AudioMetadata; segments: AudioSegment[] }) => {
    setAudioData(data)
    setCurrentStep(3)
  }

  const handleIntervalChange = (newInterval: number) => {
    setImageInterval(newInterval)
    if (audioData) {
      const totalSegments = Math.ceil(audioData.metadata.duration / newInterval)
      const newSegments: AudioSegment[] = []

      for (let i = 0; i < totalSegments; i++) {
        const startTime = i * newInterval
        const endTime = Math.min((i + 1) * newInterval, audioData.metadata.duration)

        newSegments.push({
          index: i,
          startTime,
          endTime,
          duration: endTime - startTime,
        })
      }

      setAudioData({
        ...audioData,
        segments: newSegments,
      })

      if (generatedImages.length > 0) {
        setGeneratedImages([])
        setCurrentStep(3)
      }
    }
  }

  const generateImages = async () => {
    if (!audioData || !basePrompt.trim()) return

    setIsGeneratingImages(true)
    setImageProgress(0)
    setGeneratedImages([])

    try {
      const variations = generatePromptVariations(basePrompt, audioData.segments.length)
      const images: string[] = []

      const batchSize = 3
      const totalBatches = Math.ceil(audioData.segments.length / batchSize)

      for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
        const batchStart = batchIndex * batchSize
        const batchEnd = Math.min(batchStart + batchSize, audioData.segments.length)
        const batchPromises = []

        for (let i = batchStart; i < batchEnd; i++) {
          const variation = variations[i] || ""
          const fullPrompt = `${basePrompt}, ${variation}`

          console.log(`[v0] Generating image ${i + 1} with prompt:`, fullPrompt)

          const promise = fetch("/api/generate-image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: fullPrompt }),
          })
            .then(async (res) => {
              console.log(`[v0] Image ${i + 1} response status:`, res.status)

              const contentType = res.headers.get("content-type")
              if (!contentType || !contentType.includes("application/json")) {
                const textResponse = await res.text()
                console.error(`[v0] Non-JSON response for image ${i + 1}:`, textResponse)
                throw new Error(`Server returned non-JSON response: ${textResponse.substring(0, 100)}...`)
              }

              const data = await res.json()
              console.log(`[v0] Image ${i + 1} response data:`, data)

              if (!res.ok) {
                throw new Error(data.error || `HTTP ${res.status}`)
              }

              if (data.imageUrl) {
                return { success: true, url: data.imageUrl, index: i }
              } else {
                throw new Error(data.error || "No image URL returned")
              }
            })
            .catch((error) => {
              console.error(`[v0] Failed to generate image ${i + 1}:`, error)
              return { success: false, error: error.message, index: i }
            })

          batchPromises.push(promise)
        }

        const batchResults = await Promise.all(batchPromises)

        const failedImages = batchResults.filter((result) => !result.success)
        if (failedImages.length > 0) {
          console.warn(`[v0] Batch ${batchIndex + 1} had ${failedImages.length} failures:`, failedImages)
        }

        batchResults.forEach((result) => {
          if (result.success) {
            images[result.index] = result.url
          }
        })

        const progress = ((batchIndex + 1) / totalBatches) * 100
        setImageProgress(progress)

        setGeneratedImages([...images.filter(Boolean)])

        if (batchIndex < totalBatches - 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000))
        }
      }

      const successfulImages = images.filter(Boolean)
      if (successfulImages.length === 0) {
        throw new Error("No images were successfully generated. Please check your prompt and try again.")
      }

      console.log(`[v0] Successfully generated ${successfulImages.length} out of ${audioData.segments.length} images`)
      setCurrentStep(4)
    } catch (error) {
      console.error("[v0] Image generation failed:", error)
      alert(`Image generation failed: ${error instanceof Error ? error.message : "Unknown error occurred"}`)
    } finally {
      setIsGeneratingImages(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Audio to Video AI
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-balance">
            Transform your audio files into captivating videos with AI-generated images that sync perfectly with your
            content
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                  currentStep > 1
                    ? "bg-green-500 text-white"
                    : currentStep === 1
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {currentStep > 1 ? <CheckCircle className="h-4 w-4" /> : "1"}
              </div>
              <h2 className="text-2xl font-semibold">Upload Your Audio</h2>
            </div>
            <AudioUpload onFileSelect={handleFileSelect} selectedFile={selectedFile} onRemoveFile={handleRemoveFile} />
          </div>

          {selectedFile && (
            <>
              <Separator />

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      currentStep > 2
                        ? "bg-green-500 text-white"
                        : currentStep === 2
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {currentStep > 2 ? <CheckCircle className="h-4 w-4" /> : "2"}
                  </div>
                  <h2 className="text-2xl font-semibold">Analyze Audio</h2>
                </div>
                <AudioAnalyzer
                  file={selectedFile}
                  intervalSeconds={imageInterval}
                  onAnalysisComplete={handleAnalysisComplete}
                />
              </div>
            </>
          )}

          {audioData && (
            <>
              <Separator />

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      currentStep > 3
                        ? "bg-green-500 text-white"
                        : currentStep === 3
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {currentStep > 3 ? <CheckCircle className="h-4 w-4" /> : "3"}
                  </div>
                  <h2 className="text-2xl font-semibold">Configure & Generate Images</h2>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5" />
                        Image Timing
                      </CardTitle>
                      <CardDescription>Adjust the timing for image changes</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <Label htmlFor="interval">New image every (seconds)</Label>
                        <Input
                          id="interval"
                          type="number"
                          min="1"
                          max="30"
                          value={imageInterval}
                          onChange={(e) => handleIntervalChange(Number(e.target.value))}
                          disabled={isGeneratingImages}
                        />
                        <p className="text-sm text-muted-foreground">
                          Current: {audioData.segments.length} images total ({audioData.metadata.duration.toFixed(1)}s
                          duration)
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <ImageIcon className="h-5 w-5" />
                        Image Style
                      </CardTitle>
                      <CardDescription>Describe the style for your AI-generated images</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <Label htmlFor="prompt">Base prompt for images</Label>
                        <Textarea
                          id="prompt"
                          placeholder="e.g., cinematic landscape, abstract art, minimalist design, vibrant colors..."
                          value={basePrompt}
                          onChange={(e) => setBasePrompt(e.target.value)}
                          rows={3}
                          disabled={isGeneratingImages}
                        />
                        <p className="text-sm text-muted-foreground">
                          Each image will have unique variations of this style
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {isGeneratingImages && (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between text-sm">
                          <span>Generating AI images...</span>
                          <span>{Math.round(imageProgress)}%</span>
                        </div>
                        <Progress value={imageProgress} className="w-full" />
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">
                            Generated {generatedImages.length} of {audioData.segments.length} images
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {!isGeneratingImages && generatedImages.length === 0 && (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center space-y-4">
                        <p className="text-muted-foreground">
                          Ready to generate {audioData.segments.length} unique AI images for your video?
                        </p>
                        <Button onClick={generateImages} disabled={!basePrompt.trim()} size="lg" className="px-8">
                          <Zap className="h-4 w-4 mr-2" />
                          Generate Images
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {generatedImages.length > 0 && !isGeneratingImages && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Generated Images Preview</CardTitle>
                      <CardDescription>{generatedImages.length} images ready for video creation</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                        {generatedImages.slice(0, 8).map((imageUrl, index) => (
                          <div key={index} className="relative aspect-video bg-muted rounded overflow-hidden">
                            <img
                              src={imageUrl || "/placeholder.svg"}
                              alt={`Generated image ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <Badge className="absolute top-1 left-1 text-xs">{index + 1}</Badge>
                          </div>
                        ))}
                        {generatedImages.length > 8 && (
                          <div className="aspect-video bg-muted rounded flex items-center justify-center">
                            <span className="text-sm text-muted-foreground">+{generatedImages.length - 8} more</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}

          {generatedImages.length > 0 && (
            <>
              <Separator />

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      currentStep === 4 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    4
                  </div>
                  <h2 className="text-2xl font-semibold">Create Final Video</h2>
                </div>

                <VideoFormatSelector selectedFormat={videoFormat} onFormatChange={setVideoFormat} />

                <VideoCreatorComponent
                  audioFile={selectedFile!}
                  images={generatedImages}
                  segments={audioData!.segments}
                  videoFormat={videoFormat}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
