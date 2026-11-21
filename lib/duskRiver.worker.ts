// Web Worker that owns the dusk-river canvases, so the per-pixel lighting and
// wind work never competes with scrolling on the main thread.
//
// Messages in:
//   { type: "init", light, wind }      — transferred OffscreenCanvases
//   { type: "source", src }            — the painting has loaded; read its pixels
//   { type: "state", sun, open, run }  — latest scene state (coalesced per frame)

import { CANVAS_H, CANVAS_W } from "./duskRiver"
import { createDuskEngine, readPixels, type EngineState } from "./duskRiverEngine"

type Message =
  | { type: "init"; light: OffscreenCanvas; wind: OffscreenCanvas }
  | { type: "source"; src: string }
  | ({ type: "state" } & EngineState)

const scope = self as unknown as {
  requestAnimationFrame?: (cb: (now: number) => void) => number
  onmessage: ((event: MessageEvent<Message>) => void) | null
}
// Workers get requestAnimationFrame in Chromium/Firefox; fall back to a frame-ish timer.
const schedule = (tick: (now: number) => void) =>
  scope.requestAnimationFrame
    ? scope.requestAnimationFrame(tick)
    : setTimeout(() => tick(performance.now()), 16)

let engine: ReturnType<typeof createDuskEngine> | null = null

scope.onmessage = async ({ data }) => {
  if (data.type === "init") {
    const light = data.light.getContext("2d")!
    const wind = data.wind.getContext("2d", { willReadFrequently: true })!
    engine = createDuskEngine(light, wind, schedule)
  } else if (data.type === "state") {
    engine?.setState(data)
  } else if (data.type === "source" && engine) {
    try {
      // Same URL as the (already loaded) <img>, so this comes from the HTTP cache.
      const bitmap = await createImageBitmap(await (await fetch(data.src)).blob())
      const scratch = new OffscreenCanvas(CANVAS_W, CANVAS_H).getContext("2d", { willReadFrequently: true })!
      engine.setPixels(readPixels(bitmap, scratch))
      bitmap.close()
    } catch {
      // Without pixels the wind simply stays off; the lighting still works.
    }
  }
}
