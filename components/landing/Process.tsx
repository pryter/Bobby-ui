"use client"

import { motion } from "framer-motion"
import { CONTAINER, Eyebrow, SECTION, SectionTitle, rise } from "@/components/landing/primitives"

// ─── How we work ──────────────────────────────────────────────────────────────
// Four steps as plain text columns — number, title, one line — and nothing
// else: no imagery, no rules, just spacing. Four across on desktop, two on
// tablets, stacked on phones; the steps fade up one after another — from md
// up only. On phones the section follows straight on from the pinned river
// scene, so it is simply there as the scene releases (no fly-in).

// Overrides the reveal's inline opacity/transform below md.
const STILL_ON_PHONES = "max-md:!opacity-100 max-md:![transform:none]"

const STEPS = [
  { title: "Question", line: "Start from something people struggle to find or answer." },
  { title: "Research", line: "Test ideas against real code and real documents." },
  { title: "Build", line: "Turn what holds up into tools like Ucelot." },
  { title: "Refine", line: "Measure, learn, and keep improving." },
]

export default function Process() {
  return (
    <section id="process" className={`${SECTION} pb-24 md:pb-32 lg:pb-[220px]`}>
      <motion.div
        className={CONTAINER}
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, margin: "-15% 0px -15% 0px" }}
        transition={{ staggerChildren: 0.08 }}
      >
        <motion.div variants={rise(32)} className={`mb-12 md:mb-16 ${STILL_ON_PHONES}`}>
          <Eyebrow>How we work</Eyebrow>
          <SectionTitle>
            A clear path from
            <br />
            question to product.
          </SectionTitle>
        </motion.div>

        <ol className="grid gap-10 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-14 lg:grid-cols-4 lg:gap-x-12">
          {STEPS.map((s, i) => (
            <motion.li key={s.title} variants={rise(24)} className={STILL_ON_PHONES}>
              {/* The list already numbers the steps for assistive tech */}
              <span aria-hidden className="block font-mono text-sm text-gray-400 dark:text-gray-500">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-xl font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-2 max-w-[28ch] text-[15px] leading-6 text-gray-500 dark:text-gray-400">{s.line}</p>
            </motion.li>
          ))}
        </ol>
      </motion.div>
    </section>
  )
}
