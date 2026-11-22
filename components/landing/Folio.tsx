"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"
import { FOLIO_H, FOLIO_SRC, FOLIO_W, OLIVE_H, OLIVE_W, TURN_MS, createFolio } from "@/lib/folio"
import { FOLIO_BLUR } from "@/lib/blurPlaceholders"

// ─── Folio ────────────────────────────────────────────────────────────────────
// The About still life, alive: the right leaf of the open book turns over the
// spread, and the olive sprig in the window sways in gusts.
//
//  • The page turns by itself the first time the painting is well in view;
//    after that, hovering (mouse) or tapping turns it back and forth.
//  • All pixel work runs in a Web Worker on transferred OffscreenCanvases
//    (main-thread fallback). The painting itself is a plain <img>, fetched early
//    at low priority and served as-is so the worker reuses the same download;
//    until the worker is ready it's simply the still painting.
//  • The sprig only moves while the painting is on screen.
//  • Reduced motion: no auto-turn and no sprig; a tap swaps pages instantly.

const AUTO_TURN_VISIBLE = 0.6 // share of the painting in view before it turns itself
const AUTO_TURN_DELAY = 350 // let the section's fade-up settle first

type Engine = {
  resize(width: number): void
  turn(target?: number, instant?: boolean): void
  breeze(on: boolean): void
  dispose(): void
}

// Canvases can be handed to a worker only once, but React (dev, strict mode)
// mounts effects twice: keep one engine per canvas, released only if nothing
// re-claims it right after cleanup.
const engines = new WeakMap<HTMLCanvasElement, { engine: Engine; release?: ReturnType<typeof setTimeout> }>()

function startWorker(page: HTMLCanvasElement, olive: HTMLCanvasElement, img: HTMLImageElement, onTurned: (p: number) => void): Engine | null {
  if (typeof Worker === "undefined" || !("transferControlToOffscreen" in page)) return null
  let worker: Worker
  try {
    worker = new Worker(new URL("../../lib/folio.worker.ts", import.meta.url), { type: "module" })
    const pageOff = page.transferControlToOffscreen()
    const oliveOff = olive.transferControlToOffscreen()
    const init = () => worker.postMessage({ type: "init", page: pageOff, olive: oliveOff, src: img.currentSrc || img.src }, [pageOff, oliveOff])
    if (img.complete && img.naturalWidth) init()
    else img.addEventListener("load", init, { once: true })
  } catch {
    return null
  }
  worker.onmessage = ({ data }) => { if (data.type === "turned") onTurned(data.position) }
  return {
    resize: (width) => worker.postMessage({ type: "resize", width }),
    turn: (target, instant) => worker.postMessage({ type: "turn", target, instant }),
    breeze: (on) => worker.postMessage({ type: "breeze", on }),
    dispose: () => worker.terminate(),
  }
}

function startMainThread(page: HTMLCanvasElement, olive: HTMLCanvasElement, img: HTMLImageElement, onTurned: (p: number) => void): Engine {
  let folio: ReturnType<typeof createFolio> | null = null
  let frame = 0
  let width = 0, breeze = false
  let pending: [number | undefined, boolean | undefined] | null = null
  if (typeof OffscreenCanvas !== "undefined") {
    img.decode().then(() => {
      folio = createFolio(img, page, olive, (tick) => { frame = requestAnimationFrame(tick) }, onTurned)
      if (width) folio.resize(width)
      folio.setBreeze(breeze)
      if (pending) folio.turn(...pending)
    }).catch(() => {})
  }
  return {
    resize: (w) => { width = w; folio?.resize(w) },
    turn: (target, instant) => { if (folio) folio.turn(target, instant); else pending = [target, instant] },
    breeze: (on) => { breeze = on; folio?.setBreeze(on) },
    dispose: () => cancelAnimationFrame(frame),
  }
}

export default function Folio({ className = "" }: { className?: string }) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const pageRef = useRef<HTMLCanvasElement>(null)
  const oliveRef = useRef<HTMLCanvasElement>(null)
  // Resting page: 0 = as painted, 1 = turned. Shared across the strict-mode remount.
  const position = useRef(0)
  const turningUntil = useRef(0)
  const autoTurned = useRef(false)

  useEffect(() => {
    const button = buttonRef.current!, page = pageRef.current!, olive = oliveRef.current!
    const img = button.querySelector("img")!
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")

    const onTurned = (p: number) => { position.current = p; turningUntil.current = 0 }
    let entry = engines.get(page)
    if (entry) clearTimeout(entry.release)
    else {
      const engine = startWorker(page, olive, img, onTurned) ?? startMainThread(page, olive, img, onTurned)
      entry = { engine }
      engines.set(page, entry)
    }
    const engine = entry.engine

    const turn = (target?: number) => {
      const now = performance.now()
      if (now < turningUntil.current) return
      const next = target ?? (position.current < 0.5 ? 1 : 0)
      if (next === position.current) return
      turningUntil.current = reduced.matches ? 0 : now + TURN_MS
      if (reduced.matches) position.current = next
      engine.turn(next, reduced.matches)
    }

    // Size the page canvas to what's on screen (capped DPR, as in the study).
    const size = () => engine.resize(button.clientWidth * Math.min(window.devicePixelRatio || 1, 1.75))
    size()
    const resize = new ResizeObserver(size)
    resize.observe(button)

    // Sprig runs while on screen; first good look turns the page.
    let inView = false
    let autoTimer: ReturnType<typeof setTimeout> | undefined
    const syncBreeze = () => {
      olive.style.visibility = reduced.matches ? "hidden" : "visible"
      engine.breeze(inView && !document.hidden && !reduced.matches)
    }
    const visibility = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting
        syncBreeze()
        if (!autoTurned.current && !reduced.matches && e.intersectionRatio >= AUTO_TURN_VISIBLE) {
          autoTurned.current = true
          autoTimer = setTimeout(() => turn(1), AUTO_TURN_DELAY)
        }
      },
      { threshold: [0, AUTO_TURN_VISIBLE] },
    )
    visibility.observe(button)

    // As in the study: hover turns it for a mouse; tap / click / keyboard too,
    // without a click right after the hover undoing it.
    let mouseEntry = -Infinity
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      mouseEntry = performance.now()
      turn()
    }
    const onClick = (e: MouseEvent) => {
      const pointerType = (e as PointerEvent).pointerType
      if (e.detail === 0 || pointerType !== "mouse" || performance.now() - mouseEntry > TURN_MS) turn()
    }
    button.addEventListener("pointerenter", onEnter)
    button.addEventListener("click", onClick)
    document.addEventListener("visibilitychange", syncBreeze)
    reduced.addEventListener("change", syncBreeze)

    return () => {
      clearTimeout(autoTimer)
      resize.disconnect()
      visibility.disconnect()
      button.removeEventListener("pointerenter", onEnter)
      button.removeEventListener("click", onClick)
      document.removeEventListener("visibilitychange", syncBreeze)
      reduced.removeEventListener("change", syncBreeze)
      engine.breeze(false)
      const current = engines.get(page)
      if (current) {
        current.release = setTimeout(() => {
          current.engine.dispose()
          engines.delete(page)
        }, 0)
      }
    }
  }, [])

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label="Turn a page of the scholar’s folio"
      className={`relative block w-full cursor-pointer touch-manipulation overflow-hidden bg-[#8a5a32]
                  focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#785934]
                  ${className}`}
      style={{ aspectRatio: `${FOLIO_W} / ${FOLIO_H}` }}
    >
      {/* Served as-is so the worker's pixel read reuses this exact download;
          fetched early at low priority so it's ready long before the reader is. */}
      <Image
        src={FOLIO_SRC}
        alt="An open book of geometric studies beside a brass compass and a sunlit stone window."
        fill
        unoptimized
        loading="eager"
        fetchPriority="low"
        placeholder="blur"
        blurDataURL={FOLIO_BLUR}
        decoding="async"
        className="object-cover"
      />
      <canvas
        ref={oliveRef}
        width={OLIVE_W}
        height={OLIVE_H}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0"
        style={{ width: `${(OLIVE_W / FOLIO_W) * 100}%`, height: `${(OLIVE_H / FOLIO_H) * 100}%` }}
      />
      <canvas ref={pageRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
    </button>
  )
}
