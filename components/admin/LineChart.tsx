"use client";

// Trend chart: one series (accent) against the previous period (grey context),
// hand-made SVG. 2px lines, 10% area wash, hairline grid, crosshair + one
// tooltip for both series, keyboard-steppable, and a table view underneath.
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type LinePoint = { label: string; value: number; prev?: number; prevLabel?: string };

// The site palette (app/globals.css); SVG attributes need literal colours.
const C = { accent: "#58f29a", cool: "#b4b4b4", line: "#1c1c1c", dim: "#4d4d4d", canvas: "#050505" };

const PAD = { l: 40, r: 12, t: 12, b: 26 };

function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
const fmt = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString("en-US"));

export default function LineChart({
  points,
  metric,
  currentLabel,
  previousLabel,
}: {
  points: LinePoint[];
  metric: string;
  currentLabel: string;
  previousLabel: string;
}) {
  const id = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  // Draw at the real width, so text stays 11px on a phone and on a wide screen.
  const [W, setW] = useState(720);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = Math.round(Math.min(280, Math.max(190, W * 0.3)));
  const [hover, setHover] = useState<number | null>(null);
  const hasPrev = points.some((p) => p.prev !== undefined);

  const { x, y, ticks, path, area, prevPath } = useMemo(() => {
    const max = niceMax(Math.max(1, ...points.map((p) => Math.max(p.value, p.prev ?? 0))));
    const n = points.length;
    const x = (i: number) => PAD.l + (n === 1 ? (W - PAD.l - PAD.r) / 2 : (i * (W - PAD.l - PAD.r)) / (n - 1));
    const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
    const line = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    const path = line(points.map((p) => p.value));
    const area = `${path}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
    const prevPath = hasPrev ? line(points.map((p) => p.prev ?? 0)) : "";
    return { x, y, ticks: [0, max / 2, max], path, area, prevPath };
  }, [points, hasPrev, W, H]);

  // Label the x axis sparsely: one label per ~90px.
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(W / 90))));

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const n = points.length;
    const i = n === 1 ? 0 : Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setHover((h) => Math.max(0, Math.min(points.length - 1, (h ?? points.length - 1) + (e.key === "ArrowRight" ? 1 : -1))));
  };

  const h = hover === null ? null : points[hover];
  const tipLeft = hover === null ? 0 : (x(hover) / W) * 100;

  return (
    <figure className="m-0">
      <figcaption className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-4 rounded-full bg-accent" />
          {currentLabel}
        </span>
        {hasPrev && (
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-4 rounded-full bg-cool/60" />
            {previousLabel}
          </span>
        )}
      </figcaption>
      <div ref={boxRef} className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full touch-pan-y select-none outline-none focus-visible:ring-1 focus-visible:ring-accent/60"
          role="img"
          aria-label={`${metric}, ${currentLabel}. Use the arrow keys to read values; a table follows.`}
          tabIndex={0}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
        >
          <defs>
            <linearGradient id={`${id}-wash`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={C.accent} stopOpacity="0.12" />
              <stop offset="1" stopColor={C.accent} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke={C.line} strokeWidth="1" />
              <text x={PAD.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-dim text-[11px]">
                {fmt(t)}
              </text>
            </g>
          ))}
          {points.map((p, i) =>
            (i % every === 0 && points.length - 1 - i >= every * 0.6) || i === points.length - 1 ? (
              <text
                key={i}
                x={x(i)}
                y={H - 6}
                textAnchor={points.length > 1 && i === 0 ? "start" : points.length > 1 && i === points.length - 1 ? "end" : "middle"}
                className="num fill-dim text-[11px]"
              >
                {p.label}
              </text>
            ) : null,
          )}
          {hasPrev && (
            <path d={prevPath} fill="none" stroke={C.cool} strokeOpacity="0.55" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
          )}
          <path d={area} fill={`url(#${id}-wash)`} />
          <path d={path} fill="none" stroke={C.accent} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke={C.dim} strokeWidth="1" />
              <circle cx={x(hover)} cy={y(points[hover].value)} r="4.5" fill={C.accent} stroke={C.canvas} strokeWidth="2" />
            </g>
          )}
          {points.length === 1 && (
            <circle cx={x(0)} cy={y(points[0].value)} r="4" fill={C.accent} stroke={C.canvas} strokeWidth="2" />
          )}
        </svg>
        {h && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border border-line bg-raised px-3 py-2 text-xs shadow-lg"
            style={{ left: `${tipLeft}%`, transform: `translateX(${tipLeft > 60 ? "calc(-100% - 12px)" : "12px"})` }}
          >
            <div className="flex items-center gap-2">
              <span aria-hidden className="h-0.5 w-3 rounded-full bg-accent" />
              <span className="num text-sm font-medium text-fg">{h.value.toLocaleString("en-US")}</span>
              <span className="text-muted">{h.label}</span>
            </div>
            {h.prev !== undefined && (
              <div className="mt-1 flex items-center gap-2">
                <span aria-hidden className="h-0.5 w-3 rounded-full bg-cool/60" />
                <span className="num text-sm text-fg">{h.prev.toLocaleString("en-US")}</span>
                <span className="text-muted">{h.prevLabel}</span>
              </div>
            )}
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs text-muted hover:text-fg">Show as table</summary>
        <div className="mt-2 max-h-72 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-4 font-normal">When</th>
                <th className="py-1 pr-4 text-right font-normal">{metric}</th>
                {hasPrev && <th className="py-1 text-right font-normal">{previousLabel}</th>}
              </tr>
            </thead>
            <tbody className="num">
              {points.map((p, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="py-1 pr-4">{p.label}</td>
                  <td className="py-1 pr-4 text-right">{p.value.toLocaleString("en-US")}</td>
                  {hasPrev && <td className="py-1 text-right text-muted">{p.prev?.toLocaleString("en-US") ?? ""}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
