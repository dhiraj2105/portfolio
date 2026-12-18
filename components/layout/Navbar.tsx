"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { useEffect, useState, useSyncExternalStore } from "react";

import ThemeToggle from "@/components/layout/ThemeToggle";
import { openPalette } from "@/components/ui/CommandPalette";
import ScrambleText from "@/components/ui/ScrambleText";
import { site } from "@/lib/site";

const links = [
  { href: "/#experience", id: "experience", label: "Experience" },
  { href: "/#work", id: "work", label: "Work" },
  { href: "/#stack", id: "stack", label: "Stack" },
  { href: "/blog", id: "blog", label: "Blog" },
  { href: "/#contact", id: "contact", label: "Contact" },
];

const SECTIONS = ["experience", "work", "stack", "writing", "contact"];

const noSubscribe = () => () => {};

export default function Navbar({ notFound = false }: { notFound?: boolean }) {
  // The 404 page is prerendered once for every missing URL, so its HTML can't
  // know the path: hydrate with a fixed one, then show the real one. (A
  // mismatch makes React rebuild the whole page, which also drops data-theme.)
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const realPath = usePathname();
  const pathname = notFound && !hydrated ? "/404" : realPath;
  const isHome = pathname === "/";
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  const [scrolled, setScrolled] = useState(false);
  const [section, setSection] = useState<string | null>(null);

  useMotionValueEvent(scrollY, "change", (y) => {
    const next = y > 24;
    if (next !== scrolled) setScrolled(next);
  });

  // Track the section in view on the home page.
  useEffect(() => {
    if (!isHome) return;
    const els = SECTIONS.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setSection(e.target.id);
          else if (e.target.id === SECTIONS[0] && e.boundingClientRect.top > 0) setSection(null);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [isHome]);

  const route = isHome ? (section ? `/${section === "writing" ? "blog" : section}` : "/") : pathname;
  const activeId = isHome ? (section === "writing" ? "blog" : section) : pathname.startsWith("/blog") ? "blog" : null;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500 ${
        scrolled || !isHome ? "border-b border-line/80 bg-canvas/70 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between md:h-[68px]">
        <Link href="/" data-magnetic="0.12" data-magnetic-max="5" className="flex items-center gap-3" aria-label={`${site.name}, home`}>
          <ScrambleText text={site.name} trigger="hover" duration={650} className="text-[16px] font-semibold tracking-[-0.03em] text-fg" />
          <span className="num hidden h-5 overflow-hidden text-[13px] text-muted sm:block" aria-hidden>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={route}
                className="block"
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -12, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="text-dim">~</span>
                <span className="text-accent">{route}</span>
              </motion.span>
            </AnimatePresence>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1">
          <ul data-track="nav" className="hidden items-center gap-0.5 md:flex">
            {links.map((l) => {
              const on = activeId === l.id;
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={on ? "page" : undefined}
                    className={`relative inline-block rounded-full px-3.5 py-2 text-sm transition-[color,scale] duration-300 ease-bounce active:scale-95 ${on ? "text-fg" : "text-muted hover:text-fg"}`}
                  >
                    {on && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 -z-10 rounded-full bg-raised"
                        transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      />
                    )}
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <ThemeToggle />

          <button
            type="button"
            onClick={openPalette}
            data-magnetic="0.25"
            className="ml-1 hidden items-center gap-2 rounded-full border border-line py-1.5 pl-3 pr-1.5 text-sm text-muted transition-colors hover:border-muted/50 hover:text-fg md:flex"
            aria-label="Open command menu"
            aria-keyshortcuts="Control+K Meta+K"
          >
            Menu <kbd className="kbd">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={openPalette}
            data-magnetic
            className="rounded-full border border-line px-4 py-2 text-sm text-fg md:hidden"
            aria-label="Open menu"
          >
            Menu
          </button>
        </nav>
      </div>

      <motion.div
        aria-hidden
        className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-accent/80"
        style={{ scaleX: progress }}
      />
    </header>
  );
}
