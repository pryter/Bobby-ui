"use client"

import Image from "next/image"
import { motion } from "framer-motion"
import { ArrowRightIcon } from "@heroicons/react/20/solid"
import { BODY, Eyebrow, SectionTitle, rise } from "@/components/landing/primitives"

// ─── About ────────────────────────────────────────────────────────────────────
// A still life bleeding off the left edge of the window (about 53% of its
// width), copy to its right, hung 64px below the painting's top edge. On
// phones and tablets the painting runs full width with the copy underneath.

export default function About() {
  return (
    <section id="about" className="pb-24 md:pb-32 lg:pb-[203px]">
      <motion.div
        className="grid gap-10 md:gap-14 lg:grid-cols-[802fr_710fr] lg:items-start lg:gap-0"
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, margin: "-15% 0px -15% 0px" }}
        transition={{ staggerChildren: 0.1 }}
      >
        <motion.div variants={rise(32)} className="relative aspect-[1586/992] overflow-hidden bg-[#8a5a32]">
          <Image
            src="/landing/about-study.webp"
            alt=""
            fill
            sizes="(min-width: 1024px) 53vw, 100vw"
            className="object-cover"
          />
        </motion.div>

        <motion.div variants={rise(32)} className="px-5 md:px-12 lg:pl-16 lg:pt-16 xl:pl-36">
          <Eyebrow>About us</Eyebrow>
          <SectionTitle size="md">
            A small lab
            <br />
            with a big focus.
          </SectionTitle>
          <p className={`mt-6 max-w-[42ch] ${BODY}`}>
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
