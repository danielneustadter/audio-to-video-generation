import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Processing audio request started")

    const formData = await request.formData()
    const file = formData.get("audio") as File
    const intervalSeconds = Number(formData.get("interval")) || 8

    if (!file) {
      console.log("[v0] No audio file provided")
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 })
    }

    console.log("[v0] Processing file:", file.name, "Size:", file.size, "Type:", file.type)

    // Since Audio APIs are browser-only, we'll do a basic file size estimation and let the client do the real work
    const estimatedDuration = Math.max(10, file.size / 32000) // Rough estimate: ~32KB per second for MP3
    const totalSegments = Math.ceil(estimatedDuration / intervalSeconds)

    console.log("[v0] Estimated duration:", estimatedDuration, "seconds, segments:", totalSegments)

    return NextResponse.json({
      metadata: {
        duration: estimatedDuration, // This will be updated by client-side processing
        format: file.type,
        size: file.size,
        name: file.name,
        estimated: true, // Flag to indicate this is an estimate
      },
      segments: Array.from({ length: totalSegments }, (_, i) => ({
        index: i,
        startTime: i * intervalSeconds,
        endTime: Math.min((i + 1) * intervalSeconds, estimatedDuration),
        duration: Math.min(intervalSeconds, estimatedDuration - i * intervalSeconds),
      })),
      totalImages: totalSegments,
    })
  } catch (error) {
    console.error("[v0] Error processing audio:", error)
    return NextResponse.json(
      {
        error: `Failed to process audio: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    )
  }
}
