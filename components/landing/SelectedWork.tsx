"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import Image from "next/image"
import { ArrowUpRightIcon } from "@heroicons/react/20/solid"
import { BODY, TITLE_SIZE } from "@/components/landing/primitives"
import { UCELOT_URL } from "@/lib/products"
import {
  CANVAS_H,
  CANVAS_W,
  DUSK_RIVER_RATIO,
  DUSK_RIVER_SRC,
  createLighting,
  createWind,
  smooth,
} from "@/lib/duskRiver"

// ─── Selected work ────────────────────────────────────────────────────────────
// The river panorama as a pinned scroll scene, in two acts:
//
//  1. Open — it starts as the cropped banner (the line in white over the sky).
//     Once the stage pins, the crop opens like a window to the full painting,
//     the headline slides out of the picture to its place below it (turning
//     dark and growing to section-head size), the pitch + CTA fade in beside
//     it, and the wind starts moving the trees, reeds and water.
//  2. Dusk — further scroll walks the sun down to the horizon.
//
// The painting never moves or rescales while it opens; only a clip-path over
// it grows, so the banner reads as a window onto a fixed scene. All per-frame
// work is written straight to the DOM (no React renders while scrolling).
// Reduced motion: no pin, no wind — the open layout with the sun at rest.

const OPEN_SHARE = 0.3 // share of the pinned scroll spent opening; the rest walks the sun
const SCROLL_VH = 1.9 // pinned scroll length, in viewport heights
const CROP_FOCUS = 0.392 // where the closed band sits in the painting (matches the old banner crop)
const BANNER_RATIO = 1432 / 275 // closed band, as designed at 1512px
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

type Geometry = {
  gutter: number // side inset of the closed band
  clipTop: number // closed band offset from the frame top
  clipBottom: number
  start: { x: number; y: number; size: number } // headline inside the band
  end: { x: number; y: number; size: number } // headline in the row below
  top: number // sticky offset that centres the open stage
  distance: number // pinned scroll length (px)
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
  const geo = useRef<Geometry | null>(null)
  const apply = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    const section = sectionRef.current!, track = trackRef.current!, stage = stageRef.current!
    const frame = frameRef.current!, art = artRef.current!, title = titleRef.current!
    const slot = slotRef.current!, aside = asideRef.current!
    const windCanvas = windRef.current!, lightCanvas = lightRef.current!
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")

    // ── Renderers ──────────────────────────────────────────────────────────
    const lightCtx = lightCanvas.getContext("2d")!
    const lightFrame = lightCtx.createImageData(CANVAS_W, CANVAS_H)
    const renderLight = createLighting(CANVAS_W, CANVAS_H)
    let lastSun = -1

    const windCtx = windCanvas.getContext("2d", { willReadFrequently: true })!
    const windFrame = windCtx.createImageData(CANVAS_W, CANVAS_H)
    let renderWind: ReturnType<typeof createWind> | null = null
    let windRequest = 0
    let windTime = 0
    let lastWindFrame: number | null = null
    let inView = false
    let open = 0
    let sun = 0

    const source = new window.Image()
    source.src = DUSK_RIVER_SRC
    source.decode().then(() => {
      windCtx.drawImage(source, 0, 0, CANVAS_W, CANVAS_H)
      const pixels = windCtx.getImageData(0, 0, CANVAS_W, CANVAS_H).data
      windCtx.clearRect(0, 0, CANVAS_W, CANVAS_H)
      renderWind = createWind(CANVAS_W, CANVAS_H, pixels)
      syncWind()
    }).catch(() => {})

    function animateWind(timestamp: number) {
      windRequest = 0
      if (!renderWind) return
      // ~30fps is plenty for wind and halves the cost.
      if (lastWindFrame === null || timestamp - lastWindFrame >= 29) {
        if (lastWindFrame !== null) windTime += Math.min(timestamp - lastWindFrame, 70) / 1000
        lastWindFrame = timestamp
        windFrame.data.set(renderWind(windTime, sun))
        windCtx.putImageData(windFrame, 0, 0)
      }
      windRequest = requestAnimationFrame(animateWind)
    }

    function syncWind() {
      const run = !!renderWind && inView && open > 0.02 && !reduced.matches && !document.hidden
      if (run && !windRequest) windRequest = requestAnimationFrame(animateWind)
      if (!run && windRequest) {
        cancelAnimationFrame(windRequest)
        windRequest = 0
        lastWindFrame = null
      }
    }

    // ── Layout ─────────────────────────────────────────────────────────────
    function measure() {
      const W = stage.clientWidth
      const vh = window.innerHeight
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
      const startX = gutter + Math.max(0, (W - 2 * gutter - 1280) / 2) + pad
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

      geo.current = {
        gutter,
        clipTop,
        clipBottom: openH - clipTop - closedH,
        start: { x: startX, y: startY, size: startSize },
        end: { x: slotBox.left - stageBox.left, y: slotBox.top - stageBox.top, size: endSize },
        top,
        distance,
      }
    }

    // ── Per-frame ──────────────────────────────────────────────────────────
    function render() {
      const g = geo.current
      if (!g) return
      const p = g.distance ? clamp01((g.top - track.getBoundingClientRect().top) / g.distance) : 1
      open = reduced.matches ? 1 : ease(clamp01(p / OPEN_SHARE))
      sun = reduced.matches ? 0 : clamp01((p - OPEN_SHARE) / (1 - OPEN_SHARE))
      const shut = 1 - open

      frame.style.clipPath =
        `inset(${g.clipTop * shut}px ${g.gutter * shut}px ${g.clipBottom * shut}px ${g.gutter * shut}px)`

      // Headline glides out of the band, grows, tightens and darkens on the way.
      const size = lerp(g.start.size, g.end.size, open)
      title.style.transform = `translate3d(${lerp(g.start.x, g.end.x, open)}px, ${lerp(g.start.y, g.end.y, open)}px, 0)`
      title.style.fontSize = `${size}px`
      title.style.lineHeight = String(lerp(1.06, 0.889, open))
      title.style.letterSpacing = `${lerp(-0.03, -0.025, open)}em`
      title.style.color = `color-mix(in srgb, var(--title-fg) ${(smooth(0.35, 0.8, open) * 100).toFixed(1)}%, #fff)`

      const reveal = smooth(0.55, 1, open)
      aside.style.opacity = String(reveal)
      aside.style.transform = `translate3d(0, ${16 * (1 - reveal)}px, 0)`
      aside.style.visibility = reveal > 0.01 ? "visible" : "hidden"

      // The sun fades in with the open painting, then follows the scroll.
      lightCanvas.style.opacity = String(smooth(0.3, 1, open))
      if (open > 0 && Math.abs(sun - lastSun) >= 0.0009) {
        lastSun = sun
        lightFrame.data.set(renderLight(sun))
        lightCtx.putImageData(lightFrame, 0, 0)
      }
      syncWind()
    }

    let pending = 0
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(() => { pending = 0; render() })
    }
    const relayout = () => { measure(); render() }
    apply.current = relayout

    relayout()
    document.fonts?.ready.then(relayout)
    const resize = new ResizeObserver(relayout)
    resize.observe(stage)
    const visibility = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; syncWind() })
    visibility.observe(track)

    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", relayout, { passive: true })
    reduced.addEventListener("change", relayout)
    document.addEventListener("visibilitychange", syncWind)
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", relayout)
      reduced.removeEventListener("change", relayout)
      document.removeEventListener("visibilitychange", syncWind)
      resize.disconnect()
      visibility.disconnect()
      cancelAnimationFrame(pending)
      cancelAnimationFrame(windRequest)
    }
  }, [])

  useEffect(() => {
    // Theme toggles swap --title-fg; nothing to re-measure, just repaint once.
    const observer = new MutationObserver(() => apply.current())
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  return (
    // id="products": the nav, footer and /products redirect all point here.
    <section ref={sectionRef} id="products" className="scroll-mt-24 pb-20 lg:pb-[150px]">
      <div ref={trackRef}>
        <div ref={stageRef} className="sticky top-0">
          {/* Painting — fixed in place; a clip-path opens it from the band */}
          <div ref={frameRef} className="relative overflow-hidden bg-[#303834] [clip-path:inset(0)]">
            <div ref={artRef} className="absolute top-0">
              <Image src={DUSK_RIVER_SRC} alt="" fill sizes="(min-width: 1180px) 100vw, 230vw" className="object-cover" />
              <canvas ref={windRef} width={CANVAS_W} height={CANVAS_H} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
              <canvas ref={lightRef} width={CANVAS_W} height={CANVAS_H} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
            </div>
          </div>

          {/* Open layout: headline slot left, pitch + CTA right (the hero's grid) */}
          <div className="px-5 md:px-12">
            <div className="mx-auto mt-10 grid max-w-[1280px] gap-7 lg:mt-[68px] lg:grid-cols-12 lg:gap-10">
              {/* Invisible twin that reserves the headline's open-state box */}
              <div ref={slotRef} aria-hidden className={`invisible font-bold lg:col-span-8 ${TITLE_SIZE.lg}`}>
                Turning research into
                <br />
                real-world tools.
              </div>
              <div ref={asideRef} className="invisible lg:col-span-4 lg:pt-2">
                <p className={`max-w-[40ch] ${BODY}`}>
                  We&apos;re exploring how machines understand and reason over knowledge, and turning what we
                  learn into tools like Ucelot.
                </p>
                <a
                  href={UCELOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-gray-900 py-2.5 pl-5 pr-4 text-sm font-semibold
                             text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.03] active:scale-95
                             dark:bg-white dark:text-gray-900 dark:shadow-none"
                >
                  Try Ucelot
                  <ArrowUpRightIcon className="h-4 w-4 opacity-70" aria-hidden />
                </a>
              </div>
            </div>
          </div>

          {/* The headline itself, flown between the band and its slot */}
          <h2
            ref={titleRef}
            className="pointer-events-none absolute left-0 top-0 origin-top-left whitespace-nowrap font-bold text-white
                       will-change-transform [--title-fg:#111827] dark:[--title-fg:#ffffff]"
          >
            Turning research into
            <br />
            real-world tools.
          </h2>
        </div>
      </div>
    </section>
  )
}
