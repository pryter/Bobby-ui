"use client"

import { useEffect, useState } from "react"

// Loading order for the landing paintings, so the hero always has the network
// first:
//   1. the hero's light preview (tiny, high priority)
//   2. "preview" — the river/folio previews may start, alongside the full hero
//   3. "full"    — the hero's full painting is in; the river/folio full
//                  paintings may start
// Each stage also opens after a timeout, so a stalled request never holds the
// rest of the page back.

export type HeroStage = "preview" | "full"

const GIVE_UP_MS: Record<HeroStage, number> = { preview: 3000, full: 6000 }

const done: Record<HeroStage, boolean> = { preview: false, full: false }
const listeners: Record<HeroStage, Set<() => void>> = { preview: new Set(), full: new Set() }

/** Called by the hero as its preview / full painting loads (or fails). */
export function markHero(stage: HeroStage) {
  if (stage === "full") markHero("preview")
  if (done[stage]) return
  done[stage] = true
  listeners[stage].forEach((fn) => fn())
  listeners[stage].clear()
}

/** True once the hero has reached `stage`. */
export function useHeroStage(stage: HeroStage) {
  const [reached, setReached] = useState(done[stage])
  useEffect(() => {
    if (done[stage]) {
      setReached(true)
      return
    }
    const fn = () => setReached(true)
    listeners[stage].add(fn)
    const timer = setTimeout(() => markHero(stage), GIVE_UP_MS[stage])
    return () => {
      listeners[stage].delete(fn)
      clearTimeout(timer)
    }
  }, [stage])
  return reached
}
