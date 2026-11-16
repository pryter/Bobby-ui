"use client"

import { useRef } from "react"
import Image from "next/image"
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { ArrowUpRightIcon } from "@heroicons/react/20/solid"
import { CONTAINER, Eyebrow, GRAIN, SECTION, SectionTitle, rise } from "@/components/landing/primitives"
import { UCELOT_URL } from "@/lib/products"

// ─── Closing CTA ──────────────────────────────────────────────────────────────
// Sky banner, copy left-aligned like every other section. Until dedicated art
// lands, the sky is drawn in CSS: a blue gradient with paper grain and two banks
// of cream cumulus along the bottom that drift apart as you scroll. Set
// CTA_IMAGE (e.g. "/landing/cta-sky.webp") to swap in real art.

const CTA_IMAGE: string | null = null

// [left %, bottom %, width as % of banner width] — wide, heavily overlapping
// puffs with soft rims merge into one bumpy cumulus silhouette.
const CLOUDS_LEFT = [[-6, -18, 16], [3, -12, 12], [10, -20, 13], [17, -26, 11], [-2, -4, 9], [7, -2, 8]]
const CLOUDS_RIGHT = [
  [56, -26, 12], [62, -16, 12], [69, -8, 13], [76, -2, 12], [83, -6, 14], [90, 2, 13], [96, -10, 12],
  [72, 6, 9], [80, 9, 10], [88, 12, 9], [64, -30, 14], [78, -24, 16], [92, -22, 14],
]

function CloudBank({ puffs }: { puffs: number[][] }) {
  return (
    <>
      {puffs.map(([left, bottom, size], i) => (
        <span
          key={i}
          className="absolute"
          style={{
            aspectRatio: "5 / 4",
            borderRadius: "50%",
            left: `${left}%`,
            bottom: `${bottom}%`,
            // % of the banner on wide screens, with a floor so phones still get fluffy banks
            width: `max(${size}%, ${size * 8}px)`,
            // Flat cream body, slightly warmer toward the rim, soft edge — no
            // centre highlight, so the puffs merge instead of reading as balls.
            background:
              "radial-gradient(closest-side, rgba(255,246,228,1) 0%, rgba(255,243,222,1) 70%, rgba(250,234,206,0.9) 86%, rgba(250,234,206,0) 100%)",
          }}
        />
      ))}
    </>
  )
}

export default function ClosingCta() {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const leftX = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["3%", "-3%"])
  const rightX = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-3%", "3%"])

  return (
    <section className={`${SECTION} pb-16 md:pb-24`}>
      <div ref={ref} className={`${CONTAINER} relative isolate overflow-hidden rounded-2xl sm:rounded-[20px]`}>
        {CTA_IMAGE ? (
          <Image src={CTA_IMAGE} alt="" fill sizes="(min-width: 1376px) 1280px, 100vw" className="object-cover" />
        ) : (
          <>
            <div
              aria-hidden
              className="absolute inset-0"
              style={{ background: "linear-gradient(180deg, #2a68ad 0%, #4c8fcb 48%, #93c4e6 100%)" }}
            />
            <div aria-hidden className="absolute inset-0 opacity-50 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
            <motion.div aria-hidden style={{ x: leftX }} className="absolute inset-0">
              <CloudBank puffs={CLOUDS_LEFT} />
            </motion.div>
            <motion.div aria-hidden style={{ x: rightX }} className="absolute inset-0">
              <CloudBank puffs={CLOUDS_RIGHT} />
            </motion.div>
            <div aria-hidden className="absolute inset-0 opacity-30 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
          </>
        )}

        <motion.div
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, margin: "-10% 0px -10% 0px" }}
          transition={{ staggerChildren: 0.08 }}
          className="relative z-10 px-6 pb-28 pt-12 sm:px-10 sm:pb-32 sm:pt-14 lg:px-14 lg:pb-36 lg:pt-16"
        >
          <motion.div variants={rise(24)}>
            <Eyebrow className="text-white/75">Get started</Eyebrow>
            <SectionTitle className="text-white">
              Try it on
              <br />
              your own code.
            </SectionTitle>
          </motion.div>
          <motion.p variants={rise(24)} className="mt-5 max-w-[44ch] text-[15px] leading-relaxed text-white/85 sm:text-base">
            Ucelot is where most of our research ends up. It reads your repositories and documents, and shows where every
            answer came from.
          </motion.p>
          <motion.div variants={rise(24)} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href={UCELOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white py-2.5 pl-5 pr-4 text-sm font-semibold text-gray-900
                         shadow-lg shadow-black/10 transition-transform hover:scale-[1.03] active:scale-95"
            >
              Try Ucelot
              <ArrowUpRightIcon aria-hidden className="h-4 w-4 opacity-70" />
            </a>
            <a href="/docs" className="text-sm font-semibold text-white/90 underline decoration-white/40 underline-offset-4 hover:text-white">
              Read the docs
            </a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
