// Web Worker that owns the folio canvases: the texture/leaf preparation and
// every page-turn frame happen here, never on the main thread.
//
// In:  { type: "init", page, olive, src }  transferred OffscreenCanvases + image URL
//      { type: "resize", width }           device-px width of the painting
//      { type: "turn", target?, instant? } turn the leaf (toggle if no target)
//      { type: "breeze", on }              run / pause the olive sprig
// Out: { type: "ready" } once prepared, { type: "turned", position } when a turn settles

import { createFolio } from "./folio"

type Message =
  | { type: "init"; page: OffscreenCanvas; olive: OffscreenCanvas; src: string }
  | { type: "resize"; width: number }
  | { type: "turn"; target?: number; instant?: boolean }
  | { type: "breeze"; on: boolean }

const scope = self as unknown as {
  requestAnimationFrame?: (cb: (now: number) => void) => number
  postMessage: (message: unknown) => void
  onmessage: ((event: MessageEvent<Message>) => void) | null
}
const schedule = (tick: (now: number) => void) =>
  scope.requestAnimationFrame
    ? scope.requestAnimationFrame(tick)
    : setTimeout(() => tick(performance.now()), 16)

let folio: ReturnType<typeof createFolio> | null = null
// Latest requests that arrive while the folio is still being prepared.
let width = 0
let breeze = false
let pendingTurn: { target?: number; instant?: boolean } | null = null

scope.onmessage = async ({ data }) => {
  switch (data.type) {
    case "init": {
      try {
        // Same URL as the <img>, so this comes from the HTTP cache.
        const bitmap = await createImageBitmap(await (await fetch(data.src)).blob())
        folio = createFolio(bitmap, data.page, data.olive, schedule, (position) =>
          scope.postMessage({ type: "turned", position }),
        )
        bitmap.close()
        if (width) folio.resize(width)
        folio.setBreeze(breeze)
        if (pendingTurn) folio.turn(pendingTurn.target, pendingTurn.instant)
        scope.postMessage({ type: "ready" })
      } catch {
        // Without the image the painting simply stays still.
      }
      break
    }
    case "resize":
      width = data.width
      folio?.resize(width)
      break
    case "turn":
      if (folio) folio.turn(data.target, data.instant)
      else pendingTurn = data
      break
    case "breeze":
      breeze = data.on
      folio?.setBreeze(breeze)
      break
  }
}
