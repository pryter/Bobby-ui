import type { Metadata } from "next"
import "./globals.css"
import {Nunito} from "next/font/google"
import {Arimo} from "next/font/google"

export const metadata: Metadata = {
  title: "Bobby",
  description: "Bobby is a lab researching intelligence and RAG systems, and building products like Ucelot.",
}


const nunito = Nunito({ subsets: ['latin'] })
const arial = Arimo({ subsets: ['latin'] })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // data-scroll-behavior: Next jumps (not glides) to the top on navigation,
  // while the page keeps smooth scrolling for in-page links.
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* Runs synchronously before first paint — sets dark class + theme-color
            so there is zero flash of wrong background on any device/mode.
            Source of truth: localStorage "bobby-theme", else prefers-color-scheme.
            Must stay in sync with lib/useTheme.ts.                              */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var s=localStorage.getItem('bobby-theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme:dark)').matches;if(d)document.documentElement.classList.add('dark');var m=document.createElement('meta');m.name='theme-color';m.content=d?'#0d0d0f':'#ffffff';document.head.appendChild(m);}catch(e){}}())` }} />
      </head>
      <body className={`${nunito.className} ${arial.className}`}>{children}</body>
    </html>
  )
}
