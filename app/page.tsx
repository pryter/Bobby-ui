"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import Image from "next/image"
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion"
import { ArrowUpRightIcon } from "@heroicons/react/20/solid"
import { useTheme } from "@/lib/useTheme"
import Navbar from "@/components/Navbar"
import SiteFooter from "@/components/SiteFooter"
import Research from "@/components/landing/Research"
import SelectedWork from "@/components/landing/SelectedWork"
import Process from "@/components/landing/Process"
import About from "@/components/landing/About"
import ClosingCta from "@/components/landing/ClosingCta"
import { UCELOT_URL } from "@/lib/products"

const EASE = [0.22, 1, 0.36, 1] as const

const HEADLINE = ["Research in intelligence.", "Built into real products."]

// ─── Hero ─────────────────────────────────────────────────────────────────────
// Framed landscape card (the nav stays hidden until the hero has scrolled
// away, so the card is framed by the same gutter on top as at the sides), then
// a two-column row: headline left, short pitch + CTA right. Hairline rails
// mark the container edges and fade out below the fold.

function Hero({ sectionRef: ref }: { sectionRef: RefObject<HTMLElement | null> }) {
  const reduce = useReducedMotion()

  // Parallax, mapped over the stretch where the card is still on screen (~0–0.7):
  //  • the landscape lags the page (drifts down in its frame) and pushes in
  //    from the top edge, so the card reads as a window onto a far scene;
  //  • the headline row moves slightly faster than the page, separating layers.
  // The image box overhangs the card top by 8% — the most we can hide before
  // the sun gets clipped — and the drift never exceeds that overhang.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] })
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  const imgY     = useTransform(progress, [0, 0.7], reduce ? ["0%", "0%"] : ["0%", "7.4%"])
  const imgScale = useTransform(progress, [0, 0.7], reduce ? [1, 1] : [1, 1.15])
  const textY    = useTransform(progress, [0, 0.7], reduce ? [0, 0] : [0, -32])

  return (
    <section ref={ref} className="relative px-5 pb-24 pt-5 md:px-12 md:pb-32 md:pt-12">
      {/* Frame rails */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 inset-x-12 hidden md:block">
        <div className="mx-auto h-full max-w-[1280px] border-x border-gray-200/80 dark:border-white/[0.07]
                        [mask-image:linear-gradient(to_bottom,black_75%,transparent)]" />
      </div>

      <div className="relative mx-auto max-w-[1280px]">
        {/* Landscape card */}
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.975 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: EASE }}
          className="relative isolate aspect-[4/5] overflow-hidden rounded-lg bg-primary/30
                     sm:aspect-[16/10] sm:rounded-xl lg:aspect-[2/1]"
        >
          <motion.div
            style={{ y: imgY, scale: imgScale, transformOrigin: "50% 0%" }}
            className="absolute inset-x-0 -top-[8%] bottom-0 will-change-transform"
          >
            <motion.div
              initial={reduce ? false : { scale: 1.08 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.8, ease: EASE }}
              className="absolute inset-0"
            >
              <Image
                src="/landing/hero-landscape.webp"
                alt=""
                fill
                priority
                sizes="(min-width: 1376px) 1280px, 100vw"
                className="object-cover object-[50%_20%]"
              />
            </motion.div>
          </motion.div>
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/[0.06] dark:ring-white/[0.08]" />
        </motion.div>

        {/* Headline + pitch */}
        <motion.div style={{ y: textY }} className="mt-10 grid gap-7 sm:mt-14 lg:mt-16 lg:grid-cols-12 lg:gap-10">
          <h1
            className="text-[clamp(2.25rem,10vw,3rem)] font-bold leading-[1.04] tracking-[-0.035em] text-gray-900
                       sm:text-[clamp(2.75rem,4.6vw,3.875rem)] lg:col-span-8 dark:text-white"
          >
            {HEADLINE.map((line, i) => (
              <span key={line} className="-mb-[0.14em] block overflow-hidden pb-[0.14em]">
                <motion.span
                  className="block"
                  initial={reduce ? false : { y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.9, ease: EASE, delay: 0.35 + i * 0.1 }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}
            className="lg:col-span-4 lg:pt-2"
          >
            <p className="max-w-[40ch] text-[15px] leading-relaxed text-gray-500 sm:text-base dark:text-gray-400">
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
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

// True once the element has scrolled fully above the top `offset` px of the
// viewport — i.e. the reader has passed it. Below it (not reached yet) is false.
function useScrolledPast(ref: RefObject<HTMLElement | null>, offset = 80) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: `-${offset}px 0px 0px 0px` },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref, offset])
  return past
}

export default function LandingPage() {
  const { dark, toggle: toggleTheme } = useTheme()
  const heroRef = useRef<HTMLElement>(null)
  const pastHero = useScrolledPast(heroRef)

  return (
    <div className="bg-white dark:bg-[#0d0d0f] text-gray-900 dark:text-white transition-colors">
      {/* The hero has no nav — it slides in once the hero has scrolled away */}
      <Navbar dark={dark} onToggle={toggleTheme} hidden={!pastHero} />

      <Hero sectionRef={heroRef} />

      {/* ── Research ────────────────────────────────────────────────────────── */}
      <Research />

      {/* ── Selected work (lotus panel) ─────────────────────────────────────── */}
      <SelectedWork />

      {/* ── How we work ─────────────────────────────────────────────────────── */}
      <Process />

      {/* ── About ───────────────────────────────────────────────────────────── */}
      <About />

      {/* ── Closing CTA ─────────────────────────────────────────────────────── */}
      <ClosingCta />

      <SiteFooter />
    </div>
  )
}
