import type { ReactNode } from "react"

// Shared bits for the landing sections so they read as one system: the gutter
// and container every section aligns to, the reveal motion, and the type.

// One page-wide text column: every section stops growing at 1280px of content,
// i.e. from a 1376px-wide window up. The art (hero band, tools banner, about
// painting) deliberately runs wider than the column.
// 20px on phones (matches the footer), 48px from md up.
export const SECTION = "px-5 md:px-12"
export const CONTAINER = "mx-auto max-w-[1280px]"

// Body copy beside a title or row: 16px on a 24px line (15px on phones).
export const BODY = "text-[15px] leading-6 text-gray-500 dark:text-gray-400 sm:text-base"

export const EASE = [0.22, 1, 0.36, 1] as const
export const rise = (y: number) => ({
  hidden: { opacity: 0, y },
  shown: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
})

export function Eyebrow({ children, className = "text-gray-500 dark:text-gray-400" }: { children: ReactNode; className?: string }) {
  return <p className={`mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] ${className}`}>{children}</p>
}

// Two sizes:
//  • lg — full-width section heads (Research, How we work): hero-sized, topping
//    out at 62px, set on a tight line (55px at full size);
//  • md — titles that share their row with art (About, the tools banner),
//    topping out at 52px (28px floor so the banner line holds on phones).
export const TITLE_SIZE = {
  lg: "text-[clamp(2.25rem,4.6vw,3.875rem)] leading-[0.889] tracking-[-0.025em]",
  md: "text-[clamp(1.75rem,3.9vw,3.25rem)] leading-[1.06] tracking-[-0.03em]",
} as const

export function SectionTitle({
  children,
  size = "lg",
  className = "",
}: {
  children: ReactNode
  size?: keyof typeof TITLE_SIZE
  className?: string
}) {
  return <h2 className={`font-medium ${TITLE_SIZE[size]} ${className}`}>{children}</h2>
}
