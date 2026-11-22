"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import Link from "next/link"
import { ArrowRightIcon } from "@heroicons/react/20/solid"
import { BODY, TITLE_SIZE } from "@/components/landing/primitives"
import { CANVAS_H, CANVAS_W, DUSK_RIVER_RATIO, DUSK_RIVER_SRC, smooth, sunAt } from "@/lib/duskRiver"
import { createDuskEngine, readPixels, type EngineState } from "@/lib/duskRiverEngine"
import { RIVER_BLUR } from "@/lib/blurPlaceholders"
import { useHeroStage } from "@/lib/heroGate"
import ProgressiveImage from "@/components/landing/ProgressiveImage"

// ─── Selected work ────────────────────────────────────────────────────────────
// The river panorama as a pinned scroll scene, in two acts:
//
//  1. Open — it starts as the cropped banner (the line in white over the sky).
//     Once the stage pins, the crop opens like a window to the full painting,
//     the headline slides out of the picture to its place below it (turning
//     dark and growing to section-head size) and the pitch + CTA fade in
//     beside it. Only the window and the headline move in this act.
//  2. Dusk — once it's fully open the sun and its light fade in and the wind
//     starts moving the trees, reeds and water; further scroll walks the sun
//     down to the horizon and scrubs the scene's own time with it.
//
// The light doesn't stop at the frame: glow layers track the sun in page space
// and spill past the painting's edges — warm haze rising off the top edge, a
// soft bounce of the water's reflection under the bottom edge onto the copy,
// and a cool dusk wash hugging the frame as night falls. They sit behind the
// copy as plain translucent tints (no blend modes: on the white page a tint
// looks the same as multiply, on the dark one near-identical to screen, and
// it skips a full-area blend every frame).
//
// Performance — the main thread only moves things:
//  • the per-pixel lighting and wind run in a Web Worker on transferred
//    OffscreenCanvases (main-thread fallback where that isn't supported);
//  • the glow is fixed gradients that only translate and fade, unblended;
//  • scroll progress is eased (~85ms), so coarse wheel steps glide.
// The painting never moves or rescales while it opens; only a clip-path over
// it grows, so the banner reads as a window onto a fixed scene.
// Reduced motion: no pin, no wind — the open layout with the sun at rest.

const OPEN_SHARE = 0.3 // share of the pinned scroll spent opening; the rest walks the sun
const SCROLL_VH = 1.9 // pinned scroll length, in viewport heights
const CROP_FOCUS = 0.392 // where the closed band sits in the painting (matches the old banner crop)
const BANNER_RATIO = 1432 / 275 // closed band, as designed at 1512px
const OVERLAY_NUDGE = 16 // extra indent of the headline while it's over the closed band
const SMOOTHING_MS = 85 // time constant of the eased scroll progress
const WASH_PX = 220 // how far the dusk wash reaches past the frame
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

// Light bleed colours: golden afternoon haze → ember at the horizon; cool dusk;
// the bounce off the water is a paler mix of the sun colour.
const GOLD = [255, 190, 110]
const EMBER = [238, 112, 58]
const DUSK = [40, 55, 90]
const BOUNCE = [250, 215, 180]
const mix = (a: number[], b: number[], t: number) => a.map((c, i) => Math.round(lerp(c, b[i], t)))
const rgb = (c: number[]) => `${c[0]},${c[1]},${c[2]}`
const SUN_GOLD = rgb(GOLD)
const SUN_EMBER = rgb(EMBER)
const BOUNCE_GOLD = rgb(mix(BOUNCE, GOLD, 0.45))
const BOUNCE_EMBER = rgb(mix(BOUNCE, EMBER, 0.45))
const haloGradient = (c: string) =>
  `radial-gradient(closest-side, rgba(${c},1) 0, rgba(${c},.72) 18%, rgba(${c},.28) 45%, rgba(${c},0) 100%)`
const bounceGradient = (c: string) =>
  `radial-gradient(closest-side, rgba(${c},1) 0, rgba(${c},.45) 40%, rgba(${c},0) 100%)`

type Geometry = {
  gutter: number // side inset of the closed band
  clipTop: number // closed band offset from the frame top
  clipBottom: number
  start: { x: number; y: number; size: number } // headline inside the band
  end: { x: number; y: number; size: number } // headline in the row below
  top: number // sticky offset that centres the open stage
  distance: number // pinned scroll length (px)
  openH: number
  artLeft: number
  artW: number
  bleed: number // how far the glow reaches past the frame, up and down
  halo: number // sun halo radius
  spillW: number // water bounce half-width / half-height
  spillH: number
}

type Engine = { setState(state: EngineState): void; setSource(img: HTMLImageElement): void; dispose(): void }

// The canvases can be handed to a worker only once, but React (dev, strict
// mode) mounts effects twice. Keep one engine per canvas and only tear it down
// if nothing re-claims it right after cleanup.
const engines = new WeakMap<HTMLCanvasElement, { engine: Engine; release?: ReturnType<typeof setTimeout> }>()

function claimEngine(lightCanvas: HTMLCanvasElement, windCanvas: HTMLCanvasElement): Engine {
  const existing = engines.get(lightCanvas)
  if (existing) {
    clearTimeout(existing.release)
    return existing.engine
  }
  const engine = startWorkerEngine(lightCanvas, windCanvas) ?? startMainThreadEngine(lightCanvas, windCanvas)
  engines.set(lightCanvas, { engine })
  return engine
}

function releaseEngine(lightCanvas: HTMLCanvasElement) {
  const entry = engines.get(lightCanvas)
  if (!entry) return
  entry.release = setTimeout(() => {
    entry.engine.dispose()
    engines.delete(lightCanvas)
  }, 0)
}

function startWorkerEngine(lightCanvas: HTMLCanvasElement, windCanvas: HTMLCanvasElement): Engine | null {
  if (typeof Worker === "undefined" || !("transferControlToOffscreen" in lightCanvas)) return null
  let worker: Worker
  try {
    worker = new Worker(new URL("../../lib/duskRiver.worker.ts", import.meta.url), { type: "module" })
    const light = lightCanvas.transferControlToOffscreen()
    const wind = windCanvas.transferControlToOffscreen()
    worker.postMessage({ type: "init", light, wind }, [light, wind])
  } catch {
    return null
  }
  return {
    setState: (state) => worker.postMessage({ type: "state", ...state }),
    setSource: (img) => worker.postMessage({ type: "source", src: img.currentSrc || img.src }),
    dispose: () => worker.terminate(),
  }
}

function startMainThreadEngine(lightCanvas: HTMLCanvasElement, windCanvas: HTMLCanvasElement): Engine {
  let frame = 0
  const engine = createDuskEngine(
    lightCanvas.getContext("2d")!,
    windCanvas.getContext("2d", { willReadFrequently: true })!,
    (tick) => { frame = requestAnimationFrame(tick) },
  )
  return {
    setState: engine.setState,
    setSource: (img) => {
      const scratch = document.createElement("canvas")
      scratch.width = CANVAS_W
      scratch.height = CANVAS_H
      img.decode().then(() => engine.setPixels(readPixels(img, scratch.getContext("2d", { willReadFrequently: true })!))).catch(() => {})
    },
    dispose: () => cancelAnimationFrame(frame),
  }
}

export default function SelectedWork() {
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const windRef = useRef<HTMLCanvasElement>(null)
  const lightRef = useRef<HTMLCanvasElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const asideRef = useRef<HTMLDivElement>(null)
  const aboveRef = useRef<HTMLDivElement>(null)
  const belowRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const apply = useRef<() => void>(() => {})
  // Loads after the hero (lib/heroGate): blur → preview → full painting. The
  // renderers start from the preview and are handed the full painting later.
  const loadPreview = useHeroStage("preview")
  const loadFull = useHeroStage("full")
  const painting = useRef<HTMLImageElement | null>(null)
  const onPainting = useRef<(img: HTMLImageElement) => void>(() => {})

  useLayoutEffect(() => {
    const section = sectionRef.current!, track = trackRef.current!, stage = stageRef.current!
    const frame = frameRef.current!, art = artRef.current!, title = titleRef.current!
    const slot = slotRef.current!, aside = asideRef.current!
    const above = aboveRef.current!, below = belowRef.current!, glow = glowRef.current!
    const [haloGold, haloEmber, washTop] = Array.from(above.children) as HTMLElement[]
    const [bounceGold, bounceEmber, washBottom] = Array.from(below.children) as HTMLElement[]
    const lightCanvas = lightRef.current!
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")

    // ── Renderers (worker) ─────────────────────────────────────────────────
    const engine = claimEngine(lightCanvas, windRef.current!)
    onPainting.current = (img) => engine.setSource(img)
    if (painting.current) engine.setSource(painting.current)
    let inView = false
    let sent = { sun: -1, open: -1, run: false }

    // ── Layout ─────────────────────────────────────────────────────────────
    let geo: Geometry | null = null
    // Viewport height, refreshed only when the width changes: on phones the
    // browser toolbar grows/shrinks innerHeight as you scroll, and re-measuring
    // on that would resize the pinned track mid-scroll and make the page jump.
    let lastWidth = -1
    let stableVh = window.innerHeight
    function measure() {
      const W = stage.clientWidth
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth
        stableVh = window.innerHeight
      }
      const vh = stableVh
      const gutter = W < 768 ? 20 : 40
      // Open frame: the whole painting across the window; on narrow screens a
      // taller crop (centred on the sun's path) so it doesn't shrink to a strip.
      const openH = Math.max(W / DUSK_RIVER_RATIO, Math.min(W * 0.8, 420))
      const artW = openH * DUSK_RIVER_RATIO
      const artLeft = Math.min(0, Math.max(W - artW, W / 2 - 0.66 * artW))
      const closedH = Math.min(openH, Math.max((W - 2 * gutter) / BANNER_RATIO, 200))
      const clipTop = (openH - closedH) * CROP_FOCUS

      frame.style.height = `${openH}px`
      Object.assign(art.style, { left: `${artLeft}px`, width: `${artW}px`, height: `${openH}px` })

      // Headline, closed: the banner's 52px line, indented 40px (24px on
      // phones) from the 1280px column, centred in the band. Open: wherever
      // its invisible twin sits in the row below.
      const startSize = Math.min(52, Math.max(28, window.innerWidth * 0.039))
      const pad = W >= 640 ? 40 : 24
      // Over the painting it sits a further 16px in; it lands flush with the paragraph.
      const startX = gutter + Math.max(0, (W - 2 * gutter - 1280) / 2) + pad + OVERLAY_NUDGE
      const startY = clipTop + (closedH - 2 * 1.06 * startSize) / 2
      const stageBox = stage.getBoundingClientRect()
      const slotBox = slot.getBoundingClientRect()
      const endSize = parseFloat(getComputedStyle(slot).fontSize)

      const stageH = stage.offsetHeight
      const still = reduced.matches
      const distance = still ? 0 : Math.round(vh * SCROLL_VH)
      track.style.height = `${stageH + distance}px`
      // Pull the section up so the closed band lands where the static banner sat.
      section.style.marginTop = still ? "0px" : `${-clipTop}px`
      const top = Math.max(0, (vh - stageH) / 2)
      stage.style.top = `${top}px`

      // Glow: one clip box above the frame, one below; shapes sized once here.
      const bleed = Math.round(vh * 0.6)
      const halo = Math.max(520, W * 0.55)
      const spillW = Math.max(220, W * 0.2)
      const spillH = Math.min(150, bleed * 0.3)
      Object.assign(above.style, { top: `${-bleed}px`, height: `${bleed}px` })
      Object.assign(below.style, { top: `${openH}px`, height: `${bleed}px` })
      for (const el of [haloGold, haloEmber]) Object.assign(el.style, { width: `${2 * halo}px`, height: `${2 * halo}px` })
      for (const el of [bounceGold, bounceEmber]) Object.assign(el.style, { width: `${2 * spillW}px`, height: `${2 * spillH}px` })

      geo = {
        gutter,
        clipTop,
        clipBottom: openH - clipTop - closedH,
        start: { x: startX, y: startY, size: startSize },
        end: { x: slotBox.left - stageBox.left, y: slotBox.top - stageBox.top, size: endSize },
        top,
        distance,
        openH,
        artLeft,
        artW,
        bleed,
        halo,
        spillW,
        spillH,
      }
    }

    // ── Per-frame (DOM writes only; pixel work happens in the worker) ──────
    function render(p: number) {
      const g = geo
      if (!g) return
      const open = reduced.matches ? 1 : ease(clamp01(p / OPEN_SHARE))
      const sun = reduced.matches ? 0 : clamp01((p - OPEN_SHARE) / (1 - OPEN_SHARE))
      const shut = 1 - open

      frame.style.clipPath =
        `inset(${g.clipTop * shut}px ${g.gutter * shut}px ${g.clipBottom * shut}px ${g.gutter * shut}px)`

      // Headline glides out of the band, grows, tightens and darkens on the way.
      // (Font metrics only change during the open act; then it's static.)
      title.style.transform = `translate3d(${lerp(g.start.x, g.end.x, open)}px, ${lerp(g.start.y, g.end.y, open)}px, 0)`
      title.style.fontSize = `${lerp(g.start.size, g.end.size, open)}px`
      title.style.lineHeight = String(lerp(1.06, 0.889, open))
      title.style.letterSpacing = `${lerp(-0.03, -0.025, open)}em`
      title.style.color = `color-mix(in srgb, var(--title-fg) ${(smooth(0.35, 0.8, open) * 100).toFixed(1)}%, #fff)`

      const reveal = smooth(0.55, 1, open)
      aside.style.opacity = String(reveal)
      aside.style.transform = `translate3d(0, ${16 * (1 - reveal)}px, 0)`
      aside.style.visibility = reveal > 0.01 ? "visible" : "hidden"

      // Nothing but the window and the headline moves while it opens: the sun,
      // its light past the frame and the wind all wait until it's fully open,
      // then fade in (CSS transition) and follow the scroll.
      const opened = open > 0.995
      lightCanvas.style.opacity = opened ? "1" : "0"
      glow.style.opacity = opened ? "1" : "0"
      const run = inView && opened && !reduced.matches && !document.hidden
      const state = { sun, open: opened ? 1 : 0, run }
      if (Math.abs(state.sun - sent.sun) >= 0.0005 || state.open !== sent.open || run !== sent.run) {
        sent = state
        engine.setState(sent)
      }
      if (opened) bleedLight(g, sun)
    }

    // ── Light past the frame (transform + opacity only) ────────────────────
    function bleedLight(g: Geometry, sun: number) {
      const on = 1 // the glow layer itself fades in once the frame is open
      const dark = document.documentElement.classList.contains("dark")
      const { x, y } = sunAt(sun)
      const sunX = g.artLeft + x * g.artW
      // Same curves as the in-frame lighting, so inside and outside agree.
      const haze = 1 - 0.8 * smooth(0.66, 1, sun)
      const afterglow = 1 - 0.95 * smooth(0.67, 1, sun)
      const warm = smooth(0.2, 0.95, sun)

      // Sky haze: the sun sits above the horizon, so its halo only spills
      // upward — it lives in the clip box above the frame.
      const halo = (dark ? 0.42 : 0.55) * on * haze
      const haloAt = `translate3d(${sunX - g.halo}px, ${g.bleed + y * g.openH - g.halo}px, 0)`
      haloGold.style.transform = haloAt
      haloEmber.style.transform = haloAt
      haloGold.style.opacity = String(halo * (1 - warm))
      haloEmber.style.opacity = String(halo * warm)

      // Water bounce: below the frame the only light is the reflection off the
      // near water — diffuse, so a low, wide, paler wash hugging the edge (not
      // a streak), dimming as the trail draws back toward the horizon.
      const spill = (dark ? 0.18 : 0.17) * on * afterglow * (1 - 0.55 * smooth(0.35, 0.95, sun))
      const bounceAt = `translate3d(${sunX - g.spillW}px, ${-12 - g.spillH}px, 0)`
      bounceGold.style.transform = bounceAt
      bounceEmber.style.transform = bounceAt
      bounceGold.style.opacity = String(spill * (1 - warm))
      bounceEmber.style.opacity = String(spill * warm)

      // Night creeping out of the painting — a multiply wash only reads on the light page.
      const night = dark ? "0" : String(0.11 * smooth(0.05, 1, sun) * on)
      washTop.style.opacity = night
      washBottom.style.opacity = night
    }

    // ── Eased scroll progress ──────────────────────────────────────────────
    let target = 0
    let shown = 0
    let animating = 0
    let last = 0
    const readTarget = () => {
      const g = geo
      return !g || !g.distance ? 1 : clamp01((g.top - track.getBoundingClientRect().top) / g.distance)
    }
    function step(now: number) {
      const dt = Math.min(64, now - last || 16)
      last = now
      shown += (target - shown) * (1 - Math.exp(-dt / SMOOTHING_MS))
      if (Math.abs(target - shown) < 0.0004) shown = target
      render(shown)
      animating = shown === target ? 0 : requestAnimationFrame(step)
    }
    const onScroll = () => {
      target = readTarget()
      if (!animating) {
        last = performance.now()
        animating = requestAnimationFrame(step)
      }
    }
    const relayout = () => {
      measure()
      target = shown = readTarget() // snap: no easing across a layout change
      render(shown)
    }
    apply.current = () => render(shown)

    relayout()
    document.fonts?.ready.then(relayout)
    const resize = new ResizeObserver(relayout)
    resize.observe(stage)
    const visibility = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; render(shown) })
    visibility.observe(track)
    const onVisibility = () => render(shown)

    // Only a width change (rotation, window resize) re-lays the scene out.
    const onResize = () => { if (window.innerWidth !== lastWidth) relayout() }
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    reduced.addEventListener("change", relayout)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
      reduced.removeEventListener("change", relayout)
      document.removeEventListener("visibilitychange", onVisibility)
      resize.disconnect()
      visibility.disconnect()
      cancelAnimationFrame(animating)
      onPainting.current = () => {}
      engine.setState({ sun: shown, open: 0, run: false })
      releaseEngine(lightCanvas)
    }
  }, [])

  useEffect(() => {
    // Theme toggles change the blend and the dusk wash; repaint once.
    const observer = new MutationObserver(() => apply.current())
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  const glowShape = "absolute left-0 top-0 opacity-0 will-change-[transform,opacity]"

  return (
    // id="products": kept so old /#products links still land on this section.
    <section ref={sectionRef} id="products" className="scroll-mt-24 pb-40 lg:pb-[200px]">
      <div ref={trackRef}>
        <div ref={stageRef} className="sticky top-0">
          {/* Painting — fixed in place; a clip-path opens it from the band */}
          <div ref={frameRef} className="relative overflow-hidden bg-[#303834] [clip-path:inset(0)]">
            <div ref={artRef} className="absolute top-0">
              {/* Sized per device and loaded on approach (the hero gets the
                  bandwidth first); the worker reads the same file from the cache. */}
              <ProgressiveImage
                preview="/landing/dusk-river-preview"
                src={DUSK_RIVER_SRC}
                sizes="(min-width: 1180px) 100vw, 230vw"
                blur={RIVER_BLUR}
                loadPreview={loadPreview}
                loadFull={loadFull}
                onPreview={(img) => {
                  painting.current = img
                  onPainting.current(img)
                }}
                onFull={(img) => {
                  painting.current = img
                  onPainting.current(img)
                }}
              />
              <canvas ref={windRef} width={CANVAS_W} height={CANVAS_H} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
              <canvas
                ref={lightRef}
                width={CANVAS_W}
                height={CANVAS_H}
                aria-hidden
                className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 ease-out"
              />
            </div>
          </div>

          {/* Light past the frame — fixed gradients that only move and fade, behind the copy */}
          <div
            ref={glowRef}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-0 opacity-0 transition-opacity duration-700 ease-out"
          >
            <div ref={aboveRef} className="absolute inset-x-0 overflow-hidden">
              <div className={glowShape} style={{ background: haloGradient(SUN_GOLD) }} />
              <div className={glowShape} style={{ background: haloGradient(SUN_EMBER) }} />
              <div
                className="absolute inset-x-0 bottom-0 opacity-0 will-change-[opacity]"
                style={{ height: WASH_PX, background: `linear-gradient(to top, rgb(${rgb(DUSK)}), rgba(${rgb(DUSK)},0))` }}
              />
            </div>
            <div ref={belowRef} className="absolute inset-x-0 overflow-hidden">
              <div className={glowShape} style={{ background: bounceGradient(BOUNCE_GOLD) }} />
              <div className={glowShape} style={{ background: bounceGradient(BOUNCE_EMBER) }} />
              <div
                className="absolute inset-x-0 top-0 opacity-0 will-change-[opacity]"
                style={{ height: WASH_PX, background: `linear-gradient(to bottom, rgb(${rgb(DUSK)}), rgba(${rgb(DUSK)},0))` }}
              />
            </div>
          </div>

          {/* Open layout: headline slot left, pitch + CTA right (the hero's grid) */}
          <div className="relative px-5 md:px-12">
            <div className="mx-auto mt-10 grid max-w-[1280px] gap-7 lg:mt-[68px] lg:grid-cols-12 lg:gap-10">
              {/* Invisible twin that reserves the headline's open-state box */}
              <div ref={slotRef} aria-hidden className={`invisible font-medium lg:col-span-8 ${TITLE_SIZE.lg}`}>
                Technology that gives
                <br />
                back to the world.
              </div>
              <div ref={asideRef} className="invisible lg:col-span-4 lg:pt-2">
                <p className={`max-w-[40ch] ${BODY}`}>
                  Good technology should give more than it takes. We favour lean systems that use only the compute
                  they need, and we share what we learn so others can build on it.
                </p>
                <Link
                  href="/products"
                  className="group mt-6 inline-flex items-center gap-1.5 rounded-full bg-gray-900 py-2.5 pl-5 pr-4 text-sm font-semibold
                             text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.03] active:scale-95
                             dark:bg-white dark:text-gray-900 dark:shadow-none"
                >
                  Explore our products
                  <ArrowRightIcon className="h-4 w-4 opacity-70 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </div>
            </div>
          </div>

          {/* The headline itself, flown between the band and its slot */}
          <h2
            ref={titleRef}
            className="pointer-events-none absolute left-0 top-0 origin-top-left whitespace-nowrap font-medium text-white
                       will-change-transform [--title-fg:#111827] dark:[--title-fg:#ffffff]"
          >
            Technology that gives
            <br />
            back to the world.
          </h2>
        </div>
      </div>
    </section>
  )
}
