"use client"

import { motion } from "framer-motion"
import { ArrowUpRightIcon } from "@heroicons/react/20/solid"
import { CONTAINER, Eyebrow, SECTION, SectionTitle, rise } from "@/components/landing/primitives"

// ─── Research ─────────────────────────────────────────────────────────────────
// Pure typography, set as an editorial index rather than columns (so it never
// echoes the numbered "How we work" columns below): three full-width rows
// between hairlines, each a large one-line title (kept a step below the
// section heading so the hierarchy reads right) with its description
// beside it and a round arrow at the far end. Hovering a row nudges the title
// and fills the arrow. On phones the rows stack title-over-line.

const AREAS = [
  { slug: "intelligence", title: "Machine Intelligence", line: "Working out what you mean, however you phrase it." },
  { slug: "rag", title: "Grounded Retrieval", line: "Answers from your own code and docs, with sources." },
  { slug: "integration", title: "Workflow Integration", line: "Fitting into the tools and workflows you already use." },
]

export default function Research() {
  return (
    <section id="research" className={`scroll-mt-24 ${SECTION} pb-24 md:pb-32`}>
      <motion.div
        className={`${CONTAINER} border-t border-gray-200/80 pt-12 dark:border-white/[0.08] md:pt-16`}
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, margin: "-15% 0px -15% 0px" }}
        transition={{ staggerChildren: 0.08, delayChildren: 0.05 }}
      >
        <motion.div variants={rise(32)} className="mb-12 md:mb-16">
          <Eyebrow>Research focus</Eyebrow>
          <SectionTitle>
            From your question
            <br />
            to an answer you can trust.
          </SectionTitle>
        </motion.div>

        <ul className="border-t border-gray-200 dark:border-white/10">
          {AREAS.map((a) => (
            <motion.li key={a.slug} variants={rise(24)} className="border-b border-gray-200 dark:border-white/10">
              <a
                href={`/docs/research/${a.slug}`}
                className="group grid items-center gap-2.5 py-7 md:grid-cols-12 md:gap-10 md:py-8 lg:py-9"
              >
                {/* Stays a step below the section title (SectionTitle tops out at 3.25rem) */}
                <h3
                  className="text-[clamp(1.5rem,2.6vw,2.25rem)] font-medium leading-[1.1] tracking-[-0.025em]
                             transition-transform duration-500 ease-out group-hover:translate-x-2 md:col-span-7"
                >
                  {a.title}
                </h3>
                <p className="max-w-[34ch] text-[15px] leading-relaxed text-gray-500 dark:text-gray-400 sm:text-base md:col-span-4">
                  {a.line}
                </p>
                <span
                  aria-hidden
                  className="hidden h-11 w-11 items-center justify-center justify-self-end rounded-full border border-gray-300
                             text-gray-900 transition-colors duration-300 group-hover:border-gray-900 group-hover:bg-gray-900
                             group-hover:text-white dark:border-white/20 dark:text-white dark:group-hover:border-white
                             dark:group-hover:bg-white dark:group-hover:text-gray-900 md:col-span-1 md:flex"
                >
                  <ArrowUpRightIcon className="h-5 w-5 transition-transform duration-300 group-hover:rotate-45" />
                </span>
              </a>
            </motion.li>
          ))}
        </ul>
      </motion.div>
    </section>
  )
}
