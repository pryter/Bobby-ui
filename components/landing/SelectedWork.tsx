"use client"

import { useRef } from "react"
import Image from "next/image"
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion"
import { ArrowRightIcon } from "@heroicons/react/20/solid"
import { rise } from "@/components/landing/primitives"

// ─── Selected work ────────────────────────────────────────────────────────────
// Green panel that bridges the research cards and the products carousel: copy
// top-left, link top-right, and a lotus growing up from the bottom edge.
//
// Two layers, both full-frame art (lotus-bg.png, lotus.png with alpha):
//  • background — drifts slowly inside the frame (window parallax);
//  • lotus — rises from below the edge and settles as the panel reaches the
//    middle of the viewport, then keeps lifting slightly faster than the page.
// On desktop the lotus layer matches the panel's own 697:321 ratio; on smaller
// screens the panel gets taller and the layer is widened so the flower stays big.

export default function SelectedWork() {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  // 0 = panel top enters the bottom of the viewport, 0.5 ≈ panel centred, 1 = gone.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 })
  const bgY = useTransform(progress, [0, 1], reduce ? ["0%", "0%"] : ["-6%", "6%"])
  const lotusY = useTransform(progress, [0, 0.5, 1], reduce ? ["0%", "0%", "0%"] : ["26%", "0%", "-6%"])
  const lotusScale = useTransform(progress, [0, 0.5], reduce ? [1, 1] : [0.92, 1])

  return (
    // id="products": the nav, footer and /products redirect all point here now that
    // the products carousel is gone; the link below opens the flagship's page.
    <section id="products" className="scroll-mt-24 px-5 pb-24 md:px-12 md:pb-32">
      <div
        ref={ref}
        className="relative isolate mx-auto aspect-[4/5] max-w-[1280px] overflow-hidden rounded-2xl bg-[#1d4a3a]
                   sm:aspect-[4/3] sm:rounded-[20px] lg:aspect-[697/321]"
      >
        {/* Background — overhangs 8% top and bottom so the drift never shows an edge */}
        <motion.div style={{ y: bgY }} className="absolute inset-x-0 -inset-y-[8%]">
          <Image src="/landing/lotus-bg.png" alt="" fill sizes="(min-width: 1376px) 1280px, 100vw" className="object-cover" />
        </motion.div>

        {/* Lotus — anchored to the bottom edge, widened below lg so the flower stays large */}
        <div className="absolute bottom-0 -left-1/2 aspect-[697/321] w-[200%] sm:-left-[15%] sm:w-[130%] lg:left-0 lg:w-full">
          <motion.div
            style={{ y: lotusY, scale: lotusScale, transformOrigin: "50% 100%" }}
            className="absolute inset-0 will-change-transform"
          >
            <Image
              src="/landing/lotus.png"
              alt=""
              fill
              sizes="(min-width: 1376px) 1280px, (min-width: 1024px) 100vw, (min-width: 640px) 130vw, 200vw"
              className="object-contain object-bottom"
            />
          </motion.div>
        </div>

        {/* Copy */}
        <motion.div
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, margin: "-15% 0px -15% 0px" }}
          transition={{ staggerChildren: 0.08 }}
          className="relative z-10 flex flex-col gap-5 p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:p-12 xl:p-14"
        >
          <motion.div variants={rise(24)}>
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-white/75 sm:text-[13px]">
              Selected work
            </p>
            <h2 className="text-[clamp(2rem,3.9vw,3.25rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
              Turning research into
              <br />
              real-world tools.
            </h2>
          </motion.div>
          <motion.a
            variants={rise(24)}
            href="/products/ucelot"
            className="group inline-flex items-center gap-2 self-start text-sm font-semibold text-white/90 transition-colors
                       hover:text-white sm:text-[15px] lg:self-center"
          >
            Explore Ucelot
            <ArrowRightIcon aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </motion.a>
        </motion.div>

        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/[0.06] dark:ring-white/[0.08]" />
      </div>
    </section>
  )
}
