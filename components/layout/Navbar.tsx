"use client";

import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { useState } from "react";

import { openPalette } from "@/components/ui/CommandPalette";
import { site } from "@/lib/site";

const links = [
  { href: "/#work", label: "Work" },
  { href: "/#experience", label: "Experience" },
  { href: "/#stack", label: "Stack" },
  { href: "/#contact", label: "Contact" },
];

export default function Navbar() {
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    const next = y > 24;
    if (next !== scrolled) setScrolled(next);
  });

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        scrolled
          ? "border-b border-line/70 bg-ink/75 backdrop-blur-xl"
          : "border-b border-transparent"
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between md:h-[72px]">
        <Link
          href="/"
          className="group flex items-center gap-2.5 font-display text-[17px] font-semibold tracking-tight"
          aria-label={`${site.name}, home`}
        >
          <span className="relative flex h-2 w-2" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber opacity-60 [animation-duration:2.4s]" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-amber" />
          </span>
          Dhiraj Kumar
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1">
          <ul className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="rounded-full px-3.5 py-2 text-sm text-slate transition-colors hover:text-bone"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={openPalette}
            className="ml-2 hidden items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm text-slate transition-colors hover:border-slate/50 hover:text-bone md:flex"
            aria-label="Open command menu"
            aria-keyshortcuts="Control+K Meta+K"
          >
            Menu <kbd className="kbd">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={openPalette}
            className="rounded-full border border-line px-4 py-2 text-sm text-bone md:hidden"
            aria-label="Open menu"
          >
            Menu
          </button>
        </nav>
      </div>

      <motion.div
        aria-hidden
        className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-amber"
        style={{ scaleX: progress }}
      />
    </header>
  );
}
