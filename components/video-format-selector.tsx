"use client"

import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Video, Info } from "lucide-react"

interface VideoFormatSelectorProps {
  selectedFormat: "webm" | "mp4" | "mov"
  onFormatChange: (format: "webm" | "mp4" | "mov") => void
}

export function VideoFormatSelector({ selectedFormat, onFormatChange }: VideoFormatSelectorProps) {
  const formatInfo = {
    webm: {
      description: "Best compression, smaller file size",
      compatibility: "Modern browsers, not all devices",
    },
    mp4: {
      description: "Universal compatibility, good quality",
      compatibility: "All browsers and devices",
    },
    mov: {
      description: "High quality, larger file size",
      compatibility: "Apple devices, some browsers",
    },
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5" />
          Video Format
        </CardTitle>
        <CardDescription>Choose the output format for your generated video</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="format-select">Output Format</Label>
          <Select value={selectedFormat} onValueChange={onFormatChange}>
            <SelectTrigger id="format-select">
              <SelectValue placeholder="Select video format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="webm">
                <div className="flex items-center gap-2">
                  <span className="font-medium">WebM</span>
                  <span className="text-xs text-muted-foreground">(.webm)</span>
                </div>
              </SelectItem>
              <SelectItem value="mp4">
                <div className="flex items-center gap-2">
                  <span className="font-medium">MP4</span>
                  <span className="text-xs text-muted-foreground">(.mp4)</span>
                </div>
              </SelectItem>
              <SelectItem value="mov">
                <div className="flex items-center gap-2">
                  <span className="font-medium">QuickTime</span>
                  <span className="text-xs text-muted-foreground">(.mov)</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="p-3 bg-muted rounded-lg">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-medium">{formatInfo[selectedFormat].description}</p>
              <p className="text-xs text-muted-foreground">{formatInfo[selectedFormat].compatibility}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
