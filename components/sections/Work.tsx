"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Code2, Package } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import NpmDownloads from "@/components/sections/NpmDownloads";
import SectionHeader from "@/components/ui/SectionHeader";
import Pausable from "@/components/project-visuals/Pausable";
import { visuals } from "@/components/project-visuals/visuals";
import { projects, type Project } from "@/lib/data";

const primaryHref = (p: Project) => p.links.live ?? p.links.package ?? p.links.code;

function ProjectLinks({ project }: { project: Project }) {
  const { live, code, package: pkg } = project.links;
  const cls =
    "group inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm text-fg transition-colors hover:border-accent/60 hover:text-accent";
  return (
    <div data-track="project_open" data-track-slug={project.slug} data-track-source="card" className="flex flex-wrap gap-2">
      {live && (
        <a href={live} data-track-kind="live" target="_blank" rel="noopener noreferrer" data-magnetic="0.25" className={cls}>
          Visit site <ArrowUpRight size={15} className="transition-transform duration-500 ease-bounce group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </a>
      )}
      {pkg && (
        <a href={pkg} data-track-kind="npm" target="_blank" rel="noopener noreferrer" data-magnetic="0.25" className={cls}>
          <Package size={15} aria-hidden /> npm package
        </a>
      )}
      {code && (
        <a href={code} data-track-kind="code" target="_blank" rel="noopener noreferrer" data-magnetic="0.25" className={cls}>
          <Code2 size={15} aria-hidden /> Source
        </a>
      )}
    </div>
  );
}

function VisualFrame({ project, className = "" }: { project: Project; className?: string }) {
  const Visual = visuals[project.visual];
  const href = primaryHref(project);
  return (
    <a
      href={href}
      data-track="project_open"
      data-track-slug={project.slug}
      data-track-source="card"
      data-track-kind="preview"
      target="_blank"
      rel="noopener noreferrer"
      data-cursor="Open"
      data-tilt
      aria-label={`Open ${project.name}`}
      tabIndex={-1}
      className={`sheen relative block overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_40px_100px_-40px_rgba(0,0,0,0.8)] ${className}`}
    >
      <Pausable className="h-full w-full">
        <Visual />
      </Pausable>
    </a>
  );
}

export default function Work() {
  const [active, setActive] = useState(0);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActive(Number((e.target as HTMLElement).dataset.index));
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    itemRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const current = projects[active];

  return (
    <section id="work" aria-labelledby="work-title" className="relative border-t border-line py-28 md:py-40">
      <div className="container-page">
        <SectionHeader
          id="work-title"
          route="/work"
          title="Selected work"
          intro="Personal projects I designed, built and shipped on my own, each with the number that mattered most."
        />

        <div className="mt-16 grid grid-cols-[minmax(0,1fr)] gap-16 lg:mt-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
          <ol className="space-y-24 lg:space-y-0">
            {projects.map((p, i) => (
              <li
                key={p.slug}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                data-index={i}
                className="flex flex-col justify-center lg:min-h-[78vh]"
              >
                <article
                  aria-labelledby={`project-${p.slug}`}
                  className={`transition-opacity duration-500 ${i === active ? "lg:opacity-100" : "lg:opacity-35"}`}
                >
                  <VisualFrame project={p} className="mb-8 aspect-[4/3] lg:hidden" />

                  <p className="text-sm text-muted">{p.context}</p>
                  <h3 id={`project-${p.slug}`} className="type-h3 mt-2">
                    {p.name}
                  </h3>
                  <p className="mt-4 text-xl leading-snug text-fg">{p.summary}</p>
                  <p className="mt-4 max-w-[60ch] text-muted">{p.description}</p>

                  {p.metric && (
                    <div className="mt-7 flex items-baseline gap-4 border-l-2 border-accent pl-4">
                      <span className="num text-3xl font-medium text-accent">{p.metric.value}</span>
                      <span className="text-sm text-muted">{p.metric.label}</span>
                    </div>
                  )}

                  {p.npm && <NpmDownloads name={p.npm.name} since={p.npm.since} />}

                  <p className="mt-6 text-sm text-muted">
                    <span className="sr-only">Built with </span>
                    {p.tags.join(", ")}
                  </p>

                  <div className="mt-6">
                    <ProjectLinks project={p} />
                  </div>
                </article>
              </li>
            ))}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-28">
              <div className="relative aspect-[4/3] max-h-[calc(100svh-13rem)] w-full">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={current.slug}
                    className="absolute inset-0"
                    initial={{ opacity: 0, y: 24, scale: 0.98, filter: "blur(8px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -24, scale: 0.98, filter: "blur(8px)" }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <VisualFrame project={current} className="h-full" />
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-6 flex items-center gap-2" aria-hidden>
                {projects.map((p, i) => (
                  <span
                    key={p.slug}
                    className={`h-1 rounded-full transition-all duration-500 ${
                      i === active ? "w-8 bg-accent" : "w-3 bg-line"
                    }`}
                  />
                ))}
                <span className="ml-3 text-sm text-muted">{current.name}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
