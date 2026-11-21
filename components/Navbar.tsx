"use client"

import { createContext, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRightIcon } from "@heroicons/react/20/solid"
import { UCELOT_URL } from "@/lib/products"

// ─── Navbar ───────────────────────────────────────────────────────────────────
// Minimal, text only: the wordmark on the left, plain text links on the right
// (theme switch and the Ucelot link included), aligned to the 1280px column.
//
//  • Transparent at the top of the page; once you scroll it gets the page
//    colour (slightly translucent, blurred) and a hairline so text stays legible.
//  • Slides away while you scroll down and comes back as soon as you scroll up,
//    so it never sits over the content you're reading (or a pinned scene).
//  • Phones: wordmark + "Menu". The menu is a full-height sheet under the bar:
//    large text rows between hairlines (fading in one after another), the
//    Ucelot button and the theme switch at the bottom; the page doesn't
//    scroll behind it, and it closes on a link, "Close", Escape or widening.

export const NAV_LINKS: { label: string; href: string }[] = [
  { label: "Research", href: "/#research" },
  { label: "Products", href: "/#products" },
  { label: "Docs", href: "/docs" },
  { label: "FAQ", href: "/docs/faq" },
]

// Bobby mark — same path as the landing hero tile
const BobbyMark = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 106 102" xmlns="http://www.w3.org/2000/svg">
    <path
      fill="currentColor"
      d="M 95.59375 67.023438 L 95.609375 17.179688 C 95.610001 12.229996 91.550003 8.239998 86.589996 8.339996 C 81.720001 8.43 77.919998 12.610001 77.919998 17.470001 L 77.921875 32.132813 C 77.919998 36.360001 74.559998 39.91 70.330002 39.950001 L 68.539063 39.84375 C 64.690002 39.32 61.84 35.979996 61.84 32.089996 L 61.84375 18.078125 C 61.84 14.139999 59.560001 10.470001 55.919998 8.959999 C 52.259998 7.440002 49.66 9.010002 47.189999 10.520004 C 44.529999 12.129997 36.509998 16.379997 36.509998 16.379997 L 36.03125 16.640625 L 35.546875 16.382813 C 35.549999 16.379997 27.440001 12.099998 25.32 10.770004 C 22.82 9.199997 20.280001 7.440002 16.540001 8.870003 C 12.78 10.309998 10.39 14.050003 10.39 18.089996 L 10.390625 67.023438 C 10.84 79.970001 21.459999 90.339996 34.509998 90.339996 L 71.492188 90.34375 C 84.540001 90.339996 95.160004 79.970001 95.59375 67.023438 Z M 23.25 40.460938 C 21.219999 39.689999 19.780001 37.729996 19.780001 35.419998 C 19.780001 33.110001 21.219999 31.150002 23.25 30.370003 C 23.860001 30.129997 24.52 30 25.200001 30 C 26.26 30 27.24 30.309998 28.08 30.839996 C 29.6 31.800003 30.610001 33.490005 30.610001 35.419998 C 30.610001 37.349998 29.6 39.049999 28.08 40 C 27.24 40.529999 26.26 40.830002 25.200001 40.830002 C 24.52 40.830002 23.860001 40.700001 23.25 40.460938 Z M 44.15625 39.609375 C 42.939999 38.619999 42.169998 37.110001 42.169998 35.419998 C 42.169998 33.729996 42.939999 32.220001 44.16 31.229996 C 45.09 30.459999 46.279999 30 47.580002 30 C 49.07 30 50.41 30.599998 51.389999 31.57 C 52.389999 32.559998 53 33.919998 53 35.419998 C 53 36.93 52.389999 38.279999 51.389999 39.259998 C 50.41 40.240002 49.07 40.830002 47.580002 40.830002 C 46.279999 40.830002 45.09 40.369999 44.15625 39.609375 Z M 34.507813 81.492188 C 26.360001 81.489998 19.68 75.07 19.26 67.019997 L 29.6875 67.023438 L 29.6875 60.148438 C 29.690001 58.169998 31.290001 56.57 33.27 56.57 L 42.1875 56.570313 C 44.169998 56.57 45.77 58.169998 45.77 60.150002 L 45.773438 67.023438 L 58.632813 67.023438 L 58.632813 60.148438 C 58.630001 58.169998 60.23 56.57 62.209999 56.57 L 71.132813 56.570313 C 73.110001 56.57 74.709999 58.169998 74.709999 60.150002 L 74.710938 67.023438 L 86.742188 67.023438 C 86.32 75.07 79.639999 81.489998 71.489998 81.489998 Z"
    />
  </svg>
)
// Kept for the products deep-dive (StepTimeline), which flags when its timeline
// pill sits in the nav row on phones. The text nav already leaves the middle of
// the row free (wordmark · pill · Menu), so it needs no change in that state.
export const DeepDiveNavContext = createContext<{
  compact: boolean
  setCompact: (v: boolean) => void
}>({
  compact: false,
  setCompact: () => {},
})

const MENU_ITEM = {
  hidden: { opacity: 0, y: 10 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } },
}

const LINK = "text-gray-500 font-regular text-sm transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"

// `hidden` lets a page keep the nav out of the way for a while; an open menu
// always stays visible.
export default function Navbar({
  dark,
  onToggle,
  hidden = false,
}: {
  dark: boolean
  onToggle: () => void
  hidden?: boolean
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [tucked, setTucked] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const delta = y - lastY.current
      setScrolled(y > 8)
      // Small dead-zone so trackpad jitter doesn't make it flicker.
      if (y < 120) setTucked(false)
      else if (delta > 6) setTucked(true)
      else if (delta < -6) setTucked(false)
      if (Math.abs(delta) > 6 || y < 120) lastY.current = y
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    lastY.current = window.scrollY
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false) }
    const wide = matchMedia("(min-width: 640px)")
    const onWide = () => { if (wide.matches) setMenuOpen(false) }
    // Keep the page still behind the sheet.
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    root.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    wide.addEventListener("change", onWide)
    return () => {
      root.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKey)
      wide.removeEventListener("change", onWide)
    }
  }, [menuOpen])

  const concealed = (hidden || tucked) && !menuOpen
  const solid = scrolled || menuOpen
  const themeLabel = dark ? "Light" : "Dark"

  return (
    <>
    <header
      inert={concealed}
      className={`fixed inset-x-0 top-0 z-[60] border-b transition-[transform,background-color,border-color] duration-300 ease-out
                  ${concealed ? "-translate-y-full" : "translate-y-0"}
                  ${solid
                    ? "border-gray-200/70 bg-white/65 backdrop-blur-md dark:border-white/[0.06] dark:bg-[#0d0d0f]/85"
                    : "border-transparent bg-transparent"}`}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1376px] items-center justify-between px-5 md:px-12">
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="text-[18px] sm:text-[22px] flex items-center space-x-1 font-[nunito] font-bold tracking-tight text-gray-900 dark:text-white"
        >
          <BobbyMark className="size-5 sm:size-6 text-gray-900 dark:text-white" />
          <span>Bobby</span>
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-14 text-sm sm:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.label} href={l.href} className={LINK}>
              {l.label}
            </Link>
          ))}
          {/*<button type="button" onClick={onToggle} className={LINK} aria-label={`Switch to ${themeLabel.toLowerCase()} mode`}>*/}
          {/*  {themeLabel}*/}
          {/*</button>*/}
          <a
            href={UCELOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-4 transition-colors
                       hover:decoration-gray-900 dark:text-white dark:decoration-white/30 dark:hover:decoration-white"
          >
            Try Ucelot
          </a>
        </div>

        {/* Phones */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          className="-mr-2 flex h-11 min-w-[64px] items-center justify-end px-2 text-[15px] font-medium text-gray-900 sm:hidden dark:text-white"
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
      </nav>
    </header>

    {/* Phone menu — a sibling of the header: the header's transform/backdrop
        filter would otherwise trap a fixed child inside its 64px box. */}
    <AnimatePresence>
      {menuOpen && (
        <motion.div
          id="mobile-menu"
          key="mobile-menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed inset-x-0 bottom-0 top-16 z-[59] flex flex-col overflow-y-auto bg-white px-5
                     pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:hidden dark:bg-[#0d0d0f]"
        >
          <motion.ul
            initial="hidden"
            animate="shown"
            variants={{ shown: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } } }}
            className="mt-2"
          >
            {NAV_LINKS.map((l) => (
              <motion.li key={l.label} variants={MENU_ITEM} className="border-b border-gray-200/70 dark:border-white/[0.07]">
                <Link
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="block py-4 text-[28px] font-medium leading-tight tracking-[-0.02em] text-gray-900
                             active:text-gray-500 dark:text-white dark:active:text-gray-400"
                >
                  {l.label}
                </Link>
              </motion.li>
            ))}
          </motion.ul>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mt-auto pt-10"
          >
            <a
              href={UCELOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-gray-900 text-[15px] font-semibold
                         text-white active:scale-[0.98] dark:bg-white dark:text-gray-900"
            >
              Try Ucelot
              <ArrowUpRightIcon className="h-4 w-4 opacity-70" aria-hidden />
            </a>
            <div className="mt-5 flex items-center justify-between">
              <button type="button" onClick={onToggle} className={`py-2 ${LINK}`}>
                {themeLabel} mode
              </button>
              <span className="text-xs text-gray-400 dark:text-gray-500">© 2026 Bobby</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  )
}
