import { ArrowUpRight, Mail } from "lucide-react";

import CopyEmail from "./CopyEmail";
import ScrambleText from "@/components/ui/ScrambleText";
import { site } from "@/lib/site";

const elsewhere = [
  { label: "GitHub", href: site.links.github },
  { label: "LinkedIn", href: site.links.linkedin },
  { label: "Medium", href: site.links.medium },
  { label: "Résumé (PDF)", href: site.resume },
];

export default function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative overflow-hidden border-t border-line py-28 md:py-40"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-1/2 left-1/2 h-[80vh] w-[120vw] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(88,242,154,0.10),transparent)]"
      />
      <div className="container-page relative reveal">
        <p className="route" aria-hidden><ScrambleText text="/contact" duration={600} /></p>
        <h2 id="contact-title" className="type-hero mt-6 max-w-[12ch]">
          <ScrambleText text="Got a system that should be faster?" duration={1300} />
        </h2>

        <p className="mt-8 max-w-xl text-lg text-muted md:text-xl">
          I&apos;m open to backend and full-stack roles, and to projects in
          trading infrastructure, APIs and LLM tooling. Email is the quickest
          way to reach me.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <a
            href={`mailto:${site.email}`}
            data-magnetic
            className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-[15px] font-medium text-canvas"
          >
            <Mail size={16} className="transition-transform duration-500 ease-bounce group-hover:-rotate-12" aria-hidden />
            {site.email}
          </a>
          <CopyEmail email={site.email} />
        </div>

        <ul data-track="contact" className="mt-20 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {elsewhere.map((l) => (
            <li key={l.label} className="bg-canvas">
              <a
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between px-6 py-5 text-fg transition-colors hover:bg-surface"
              >
                <span className="transition-transform duration-500 ease-bounce group-hover:translate-x-1">{l.label}</span>
                <ArrowUpRight
                  size={18}
                  aria-hidden
                  className="text-muted transition-[translate,color] duration-500 ease-bounce group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent"
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
