"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import type { Role } from "@/lib/data";

export type Span = Role & {
  left: number;
  width: number;
  duration: string;
  current: boolean;
};

export default function Timeline({
  spans,
  years,
}: {
  spans: Span[];
  years: { label: string; left: number }[];
}) {
  const [open, setOpen] = useState<string | null>(spans[0]?.company ?? null);

  return (
    <div className="rounded-2xl border border-line bg-surface/40">
      {/* time axis */}
      <div className="hidden border-b border-line px-6 py-3 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8">
        <span className="text-xs text-muted">Role</span>
        <div className="flex items-center gap-4">
          <div className="num relative h-4 flex-1 text-xs text-muted">
            {years.map((y) => (
              <span key={y.label} className="absolute -translate-x-1/2" style={{ left: `${y.left}%` }}>
                {y.label}
              </span>
            ))}
            <span className="absolute right-0 translate-x-1/2 text-accent">now</span>
          </div>
          <span className="w-36 shrink-0" />
          <span className="w-[18px] shrink-0" />
        </div>
      </div>

      <ol>
        {spans.map((s) => {
          const isOpen = open === s.company;
          const panelId = `role-${s.company.replace(/\W+/g, "-").toLowerCase()}`;
          return (
            <li key={s.company} className="border-b border-line last:border-b-0">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : s.company)}
                className="group grid w-full gap-4 px-5 py-6 text-left transition-colors hover:bg-raised/60 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-center md:gap-8 md:px-6"
              >
                <span className="flex items-start justify-between gap-4">
                  <span>
                    <span className="block text-lg font-medium tracking-tight text-fg md:text-xl">{s.title}</span>
                    <span className="mt-0.5 block text-muted">{s.company}</span>
                  </span>
                  <Plus
                    size={18}
                    aria-hidden
                    className={`mt-1.5 shrink-0 text-muted transition-transform duration-500 ease-bounce md:hidden ${isOpen ? "rotate-45 text-fg" : ""}`}
                  />
                </span>

                <span className="flex items-center gap-4">
                  <span className="relative h-7 flex-1">
                    {/* year gridlines */}
                    {years.map((y) => (
                      <span key={y.label} aria-hidden className="absolute inset-y-0 hidden w-px bg-line md:block" style={{ left: `${y.left}%` }} />
                    ))}
                    <span aria-hidden className="absolute inset-y-[11px] left-0 right-0 rounded-full bg-line/60 md:hidden" />
                    <span
                      className={`absolute inset-y-1.5 rounded-[4px] ${
                        s.current
                          ? "bg-accent shadow-[0_0_24px_-4px_rgba(88,242,154,0.6)]"
                          : "bg-cool/70 group-hover:bg-fg"
                      } transition-colors`}
                      style={{ left: `${s.left}%`, width: `max(${s.width}%, 10px)` }}
                    />
                  </span>
                  <span className="num w-36 shrink-0 text-right text-sm text-muted">
                    {s.duration}
                  </span>
                  <Plus
                    size={18}
                    aria-hidden
                    className={`hidden shrink-0 text-muted transition-transform duration-500 ease-bounce md:block ${isOpen ? "rotate-45 text-fg" : ""}`}
                  />
                </span>
              </button>

              <div
                id={panelId}
                className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                <div className="overflow-hidden" inert={!isOpen}>
                  <div className="px-5 pb-7 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8 md:px-6">
                    <p className="num text-sm text-muted">
                      <time dateTime={s.from}>{s.start}</time> – {s.to ? <time dateTime={s.to}>{s.end}</time> : s.end}
                    </p>
                    <ul className="mt-3 space-y-3 text-muted md:mt-0">
                      {s.points.map((pt) => (
                        <li key={pt} className="flex gap-3">
                          <span aria-hidden className="mt-[0.72em] h-px w-3 shrink-0 bg-accent/70" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
