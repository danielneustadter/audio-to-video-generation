import { type NextRequest, NextResponse } from "next/server"
import * as fal from "@fal-ai/serverless-client"

// Configure fal client
fal.config({
  credentials: process.env.FAL_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { basePrompt, count, variations } = await request.json()

    if (!basePrompt || !count) {
      return NextResponse.json(
        {
          error: "Base prompt and count are required",
        },
        { status: 400 },
      )
    }

    if (count > 50) {
      return NextResponse.json(
        {
          error: "Maximum 50 images per batch",
        },
        { status: 400 },
      )
    }

    const images: string[] = []
    const errors: string[] = []

    // Generate images in parallel batches of 5 to avoid rate limits
    const batchSize = 5
    const batches = Math.ceil(count / batchSize)

    for (let batchIndex = 0; batchIndex < batches; batchIndex++) {
      const batchStart = batchIndex * batchSize
      const batchEnd = Math.min(batchStart + batchSize, count)
      const batchPromises = []

      for (let i = batchStart; i < batchEnd; i++) {
        // Create varied prompts for each image
        const variation = variations && variations[i] ? variations[i] : ""
        const fullPrompt = variation ? `${basePrompt}, ${variation}` : `${basePrompt}, variation ${i + 1}`

        const promise = fal
          .subscribe("fal-ai/flux/schnell", {
            input: {
              prompt: fullPrompt,
              image_size: "landscape_16_9", // Better for video format
              num_inference_steps: 4,
              num_images: 1,
              seed: Math.floor(Math.random() * 1000000), // Random seed for variety
            },
          })
          .then((result) => {
            const imageUrl = result.images?.[0]?.url
            if (imageUrl) {
              return { success: true, url: imageUrl, index: i }
            } else {
              return { success: false, error: "No image generated", index: i }
            }
          })
          .catch((error) => {
            return { success: false, error: error.message, index: i }
          })

        batchPromises.push(promise)
      }

      // Wait for current batch to complete
      const batchResults = await Promise.all(batchPromises)

      batchResults.forEach((result) => {
        if (result.success) {
          images[result.index] = result.url
        } else {
          errors.push(`Image ${result.index + 1}: ${result.error}`)
        }
      })

      // Small delay between batches to be respectful to the API
      if (batchIndex < batches - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000))
      }
    }

    return NextResponse.json({
      images: images.filter(Boolean), // Remove any undefined entries
      errors,
      totalGenerated: images.filter(Boolean).length,
      totalRequested: count,
    })
  } catch (error) {
    console.error("Error generating images batch:", error)
    return NextResponse.json(
      {
        error: "Failed to generate images batch",
      },
      { status: 500 },
    )
  }
}
