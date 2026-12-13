"use client";

import { useState } from "react";

import { stack, usage } from "@/lib/data";

export default function Stack() {
  const [selected, setSelected] = useState<string | null>("Redis");
  const used = selected ? usage[selected] : undefined;

  return (
    <section id="stack" aria-labelledby="stack-title" className="border-t border-line py-28 md:py-40">
      <div className="container-page">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
          <div>
            <h2 id="stack-title" className="type-h2">Stack</h2>
            <p className="mt-5 max-w-sm text-slate">
              Pick a technology to see where I&apos;ve shipped it.
            </p>

            <div
              aria-live="polite"
              className="mt-10 min-h-36 rounded-2xl border border-line bg-panel/50 p-6"
            >
              {selected ? (
                <>
                  <p className="font-display text-3xl font-semibold tracking-tight">{selected}</p>
                  {used?.length ? (
                    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-slate">
                      {[...new Set(used)].map((u) => (
                        <li key={u} className="flex items-center gap-2">
                          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-amber" />
                          {u}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-slate">Part of my everyday toolkit; not tied to one project here.</p>
                  )}
                </>
              ) : (
                <p className="text-slate">Nothing selected.</p>
              )}
            </div>
          </div>

          <dl className="divide-y divide-line border-y border-line">
            {stack.map((group) => (
              <div key={group.name} className="grid gap-4 py-6 sm:grid-cols-[10rem_1fr] sm:items-baseline">
                <dt className="text-sm text-slate">{group.name}</dt>
                <dd className="flex flex-wrap gap-2">
                  {group.items.map((item) => {
                    const on = item === selected;
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSelected(on ? null : item)}
                        onMouseEnter={() => setSelected(item)}
                        className={`rounded-full border px-4 py-2 text-[15px] transition-colors duration-300 ${
                          on
                            ? "border-amber bg-amber text-ink"
                            : "border-line text-bone hover:border-slate/60"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
