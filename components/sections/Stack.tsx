"use client";

import { useState } from "react";

import SectionHeader from "@/components/ui/SectionHeader";
import { stack, usage } from "@/lib/data";

export default function Stack() {
  const [selected, setSelected] = useState<string | null>("Redis");
  const used = selected ? usage[selected] : undefined;

  return (
    <section id="stack" aria-labelledby="stack-title" className="border-t border-line py-28 md:py-40">
      <div className="container-page">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
          <div>
            <SectionHeader
              id="stack-title"
              route="/stack"
              title="Stack"
              intro="Pick a technology to see where I've shipped it."
            />

            <div
              aria-live="polite"
              className="mt-10 min-h-36 rounded-2xl border border-line bg-surface/50 p-6"
            >
              {selected ? (
                <>
                  <p className="text-3xl font-semibold tracking-[-0.03em]">{selected}</p>
                  {used?.length ? (
                    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-muted">
                      {[...new Set(used)].map((u) => (
                        <li key={u} className="flex items-center gap-2">
                          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
                          {u}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-muted">Part of my everyday toolkit; not tied to one project here.</p>
                  )}
                </>
              ) : (
                <p className="text-muted">Nothing selected.</p>
              )}
            </div>
          </div>

          <dl className="divide-y divide-line border-y border-line">
            {stack.map((group) => (
              <div key={group.name} className="grid gap-4 py-6 sm:grid-cols-[10rem_1fr] sm:items-baseline">
                <dt className="text-sm text-muted">{group.name}</dt>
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
                        data-magnetic="0.2"
                        data-magnetic-max="5"
                        className={`rounded-full border px-4 py-2 text-[15px] transition-colors duration-300 ${
                          on
                            ? "animate-[pop_0.4s_var(--ease-out-expo)] border-accent bg-accent text-on-accent"
                            : "border-line text-fg hover:border-muted/60"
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
