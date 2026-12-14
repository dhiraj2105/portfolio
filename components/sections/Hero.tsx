import { ArrowDown, FileText } from "lucide-react";

import SystemMap from "@/components/hero/SystemMap";
import { site } from "@/lib/site";

const rise = (i: number) => ({ "--i": i }) as React.CSSProperties;

// Text entrance is pure CSS (.rise) so it paints before hydration.
export default function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-clip pt-28 pb-20 md:pt-32 md:pb-24 lg:min-h-[100svh] lg:flex lg:items-center">
      <div aria-hidden className="grid-fade absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="absolute -top-40 right-[-10%] -z-10 h-[640px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(88,242,154,0.10),transparent)] blur-2xl"
      />

      <div className="container-page grid grid-cols-[minmax(0,1fr)] items-center gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <a
            href={site.employer.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rise inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/70 py-1.5 pl-3 pr-4 text-sm text-muted transition-colors hover:text-fg"
            style={rise(0)}
          >
            <span className="relative flex h-2 w-2" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60 [animation-duration:2.4s]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Software Developer at {site.employer.name}
          </a>

          <h1 id="hero-title" className="type-hero mt-8">
            <span className="rise block" style={rise(1)}>Dhiraj</span>
            <span className="rise block" style={rise(2)}>Kumar</span>
          </h1>

          <p className="rise mt-8 max-w-[34ch] text-xl leading-snug text-fg md:text-[1.4rem]" style={rise(3)}>
            Full-stack software developer, backend heavy.
          </p>
          <p className="rise mt-4 max-w-[46ch] text-muted" style={rise(3)}>
            I build the APIs, caches, queues and deployments that make products
            fast, and the interfaces on top of them. Right now that means
            trading systems where every millisecond shows.
          </p>

          <div className="rise mt-9 flex flex-wrap items-center gap-3" style={rise(4)}>
            <a
              href="#work"
              data-magnetic
              className="group inline-flex items-center gap-2 rounded-full bg-fg px-5 py-3 text-[15px] font-medium text-canvas"
            >
              View work
              <ArrowDown size={16} className="transition-transform duration-500 ease-bounce group-hover:translate-y-1" aria-hidden />
            </a>
            <a
              href={site.resume}
              target="_blank"
              rel="noopener noreferrer"
              data-magnetic
              className="group inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-[15px] text-fg transition-colors hover:border-muted/60"
            >
              <FileText size={16} className="transition-transform duration-500 ease-bounce group-hover:-rotate-12" aria-hidden />
              Résumé
            </a>
          </div>
        </div>

        <div className="rise" style={rise(3)}>
          <div className="scroll-tilt">
            <SystemMap />
          </div>
        </div>
      </div>
    </section>
  );
}
