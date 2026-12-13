import { ArrowDown, FileText } from "lucide-react";

import SignalField from "@/components/webgl/SignalFieldLazy";
import LatencyReadout from "./LatencyReadout";
import { site } from "@/lib/site";

// Entrance is pure CSS (.rise) so the headline paints before hydration
// and doesn't hold back LCP.
export default function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-28 md:pt-32"
    >
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_80%_40%,rgba(123,147,255,0.10),transparent_70%)]" />
        <SignalField />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />
      </div>

      <div className="container-page flex flex-1 flex-col justify-center pb-16">
        <p className="rise text-[15px] text-slate" style={{ "--i": 0 } as React.CSSProperties}>
          {site.name}, software developer at{" "}
          <a
            href={site.employer.url}
            target="_blank"
            rel="noopener noreferrer"
            className="link-underline text-bone"
          >
            {site.employer.name}
          </a>
        </p>

        <h1 id="hero-title" className="type-hero mt-6 max-w-[11ch]">
          <span className="rise block" style={{ "--i": 1 } as React.CSSProperties}>
            I make slow
          </span>
          <span className="rise block text-slate" style={{ "--i": 2 } as React.CSSProperties}>
            systems fast.
          </span>
        </h1>

        <div className="mt-10 grid items-end gap-10 lg:grid-cols-[1fr_auto]">
          <div className="rise max-w-xl" style={{ "--i": 3 } as React.CSSProperties}>
            <p className="text-lg leading-relaxed text-slate md:text-xl">
              I build backend infrastructure for trading platforms, APIs and
              LLM tooling: the caching, queries and deployments that decide
              whether a product feels instant.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#work"
                className="group inline-flex items-center gap-2 rounded-full bg-bone px-5 py-3 text-[15px] font-medium text-ink transition-transform duration-300 hover:-translate-y-0.5"
              >
                See selected work
                <ArrowDown size={16} className="transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
              </a>
              <a
                href={site.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-[15px] text-bone transition-colors hover:border-slate/60"
              >
                <FileText size={16} aria-hidden />
                Résumé
              </a>
            </div>
          </div>

          <div className="rise" style={{ "--i": 4 } as React.CSSProperties}>
            <LatencyReadout />
          </div>
        </div>
      </div>
    </section>
  );
}
