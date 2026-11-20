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
import { BODY } from "@/components/landing/primitives"
import { UCELOT_URL } from "@/lib/products"

const EASE = [0.22, 1, 0.36, 1] as const

const HEADLINE = ["Research in intelligence.", "Built into real products."]

// ─── Hero ─────────────────────────────────────────────────────────────────────
// A full-bleed landscape band (the nav stays hidden until the hero has scrolled
// away, so the band sits under open white space), then a two-column row on the
// 1280px text column: headline left, short pitch + CTA right.

function Hero({ sectionRef: ref }: { sectionRef: RefObject<HTMLElement | null> }) {
  const reduce = useReducedMotion()

  // Parallax, mapped over the stretch where the band is still on screen (~0–0.7):
  //  • the landscape lags the page (drifts down in its frame) while pushing in,
  //    scaled from its bottom edge so its top always covers the band — the
  //    framing at rest is exactly the composed one;
  //  • the headline row moves slightly faster than the page, separating layers.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] })
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  const imgY     = useTransform(progress, [0, 0.7], reduce ? ["0%", "0%"] : ["0%", "7.4%"])
  const imgScale = useTransform(progress, [0, 0.7], reduce ? [1, 1] : [1, 1.15])
  const textY    = useTransform(progress, [0, 0.7], reduce ? [0, 0] : [0, -32])

  return (
    <section ref={ref} className="relative pb-24 pt-16 md:pb-32 md:pt-20 lg:pb-[124px] lg:pt-[105px]">
      {/* Landscape band */}
      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.1, ease: EASE }}
        className="relative isolate aspect-[4/3] overflow-hidden bg-primary/30 sm:aspect-[16/9] md:aspect-[2/1] lg:aspect-[1512/544]"
      >
        <motion.div
          style={{ y: imgY, scale: imgScale, transformOrigin: "50% 100%" }}
          className="absolute inset-0 will-change-transform"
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
              sizes="100vw"
              className="object-cover object-[45%_50%] lg:object-[85%_50%]"
            />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Headline + pitch */}
      <div className="px-5 md:px-12">
        <motion.div
          style={{ y: textY }}
          className="mx-auto mt-10 grid max-w-[1280px] gap-7 sm:mt-14 lg:mt-20 lg:grid-cols-12 lg:gap-10"
        >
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

      {/* ── Selected work (river banner) ───────────────────────────────────── */}
      <SelectedWork />

      {/* ── How we work ─────────────────────────────────────────────────────── */}
      <Process />

      {/* ── About ───────────────────────────────────────────────────────────── */}
      <About />

      <SiteFooter />
    </div>
  )
}
