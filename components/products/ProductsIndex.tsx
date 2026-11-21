"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRightIcon } from "@heroicons/react/20/solid"
import Navbar from "@/components/Navbar"
import SiteFooter from "@/components/SiteFooter"
import { BODY, CONTAINER, Eyebrow, SECTION, TITLE_SIZE, rise } from "@/components/landing/primitives"
import { useTheme } from "@/lib/useTheme"
import { ACTIVE_PRODUCTS, PRODUCTS, type Product } from "@/lib/products"

// ─── Products ─────────────────────────────────────────────────────────────────
// The product index, in the landing page's language: the hero's split header
// (headline left, short pitch right), then a compact list between hairlines.
// Each row is type only, like the research index: the name with its category
// beneath, a one-line description, and the round arrow — the whole row opens
// the product's page.
// Archived work closes the page as a quiet typographic list.

const ARCHIVED = PRODUCTS.filter((p) => p.status === "Archived")

function ProductRow({ product }: { product: Product }) {
  return (
    <motion.li variants={rise(24)} className="border-b border-gray-200 dark:border-white/10">
      <Link
        href={`/products/${product.slug}`}
        className="group grid items-start gap-y-3 py-7 md:grid-cols-12 md:gap-x-10 md:py-9"
      >
        <div className="md:col-span-5">
          <h2
            className="text-[clamp(1.5rem,2.6vw,2.25rem)] font-medium leading-[1.1] tracking-[-0.025em] transition-transform
                       duration-500 ease-out md:group-hover:translate-x-1"
          >
            {product.shortName}
          </h2>
          <p className="mt-2 text-[15px] text-gray-500 sm:text-base dark:text-gray-400">{product.category}</p>
        </div>

        <p
          className="max-w-[40ch] text-[17px] leading-7 text-gray-700 md:col-span-6 md:text-lg md:leading-8
                     dark:text-gray-300"
        >
          {product.tagline}
        </p>

        <span
          aria-hidden
          className="hidden h-11 w-11 items-center justify-center justify-self-end rounded-full border border-gray-300
                     text-gray-900 transition-colors duration-300 group-hover:border-gray-900 group-hover:bg-gray-900
                     group-hover:text-white md:col-span-1 md:flex dark:border-white/20 dark:text-white
                     dark:group-hover:border-white dark:group-hover:bg-white dark:group-hover:text-gray-900"
        >
          <ArrowRightIcon className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </span>
      </Link>
    </motion.li>
  )
}

export default function ProductsIndex() {
  const { dark, toggle } = useTheme()

  return (
    // Set in Arial like the landing page; the rest of the site keeps its font.
    <div
      className="bg-white text-gray-900 transition-colors dark:bg-[#0d0d0f] dark:text-white"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      <Navbar dark={dark} onToggle={toggle} />

      <main>
        {/* ── Header: the hero's split, headline left, pitch right ──────────── */}
        <motion.header
          initial="hidden"
          animate="shown"
          transition={{ staggerChildren: 0.1, delayChildren: 0.05 }}
          className={`${SECTION} pb-16 pt-32 md:pb-24 md:pt-40`}
        >
          <div className={`${CONTAINER} grid gap-7 lg:grid-cols-12 lg:items-end lg:gap-10`}>
            <motion.div variants={rise(24)} className="lg:col-span-8">
              <Eyebrow>Products</Eyebrow>
              <h1 className={`font-medium ${TITLE_SIZE.lg}`}>
                Research,
                <br />
                put to work.
              </h1>
            </motion.div>
            <motion.div variants={rise(24)} className="lg:col-span-4">
              <p className={`max-w-[40ch] ${BODY}`}>
                Everything here started as a question in the lab. These are the tools that held up, and you can use
                them on your own work today.
              </p>
            </motion.div>
          </div>
        </motion.header>

        {/* ── One row per product ──────────────────────────────────────────── */}
        <section aria-label="Products" className={`${SECTION} pb-16 md:pb-24`}>
          <motion.ul
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, margin: "-10% 0px -10% 0px" }}
            transition={{ staggerChildren: 0.08 }}
            className={`${CONTAINER} border-t border-gray-200 dark:border-white/10`}
          >
            {ACTIVE_PRODUCTS.map((p) => (
              <ProductRow key={p.slug} product={p} />
            ))}
          </motion.ul>
        </section>

        {/* ── Archive: a quiet typographic list ────────────────────────────── */}
        {ARCHIVED.length > 0 && (
          <motion.section
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, margin: "-10% 0px -10% 0px" }}
            transition={{ staggerChildren: 0.08 }}
            aria-labelledby="archive"
            className={`${SECTION} pb-24 md:pb-32`}
          >
            <div className={`${CONTAINER} pt-6 md:pt-10`}>
              <motion.div variants={rise(24)}>
                <Eyebrow>
                  <span id="archive">From the archive</span>
                </Eyebrow>
              </motion.div>
              <ul className="mt-6 border-t border-gray-200 dark:border-white/10">
                {ARCHIVED.map((p) => (
                  <motion.li
                    key={p.slug}
                    variants={rise(24)}
                    className="grid items-baseline gap-2 border-b border-gray-200 py-7 md:grid-cols-12 md:gap-10 dark:border-white/10"
                  >
                    <h3
                      className="text-[clamp(1.5rem,2.6vw,2.25rem)] font-medium leading-[1.1] tracking-[-0.025em] text-gray-500
                                 md:col-span-5 dark:text-gray-400"
                    >
                      {p.shortName}
                    </h3>
                    <p className={`max-w-[40ch] md:col-span-6 ${BODY}`}>{p.tagline}</p>
                  </motion.li>
                ))}
              </ul>
            </div>
          </motion.section>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
