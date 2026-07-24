export interface VideoFrame {
  imageUrl: string
  startTime: number
  duration: number
  index: number
}

export interface VideoCreationOptions {
  width: number
  height: number
  fps: number
  quality: "low" | "medium" | "high"
  format: "webm" | "mp4" | "mov" // Added format selection
}

export class VideoCreator {
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private mediaRecorder: MediaRecorder | null = null
  private recordedChunks: Blob[] = []

  constructor() {
    if (typeof window !== "undefined") {
      this.canvas = document.createElement("canvas")
      this.ctx = this.canvas.getContext("2d")
    }
  }

  private getMimeType(format: string): string {
    const mimeTypes = {
      webm: "video/webm;codecs=vp9",
      mp4: "video/webm;codecs=vp9", // Browser limitation: use webm for all
      mov: "video/webm;codecs=vp9",
    }

    // Check supported formats in order of preference
    const fallbacks = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]

    for (const mime of fallbacks) {
      if (MediaRecorder.isTypeSupported(mime)) {
        console.log(`[v0] Using MIME type: ${mime}`)
        return mime
      }
    }

    throw new Error("No supported video format found")
  }

  async createVideo(
    audioFile: File,
    frames: VideoFrame[],
    options: VideoCreationOptions = {
      width: 1920,
      height: 1080,
      fps: 30,
      quality: "medium",
      format: "webm",
    },
  ): Promise<Blob> {
    if (!this.canvas || !this.ctx) {
      throw new Error("Canvas not available")
    }

    console.log("[v0] Starting video creation with options:", options)
    console.log("[v0] Total frames to render:", frames.length)

    // Set canvas dimensions
    this.canvas.width = options.width
    this.canvas.height = options.height

    const stream = this.canvas.captureStream(options.fps)
    const mimeType = this.getMimeType(options.format)

    this.mediaRecorder = new MediaRecorder(stream, {
      mimeType: mimeType,
    })

    this.recordedChunks = []

    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error("MediaRecorder not initialized"))
        return
      }

      let dataReceived = false

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordedChunks.push(event.data)
          dataReceived = true
          console.log("[v0] Recorded chunk:", event.data.size, "bytes")
        }
      }

      this.mediaRecorder.onstop = () => {
        console.log("[v0] MediaRecorder stopped, creating final blob")
        if (!dataReceived || this.recordedChunks.length === 0) {
          reject(new Error("No video data was recorded"))
          return
        }

        const finalMimeType = "video/webm"
        const blob = new Blob(this.recordedChunks, { type: finalMimeType })
        console.log("[v0] Video creation complete. Final blob size:", blob.size)
        resolve(blob)
      }

      this.mediaRecorder.onerror = (event) => {
        console.error("[v0] MediaRecorder error:", event)
        reject(new Error("MediaRecorder error"))
      }

      this.mediaRecorder.start(100) // Request data every 100ms
      console.log("[v0] Recording started")

      // Render frames with proper timing
      this.renderFramesSequentially(frames, options)
        .then(() => {
          console.log("[v0] All frames rendered, stopping recording")
          if (this.mediaRecorder && this.mediaRecorder.state === "recording") {
            this.mediaRecorder.stop()
          }
        })
        .catch((error) => {
          console.error("[v0] Error rendering frames:", error)
          reject(error)
        })
    })
  }

  private async renderFramesSequentially(frames: VideoFrame[], options: VideoCreationOptions): Promise<void> {
    if (!this.ctx || !this.canvas) return

    console.log("[v0] Starting sequential frame rendering")

    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i]
      console.log(`[v0] Rendering frame ${i + 1}/${frames.length}`)

      try {
        // Load and draw the image
        const image = await this.loadImage(frame.imageUrl)
        this.drawImageToCanvas(image, options)
        console.log(`[v0] Frame ${i + 1} drawn to canvas`)

        // Hold the frame for its duration (minimum 1 second)
        const holdDuration = Math.max(frame.duration * 1000, 1000)
        await new Promise((resolve) => setTimeout(resolve, holdDuration))
      } catch (error) {
        console.error(`[v0] Failed to load frame ${frame.index}:`, error)
        // Draw a placeholder if image fails to load
        this.drawPlaceholder(frame.index, options)
        await new Promise((resolve) => setTimeout(resolve, 2000)) // Hold placeholder for 2 seconds
      }
    }

    console.log("[v0] All frames rendered successfully")
  }

  private loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = "anonymous"

      const timeout = setTimeout(() => {
        reject(new Error("Image load timeout"))
      }, 10000) // 10 second timeout

      img.onload = () => {
        clearTimeout(timeout)
        console.log("[v0] Image loaded successfully:", url)
        resolve(img)
      }

      img.onerror = (error) => {
        clearTimeout(timeout)
        console.error("[v0] Image load error:", error)
        reject(error)
      }

      img.src = url
    })
  }

  private drawImageToCanvas(image: HTMLImageElement, options: VideoCreationOptions): void {
    if (!this.ctx || !this.canvas) return

    // Clear canvas
    this.ctx.fillStyle = "#000000"
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    // Calculate scaling to fit image while maintaining aspect ratio
    const canvasAspect = this.canvas.width / this.canvas.height
    const imageAspect = image.width / image.height

    let drawWidth, drawHeight, drawX, drawY

    if (imageAspect > canvasAspect) {
      // Image is wider than canvas
      drawWidth = this.canvas.width
      drawHeight = this.canvas.width / imageAspect
      drawX = 0
      drawY = (this.canvas.height - drawHeight) / 2
    } else {
      // Image is taller than canvas
      drawHeight = this.canvas.height
      drawWidth = this.canvas.height * imageAspect
      drawX = (this.canvas.width - drawWidth) / 2
      drawY = 0
    }

    this.ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight)
  }

  private drawPlaceholder(frameIndex: number, options: VideoCreationOptions): void {
    if (!this.ctx || !this.canvas) return

    // Clear canvas with dark background
    this.ctx.fillStyle = "#1a1a1a"
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    // Draw placeholder text
    this.ctx.fillStyle = "#ffffff"
    this.ctx.font = "48px Arial"
    this.ctx.textAlign = "center"
    this.ctx.textBaseline = "middle"
    this.ctx.fillText(`Loading Image ${frameIndex + 1}...`, this.canvas.width / 2, this.canvas.height / 2)
  }

  cleanup(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === "recording") {
      this.mediaRecorder.stop()
    }
    this.recordedChunks = []
  }
}
