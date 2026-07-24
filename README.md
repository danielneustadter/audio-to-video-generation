# Audio-to-Video Generation

![Screenshot](docs/screenshot.png)

Prototype web app that turns an audio file into a rendered video with audio-reactive visuals. All audio analysis happens client-side (browser `AudioContext` / `Audio` APIs in the `AudioAnalyzer` component via an `AudioProcessor` class), since those APIs are unavailable server-side.

## Stack

- Next.js (App Router) / React
- Web Audio API for client-side audio analysis
- Tailwind CSS, shadcn/ui

## Getting started

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Origin

Generated with [v0.app](https://v0.app) (chat: "Audio to video generation", project: v0-audio-to-video-generation) and exported on 2026-07-24.
