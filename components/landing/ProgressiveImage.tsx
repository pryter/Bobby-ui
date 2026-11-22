"use client"

import { useCallback, useRef, useState } from "react"
import Image from "next/image"
import BlurFill from "@/components/landing/BlurFill"

// ─── Progressive image ────────────────────────────────────────────────────────
// A painting in three steps, each fading into the next:
//   1. blur    — its ~150-byte inline preview, there from the first paint;
//   2. preview — a small, heavily compressed copy (~10–25 KB AVIF, WebP
//                fallback) that arrives almost at once and already reads right;
//   3. full    — the responsive, optimized painting, fading in over it once
//                loaded. Normally fetched after the preview is in; for the
//                hero (`priority`) it's in the server HTML at low priority, so
//                it starts with the page instead of waiting for the scripts.
// The hero's preview is sized at least as large as it's shown, so it counts
// as the page's largest paint (browsers discount upscaled images).
// Fills its positioned parent. `loadPreview` / `loadFull` let the page decide
// when each step may start (see lib/heroGate), so bandwidth goes where the
// reader is looking first.

type Props = {
  preview: string // public path without extension; `${preview}.avif` and `.webp` exist
  src: string // the full painting (served through next/image)
  sizes: string
  blur: string // inline data URL
  alt?: string
  className?: string // object-fit / object-position, applied to both images
  priority?: boolean // the hero: preview at high priority, in the server HTML
  loadPreview?: boolean
  loadFull?: boolean
  onPreview?: (img: HTMLImageElement) => void
  onFull?: (img: HTMLImageElement) => void
}

export default function ProgressiveImage({
  preview,
  src,
  sizes,
  blur,
  alt = "",
  className = "object-cover",
  priority = false,
  loadPreview = true,
  loadFull = true,
  onPreview,
  onFull,
}: Props) {
  const [previewIn, setPreviewIn] = useState(false)
  const [fullIn, setFullIn] = useState(false)
  const previewSeen = useRef(false)
  const fullSeen = useRef(false)
  const callbacks = useRef({ onPreview, onFull })
  callbacks.current = { onPreview, onFull }

  const previewLoaded = useCallback((img: HTMLImageElement | null, failed = false) => {
    if (!img || previewSeen.current) return
    previewSeen.current = true
    setPreviewIn(true)
    if (!failed) callbacks.current.onPreview?.(img)
  }, [])

  const fullLoaded = useCallback((img: HTMLImageElement | null) => {
    if (!img || fullSeen.current) return
    fullSeen.current = true
    setFullIn(true)
    callbacks.current.onFull?.(img)
  }, [])

  return (
    <>
      <BlurFill src={blur} />

      {loadPreview && (
        <picture>
          <source type="image/avif" srcSet={`${preview}.avif`} />
          {/* eslint-disable-next-line @next/next/no-img-element -- a pre-sized ~15 KB preview; next/image would only re-encode it */}
          <img
            src={`${preview}.webp`}
            alt=""
            aria-hidden
            decoding="async"
            fetchPriority={priority ? "high" : "auto"}
            // Always visible: until it loads it's simply transparent over the
            // blur, and it must show the moment it arrives, scripts or not.
            className={`absolute inset-0 h-full w-full ${className}`}
            // Already loaded before hydration (server-rendered hero): no load event will come.
            ref={(el) => { if (el?.complete && el.naturalWidth) previewLoaded(el) }}
            onLoad={(e) => previewLoaded(e.currentTarget)}
            onError={(e) => previewLoaded(e.currentTarget, true)}
          />
        </picture>
      )}

      {loadFull && (priority || previewIn) && (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          decoding="async"
          loading={priority ? "eager" : undefined}
          fetchPriority={priority ? "low" : undefined}
          className={`transition-opacity duration-700 ease-out ${fullIn ? "opacity-100" : "opacity-0"} ${className}`}
          onLoad={(e) => fullLoaded(e.currentTarget)}
          onError={(e) => fullLoaded(e.currentTarget)}
        />
      )}
    </>
  )
}
