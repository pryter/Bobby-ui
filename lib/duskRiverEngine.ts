// Drives the two dusk-river canvases (lighting + wind) from a small state:
// sunset progress, how open the frame is, and whether the wind should run.
// Context-agnostic so the same code runs inside the Web Worker (on transferred
// OffscreenCanvases — the normal path) or on the main thread as a fallback.
//
// Work is coalesced into one tick per frame: lighting re-renders only when the
// sun has moved, the wind steps at ~30fps while running, and when the wind is
// paused a sun move still redraws the scene once (scroll scrubs scene time).

import { CANVAS_H, CANVAS_W, createLighting, createWind } from "./duskRiver"

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
type Schedule = (tick: (now: number) => void) => void

export type EngineState = { sun: number; open: number; run: boolean }

export function createDuskEngine(light: Ctx2D, wind: Ctx2D, schedule: Schedule) {
  const renderLight = createLighting(CANVAS_W, CANVAS_H)
  const lightFrame = new ImageData(CANVAS_W, CANVAS_H)
  const windFrame = new ImageData(CANVAS_W, CANVAS_H)
  let renderWind: ReturnType<typeof createWind> | null = null

  let sun = 0
  let open = 0
  let run = false
  let lastSun = -1
  let sceneDirty = false
  let windTime = 0
  let lastStep: number | null = null
  let scheduled = false

  function kick() {
    if (scheduled) return
    scheduled = true
    schedule(tick)
  }

  function drawWind() {
    windFrame.data.set(renderWind!(windTime, sun))
    wind.putImageData(windFrame, 0, 0)
    sceneDirty = false
  }

  function tick(now: number) {
    scheduled = false
    if (open > 0 && Math.abs(sun - lastSun) >= 0.0009) {
      lastSun = sun
      lightFrame.data.set(renderLight(sun))
      light.putImageData(lightFrame, 0, 0)
      sceneDirty = true
    }
    if (!renderWind) return
    if (run) {
      // ~30fps is plenty for wind and halves the cost.
      if (lastStep === null || now - lastStep >= 29) {
        if (lastStep !== null) windTime += Math.min(now - lastStep, 70) / 1000
        lastStep = now
        drawWind()
      }
      kick()
    } else if (sceneDirty) {
      drawWind()
    }
  }

  return {
    /** Pixels of the painting at CANVAS_W × CANVAS_H, for the wind's displacement. */
    setPixels(pixels: Uint8ClampedArray) {
      renderWind = createWind(CANVAS_W, CANVAS_H, pixels)
      sceneDirty = true
      kick()
    },
    setState(next: EngineState) {
      sun = next.sun
      open = next.open
      if (!next.run) lastStep = null
      run = next.run
      kick()
    },
  }
}

/** Downsample the painting to the canvas size and read its pixels. */
export function readPixels(source: CanvasImageSource, ctx: Ctx2D) {
  ctx.drawImage(source, 0, 0, CANVAS_W, CANVAS_H)
  const pixels = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
  return pixels
}
