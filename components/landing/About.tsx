"use client"

import { useRef } from "react"
import Image from "next/image"
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { ArrowRightIcon } from "@heroicons/react/20/solid"
import { CONTAINER, Eyebrow, GRAIN, SECTION, SectionTitle, rise } from "@/components/landing/primitives"

// ─── About ────────────────────────────────────────────────────────────────────
// Art left, copy right. Until a dedicated illustration lands, the art panel is
// drawn in CSS: raked-sand ripples in warm terracotta with paper grain. Set
// ABOUT_IMAGE (e.g. "/landing/about.webp") to swap in real art.

const ABOUT_IMAGE: string | null = null

function SandRipples() {
  return (
    <div
      className="absolute inset-0"
      style={{
        background: [
          "radial-gradient(ellipse 55% 42% at 50% 60%, rgba(255,226,196,0.5), rgba(255,226,196,0) 72%)",
          "repeating-radial-gradient(ellipse 150% 78% at 50% 60%, rgba(120,46,24,0.2) 0 1.5px, rgba(255,236,214,0.14) 2.5px 4px, transparent 5px 19px)",
          "linear-gradient(180deg, #eba882 0%, #df8b63 42%, #c76a48 100%)",
        ].join(","),
      }}
    >
      <div className="absolute inset-0 opacity-40 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </div>
  )
}

export default function About() {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const artY = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-6%", "6%"])

  return (
    <section id="about" className={`${SECTION} pb-24 md:pb-32`}>
      <motion.div
        className={`${CONTAINER} grid items-center gap-10 lg:grid-cols-12 lg:gap-16`}
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, margin: "-15% 0px -15% 0px" }}
        transition={{ staggerChildren: 0.1 }}
      >
        <motion.div
          ref={ref}
          variants={rise(32)}
          className="relative isolate aspect-[4/3] overflow-hidden rounded-2xl sm:rounded-[20px] lg:col-span-7 lg:aspect-[16/10]"
        >
          {/* Overhangs 8% top and bottom so the drift never shows an edge */}
          <motion.div style={{ y: artY }} className="absolute inset-x-0 -inset-y-[8%]">
            {ABOUT_IMAGE ? (
              <Image src={ABOUT_IMAGE} alt="" fill sizes="(min-width: 1376px) 720px, (min-width: 1024px) 55vw, 100vw" className="object-cover" />
            ) : (
              <SandRipples />
            )}
          </motion.div>
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/[0.06] dark:ring-white/[0.08]" />
        </motion.div>

        <motion.div variants={rise(32)} className="lg:col-span-5">
          <Eyebrow>About us</Eyebrow>
          <SectionTitle>
            A small lab
            <br />
            with a big focus.
          </SectionTitle>
          <p className="mt-6 max-w-[42ch] text-[15px] leading-relaxed text-gray-500 dark:text-gray-400 sm:text-base">
            We&apos;re a small team of engineers and researchers who care about craft, clarity, and work that lasts.
          </p>
          <a
            href="/docs/introduction"
            className="group mt-8 inline-flex items-center gap-1.5 rounded-full bg-gray-900 py-2.5 pl-5 pr-4 text-sm font-semibold
                       text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.03] active:scale-95
                       dark:bg-white dark:text-gray-900 dark:shadow-none"
          >
            Our story
            <ArrowRightIcon aria-hidden className="h-4 w-4 opacity-70 transition-transform group-hover:translate-x-0.5" />
          </a>
        </motion.div>
      </motion.div>
    </section>
  )
}
