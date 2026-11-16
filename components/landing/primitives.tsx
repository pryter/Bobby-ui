import type { ReactNode } from "react"

// Shared bits for the landing sections so they read as one system: the gutter
// and container every section aligns to, the reveal motion, and the
// eyebrow + two-line title type from the hero.

// One page-wide content width: every section (hero included) stops growing at
// 1280px of content, i.e. from a 1376px-wide window up. Headline type caps are
// tuned to stop scaling around the same point.
// 20px on phones (matches the footer), 48px from md up — the hero and the
// lotus panel use the same values inline.
export const SECTION = "px-5 md:px-12"
export const CONTAINER = "mx-auto max-w-[1280px]"

export const EASE = [0.22, 1, 0.36, 1] as const
export const rise = (y: number) => ({
  hidden: { opacity: 0, y },
  shown: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
})

// Fine paper grain for drawn (CSS) art — layer it with mix-blend-overlay.
export const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

export function Eyebrow({ children, className = "text-gray-500 dark:text-gray-400" }: { children: ReactNode; className?: string }) {
  return <p className={`mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] ${className}`}>{children}</p>
}

export function SectionTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`text-[clamp(2.25rem,4vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.03em] ${className}`}>{children}</h2>
  )
}
