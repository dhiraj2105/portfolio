"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  AtSign,
  BookOpen,
  Briefcase,
  Code2,
  FileText,
  Hash,
  Layers,
  PenLine,
  Search,
  Send,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { track } from "@/lib/analytics/client";
import { site } from "@/lib/site";

export const PALETTE_EVENT = "palette:open";
export const openPalette = () => window.dispatchEvent(new Event(PALETTE_EVENT));

type Item = {
  id: string;
  label: string;
  group: "Go to" | "Do" | "Elsewhere";
  icon: React.ElementType;
  run: () => void | Promise<void>;
  keywords?: string;
};

const scrollTo = (id: string) => {
  const el = document.getElementById(id);
  if (!el) {
    window.location.assign(`/#${id}`); // on another route, e.g. /blog
    return;
  }
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
};

const openUrl = (url: string) => {
  window.open(url, "_blank", "noopener,noreferrer");
};

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [toast, setToast] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);

  const items: Item[] = useMemo(
    () => [
      { id: "experience", label: "Experience", group: "Go to", icon: Briefcase, run: () => scrollTo("experience"), keywords: "jobs career kimbly" },
      { id: "work", label: "Selected work", group: "Go to", icon: Layers, run: () => scrollTo("work"), keywords: "projects portfolio personal" },
      { id: "stack", label: "Stack", group: "Go to", icon: Hash, run: () => scrollTo("stack"), keywords: "skills tech" },
      { id: "writing", label: "Blog", group: "Go to", icon: PenLine, run: () => window.location.assign("/blog"), keywords: "blog articles rss" },
      { id: "contact", label: "Contact", group: "Go to", icon: Send, run: () => scrollTo("contact"), keywords: "hire email" },
      {
        id: "copy-email",
        label: "Copy email address",
        group: "Do",
        icon: AtSign,
        keywords: site.email,
        run: async () => {
          await navigator.clipboard.writeText(site.email);
          setToast("Email copied");
        },
      },
      { id: "resume", label: "Open résumé (PDF)", group: "Do", icon: FileText, run: () => openUrl(site.resume), keywords: "cv resume download" },
      { id: "github", label: "GitHub", group: "Elsewhere", icon: Code2, run: () => openUrl(site.links.github), keywords: "code repos" },
      { id: "linkedin", label: "LinkedIn", group: "Elsewhere", icon: ArrowUpRight, run: () => openUrl(site.links.linkedin) },
      { id: "medium", label: "Medium", group: "Elsewhere", icon: BookOpen, run: () => openUrl(site.links.medium), keywords: "articles" },
    ],
    [],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) =>
      `${i.label} ${i.group} ${i.keywords ?? ""}`.toLowerCase().includes(q),
    );
  }, [items, query]);

  const openedAt = useRef(0);

  const show = useCallback((via: "keys" | "button") => {
    restoreFocus.current = document.activeElement as HTMLElement | null;
    openedAt.current = performance.now();
    track("palette_open", { via });
    setQuery("");
    setActive(0);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    restoreFocus.current?.focus?.();
  }, []);

  const run = useCallback(
    async (item: Item | undefined) => {
      if (!item) return;
      track("palette_select", {
        command: item.id,
        q: query.trim() || undefined,
        position: results.indexOf(item) + 1,
        open_ms: Math.round(performance.now() - openedAt.current),
      });
      close();
      await item.run();
    },
    [close, query, results],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else show("keys");
      }
    };
    const onButton = () => show("button");
    window.addEventListener("keydown", onKey);
    window.addEventListener(PALETTE_EVENT, onButton);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(PALETTE_EVENT, onButton);
    };
  }, [open, show, close]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % Math.max(results.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(results[active]);
    } else if (e.key === "Tab") {
      e.preventDefault(); // keep focus inside the dialog
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[14vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <div className="absolute inset-0 bg-canvas/70 backdrop-blur-sm" onClick={close} />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Command menu"
              className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_80px_-20px_var(--c-shadow)]"
              initial={{ y: 12, scale: 0.98 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 8, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 500, damping: 36 }}
              onKeyDown={onKeyDown}
            >
              <div className="flex items-center gap-3 border-b border-line px-4">
                <Search size={16} className="shrink-0 text-muted" aria-hidden />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  placeholder="Jump to a section or run an action"
                  className="h-14 w-full bg-transparent text-[15px] text-fg placeholder:text-muted focus:outline-none"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="palette-list"
                  aria-activedescendant={results[active] ? `palette-${results[active].id}` : undefined}
                />
                <kbd className="kbd">esc</kbd>
              </div>

              <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
                {results.length === 0 && (
                  <li className="px-3 py-8 text-center text-sm text-muted">
                    Nothing matches “{query}”. Try “email” or “work”.
                  </li>
                )}
                {results.map((item, i) => {
                  const header = item.group !== results[i - 1]?.group ? item.group : null;
                  const Icon = item.icon;
                  return (
                    <li key={item.id} role="presentation">
                      {header && (
                        <div className="px-3 pb-1 pt-3 text-xs text-muted" role="presentation">
                          {header}
                        </div>
                      )}
                      <div
                        id={`palette-${item.id}`}
                        role="option"
                        aria-selected={i === active}
                        onMouseMove={() => setActive(i)}
                        onClick={() => run(item)}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors ${
                          i === active ? "bg-line/70 text-fg" : "text-fg/80"
                        }`}
                      >
                        <Icon
                          size={16}
                          className={`transition-[translate,color] duration-300 ease-bounce ${i === active ? "translate-x-0.5 text-accent" : "text-muted"}`}
                          aria-hidden
                        />
                        {item.label}
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-xs text-muted">
                <span className="flex items-center gap-1.5"><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> move</span>
                <span className="flex items-center gap-1.5"><kbd className="kbd">↵</kbd> select</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-[110] -translate-x-1/2">
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-fg"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
