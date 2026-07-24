export function generatePromptVariations(basePrompt: string, count: number): string[] {
  const timeVariations = [
    "dawn lighting",
    "golden hour",
    "sunset glow",
    "blue hour",
    "night scene",
    "morning light",
    "midday sun",
    "twilight",
    "moonlight",
    "starry night",
  ]

  const styleVariations = [
    "cinematic",
    "artistic",
    "photorealistic",
    "dreamy",
    "vibrant",
    "moody",
    "ethereal",
    "dramatic",
    "serene",
    "dynamic",
  ]

  const compositionVariations = [
    "wide angle",
    "close-up",
    "aerial view",
    "low angle",
    "high angle",
    "symmetrical",
    "rule of thirds",
    "centered",
    "off-center",
    "panoramic",
  ]

  const colorVariations = [
    "warm tones",
    "cool tones",
    "monochromatic",
    "high contrast",
    "soft pastels",
    "bold colors",
    "muted colors",
    "black and white",
    "sepia tones",
    "neon colors",
  ]

  const variations: string[] = []

  for (let i = 0; i < count; i++) {
    const timeVar = timeVariations[i % timeVariations.length]
    const styleVar = styleVariations[Math.floor(i / timeVariations.length) % styleVariations.length]
    const compVar =
      compositionVariations[
        Math.floor(i / (timeVariations.length * styleVariations.length)) % compositionVariations.length
      ]
    const colorVar =
      colorVariations[
        Math.floor(i / (timeVariations.length * styleVariations.length * compositionVariations.length)) %
          colorVariations.length
      ]

    variations.push(`${styleVar}, ${timeVar}, ${compVar}, ${colorVar}`)
  }

  return variations
}

export function createContextualPrompts(basePrompt: string, audioContext: string, count: number): string[] {
  // This could be enhanced with AI to analyze audio content and create contextual prompts
  const contextualElements = [
    "abstract representation",
    "symbolic imagery",
    "geometric patterns",
    "organic forms",
    "landscape scene",
    "urban environment",
    "natural textures",
    "architectural elements",
    "flowing movements",
    "static composition",
    "rhythmic patterns",
    "harmonic colors",
  ]

  const prompts: string[] = []

  for (let i = 0; i < count; i++) {
    const element = contextualElements[i % contextualElements.length]
    const variation = generatePromptVariations(basePrompt, 1)[0]
    prompts.push(`${basePrompt}, ${element}, ${variation}`)
  }

  return prompts
}
