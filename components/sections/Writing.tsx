import { ArrowUpRight } from "lucide-react";

import { writing } from "@/lib/data";
import { site } from "@/lib/site";

// Placeholder for the future blog: when posts live on this site, list the
// latest ones here and link to /blog.
export default function Writing() {
  return (
    <section id="writing" aria-labelledby="writing-title" className="border-t border-line py-28 md:py-36">
      <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <h2 id="writing-title" className="type-h2">Writing</h2>
          <p className="mt-5 max-w-sm text-slate">
            Notes on building things from first principles. Longer posts will
            live here soon; for now they&apos;re on{" "}
            <a href={site.links.medium} target="_blank" rel="noopener noreferrer" className="link-underline text-bone">
              Medium
            </a>
            .
          </p>
        </div>

        <ul className="divide-y divide-line border-y border-line">
          {writing.map((a) => (
            <li key={a.url}>
              <a
                href={a.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-6 py-7"
              >
                <span>
                  <span className="block text-sm text-slate">{a.outlet}</span>
                  <span className="mt-1 block font-display text-2xl font-semibold tracking-tight transition-colors group-hover:text-amber md:text-3xl">
                    {a.title}
                  </span>
                </span>
                <ArrowUpRight
                  aria-hidden
                  className="shrink-0 text-slate transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-amber"
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
