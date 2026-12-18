"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";

import { useMediaQuery } from "@/lib/hooks/useInView";
import { track } from "@/lib/analytics/client";
import { edges, nodes, type JourneyKind, type NodeId, type SysNode } from "./system";

// WebGL is not needed for first paint; load it after hydration.
const PacketLayer = dynamic(() => import("./PacketLayer"), { ssr: false });

// When the CSS intro (.map-node / .map-late in globals.css) has settled, in ms
// from navigation start. Packets start flowing then.
const INTRO_MS = 2300;

// Each node starts in a small pile at the map's centre, not on one exact point.
const pile = (i: number) => {
  const a = i * 2.4;
  const r = 4 + i * 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
};

function Inspector({ node, id, className = "" }: { node: SysNode; id: string; className?: string }) {
  return (
    <div id={id} aria-live="polite" className={className}>
      <p className="num text-xs text-accent">{node.tech}</p>
      <p className="mt-1.5 font-medium text-fg">{node.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{node.body}</p>
      {node.link && (
        <a
          href={node.link.href}
          {...(node.link.href.startsWith("#project-")
            ? { "data-track": "project_open", "data-track-slug": node.link.href.slice(9), "data-track-source": "map" }
            : { "data-track": "map_link" })}
          data-magnetic="0.25"
          className="group mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1.5 text-sm text-fg transition-colors hover:border-accent/60"
        >
          {node.link.label}
          <ArrowDown size={14} className="transition-transform duration-500 ease-bounce group-hover:translate-y-0.5" aria-hidden />
        </a>
      )}
    </div>
  );
}

export default function SystemMap() {
  const [hovered, setHovered] = useState<NodeId | null>(null);
  const [pinned, setPinned] = useState<NodeId>("redis");
  const activeRef = useRef<NodeId | null>(null);
  const vertical = useMediaQuery("(max-width: 639px)");
  const [introDone, setIntroDone] = useState(false);
  const verticalRef = useRef(vertical);
  const dotRefs = useRef<Partial<Record<NodeId, HTMLSpanElement | null>>>({});
  const stats = useRef({ total: 0, hit: 0, miss: 0 });
  const totalRef = useRef<HTMLSpanElement>(null);
  const ratioRef = useRef<HTMLSpanElement>(null);

  const shown = nodes.find((n) => n.id === (hovered ?? pinned))!;

  const hover = (id: NodeId | null) => {
    activeRef.current = id;
    setHovered(id);
  };

  const ping = useCallback((id: NodeId) => {
    dotRefs.current[id]?.animate(
      [
        { boxShadow: "0 0 0 0 rgba(88,242,154,0.7)", backgroundColor: "var(--c-accent)" },
        { boxShadow: "0 0 0 6px rgba(88,242,154,0)", backgroundColor: "var(--c-dim)" },
      ],
      { duration: 650, easing: "ease-out" },
    );
  }, []);

  const done = useCallback((kind: JourneyKind) => {
    const s = stats.current;
    s.total++;
    if (kind === "hit") s.hit++;
    if (kind === "miss") s.miss++;
  }, []);

  useEffect(() => {
    verticalRef.current = vertical;
  }, [vertical]);

  // Hold the packets back until the nodes have spread to their places.
  useEffect(() => {
    const id = setTimeout(() => setIntroDone(true), Math.max(0, INTRO_MS - performance.now()));
    return () => clearTimeout(id);
  }, []);

  // Counters update the DOM directly (no React re-render per request).
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const s = stats.current;
      if (totalRef.current) totalRef.current.textContent = s.total.toLocaleString("en-US");
      if (ratioRef.current && s.hit + s.miss > 0)
        ratioRef.current.textContent = `${Math.round((s.hit / (s.hit + s.miss)) * 100)}%`;
    }, 500);
    return () => clearInterval(id);
  }, []);

  const current = hovered ?? pinned;

  // Analytics: a component someone looked at for 600 ms (once each per visit;
  // the default pinned node only counts when hovered).
  const inspected = useRef(new Set<NodeId>());
  const looked = hovered ?? (pinned !== "redis" ? pinned : null);
  useEffect(() => {
    if (!looked || inspected.current.has(looked)) return;
    const id = setTimeout(() => {
      inspected.current.add(looked);
      track("map_inspect", { node: looked });
    }, 600);
    return () => clearTimeout(id);
  }, [looked]);
  const isLinked = (from: NodeId, to: NodeId) => from === current || to === current;

  return (
    <div
      data-tilt="4"
      data-gyro
      className="sheen relative overflow-hidden rounded-2xl border border-line bg-surface/60 shadow-[0_40px_120px_-40px_var(--c-shadow)] backdrop-blur-sm">
      <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 text-xs text-muted md:px-5">
        <span className="flex items-center gap-2">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70 [animation-duration:2s]" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
          </span>
          Hover or tap a component
        </span>
        <span className="hidden items-center gap-4 sm:flex" aria-hidden>
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-accent" /> cache hit</span>
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-fg" /> database read</span>
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-accent/50" /> async job</span>
        </span>
      </div>

      <div className="relative mx-4 my-5 aspect-[4/5] [container-type:size] sm:mx-5 sm:aspect-[16/10]" onMouseLeave={() => hover(null)}>
        {/* back plane: faint dot grid */}
        <div
          aria-hidden
          className="layer scroll-back map-late pointer-events-none absolute -inset-6 bg-[radial-gradient(circle,var(--c-dots)_1px,transparent_1.5px)] bg-[length:18px_18px] [--depth:-12] [mask-image:radial-gradient(ellipse_at_center,#000_40%,transparent_80%)]"
        />

        {/* front plane: simulated counters, top-left quadrant */}
        <dl className="layer scroll-front map-late num absolute [--depth:24] left-0 top-0 grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-[11px] text-muted md:text-xs" aria-hidden>
          <dt>requests</dt>
          <dd className="text-right text-fg"><span ref={totalRef}>0</span></dd>
          <dt>cache hit</dt>
          <dd className="text-right text-accent"><span ref={ratioRef}>–</span></dd>
          <dt className="col-span-2 text-dim">simulated traffic</dt>
        </dl>

        {/* middle plane: the diagram. Lines, packets and nodes move as one. */}
        <div className="layer absolute inset-0 [--depth:10]">
        <svg viewBox={vertical ? "0 0 80 100" : "0 0 100 80"} preserveAspectRatio="none" className="map-late absolute inset-0 h-full w-full" aria-hidden>
          {edges.map((e) => (
            <polyline
              key={`${e.from}-${e.to}`}
              points={e.pts.map(([x, y]) => (vertical ? `${y},${x}` : `${x},${y}`)).join(" ")}
              fill="none"
              stroke={isLinked(e.from, e.to) ? "var(--c-edge-on)" : "var(--c-edge)"}
              strokeWidth="1"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              style={{ transition: "stroke 0.4s ease" }}
            />
          ))}
        </svg>

        {introDone && <PacketLayer activeRef={activeRef} verticalRef={verticalRef} onPing={ping} onDone={done} />}

        <ul className="absolute inset-0" aria-label="Components of a system I build">
          {nodes.map((n, i) => {
            const on = n.id === current;
            const left = vertical ? (n.y / 80) * 100 : n.x;
            const top = vertical ? n.x : (n.y / 80) * 100;
            const [jx, jy] = pile(i);
            return (
              <li
                key={n.id}
                className="map-node absolute -translate-x-1/2 -translate-y-1/2"
                style={
                  {
                    left: `${left}%`,
                    top: `${top}%`,
                    "--n": i,
                    "--dx": `calc(${(50 - left).toFixed(2)}cqw + ${jx.toFixed(1)}px)`,
                    "--dy": `calc(${(50 - top).toFixed(2)}cqh + ${jy.toFixed(1)}px)`,
                  } as React.CSSProperties
                }
              >
                <button
                  type="button"
                  aria-pressed={n.id === pinned}
                  aria-controls="system-inspector system-inspector-m"
                  onMouseEnter={() => hover(n.id)}
                  onFocus={() => hover(n.id)}
                  onBlur={() => hover(null)}
                  onClick={() => setPinned(n.id)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 py-1 text-[11px] transition-[color,background-color,border-color,scale] duration-300 ease-bounce hover:scale-[1.06] active:scale-95 md:gap-2 md:px-2.5 md:py-1.5 md:text-[13px] ${
                    on ? "border-accent/60 bg-raised text-fg" : "border-line bg-canvas text-muted hover:text-fg"
                  }`}
                >
                  <span
                    ref={(el) => {
                      dotRefs.current[n.id] = el;
                    }}
                    className={`h-1.5 w-1.5 rounded-full ${on ? "bg-accent" : "bg-dim"}`}
                  />
                  {n.label}
                </button>
              </li>
            );
          })}
        </ul>
        </div>

        {/* inspector in the empty bottom-left quadrant on larger screens */}
        <Inspector id="system-inspector" node={shown} className="layer scroll-front map-late absolute bottom-0 left-0 hidden w-[46%] [--depth:24] xl:block" />
      </div>

      <Inspector id="system-inspector-m" node={shown} className="border-t border-line px-4 py-4 md:px-5 xl:hidden" />
    </div>
  );
}
