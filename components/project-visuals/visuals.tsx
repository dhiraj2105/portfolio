import type { CSSProperties } from "react";

import type { VisualKey } from "@/lib/data";

/*
 * Illustrative "product shots" drawn in HTML/SVG, not screenshots. Each uses
 * at most one looping CSS animation; wrap in <Pausable> so they stop off
 * screen.
 */

const frame = "relative h-full w-full overflow-hidden bg-[#0a0a0a] p-5 md:p-7 text-[13px]";
const panel = "rounded-xl border border-line bg-canvas/60";

function TradingVisual() {
  const rows = [
    ["09:15:02.114", "NIFTY FUT", "BUY", "312 ms"],
    ["09:15:02.471", "BANKNIFTY", "SELL", "287 ms"],
    ["09:15:03.020", "RELIANCE", "BUY", "301 ms"],
    ["09:15:03.388", "INFY", "BUY", "296 ms"],
    ["09:15:03.912", "HDFCBANK", "SELL", "309 ms"],
    ["09:15:04.240", "TCS", "BUY", "284 ms"],
  ];
  const bars = [0.9, 0.75, 0.55, 0.42, 0.38, 0.36, 0.4, 0.35, 0.33, 0.37, 0.34, 0.32];
  return (
    <div className={`${frame} grid grid-rows-[auto_1fr] gap-4`}>
      <div className={`${panel} p-4`}>
        <div className="flex items-baseline justify-between">
          <span className="text-muted">Execution latency, last 12 deploys</span>
          <span className="num text-accent">−62%</span>
        </div>
        <div className="mt-4 flex h-20 items-end gap-1.5">
          {bars.map((b, i) => (
            <div
              key={i}
              className={`flex-1 rounded-sm ${i < 3 ? "bg-muted/40" : "bg-accent/80"}`}
              style={{ height: `${b * 100}%` }}
            />
          ))}
        </div>
      </div>
      <div className={`${panel} relative overflow-hidden`}>
        <div className="absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-[#0a0a0a] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 z-10 h-10 bg-gradient-to-t from-[#0a0a0a] to-transparent" />
        <div className="num animate-[ticker_9s_linear_infinite] px-4 py-2">
          {[...rows, ...rows].map(([t, sym, side, lat], i) => (
            <div key={i} className="grid grid-cols-[1.3fr_1fr_0.6fr_0.7fr] gap-2 border-b border-line/50 py-2.5 text-[12px]">
              <span className="text-muted">{t}</span>
              <span className="text-fg">{sym}</span>
              <span className={side === "BUY" ? "text-cool" : "text-accent"}>{side}</span>
              <span className="text-right text-fg/80">{lat}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MemoryOSVisual() {
  const pts = [
    [12, 20], [22, 64], [30, 34], [38, 78], [46, 18], [52, 52], [60, 30],
    [64, 70], [72, 44], [80, 22], [84, 62], [90, 38], [18, 44], [42, 46], [70, 84],
  ];
  const q = [55, 45];
  const near = [5, 13, 8];
  return (
    <div className={`${frame} flex flex-col gap-4`}>
      <div className={`${panel} flex items-center gap-3 px-4 py-3`}>
        <span className="text-muted">query</span>
        <span className="truncate text-fg">“what did we decide about the cache TTL?”</span>
      </div>
      <div className={`${panel} relative flex-1`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {near.map((n) => (
            <line key={n} x1={q[0]} y1={q[1]} x2={pts[n][0]} y2={pts[n][1]} stroke="#58F29A" strokeOpacity="0.55" strokeWidth="0.35" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {pts.map(([x, y], i) => (
          <span
            key={i}
            className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${near.includes(i) ? "bg-accent" : "bg-cool/40"}`}
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        ))}
        <span className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${q[0]}%`, top: `${q[1]}%` }}>
          <span className="absolute inset-0 h-3 w-3 animate-[pulse-ring_2.4s_ease-out_infinite] rounded-full border border-accent" />
          <span className="block h-3 w-3 rounded-full bg-fg" />
        </span>
      </div>
      <div className="num flex justify-between text-[12px] text-muted">
        <span>top-k 3 of 10,240 vectors</span>
        <span className="text-accent">context −30%</span>
      </div>
    </div>
  );
}

function MiniUrlVisual() {
  const path = "M 40 70 C 140 70, 160 150, 260 150 S 380 70, 480 70";
  return (
    <div className={`${frame} flex flex-col justify-between`}>
      <div className={`${panel} flex items-center justify-between px-4 py-3`}>
        <span className="num truncate text-fg">/<span className="text-accent">x7Kq2</span></span>
        <span className="text-muted">301 → destination</span>
      </div>
      <div className="relative my-4 flex-1">
        <svg viewBox="0 0 520 220" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
          <path d={path} fill="none" stroke="#1f1f1f" strokeWidth="2" strokeDasharray="4 6" />
          {[
            [40, 70, "Request"],
            [260, 150, "Redis hit"],
            [480, 70, "Redirect"],
          ].map(([x, y, label]) => (
            <g key={label as string}>
              <circle cx={x as number} cy={y as number} r="9" fill="#050505" stroke="#58F29A" strokeWidth="2" />
              <text x={x as number} y={(y as number) + 34} textAnchor="middle" fill="#8a8a8a" fontSize="15" fontFamily="var(--font-geist)">{label}</text>
            </g>
          ))}
        </svg>
        <span
          className="absolute left-0 top-0 h-3 w-3 rounded-full bg-accent shadow-[0_0_16px_#58F29A] animate-[travel_2.6s_cubic-bezier(.6,0,.4,1)_infinite]"
          style={{ offsetPath: `path("${path}")`, offsetRotate: "0deg", scale: "var(--s, 1)" } as CSSProperties}
        />
      </div>
      <div className="num grid grid-cols-3 gap-3 text-[12px]">
        {[["p50", "84 ms"], ["DB reads", "−40%"], ["load", "500 rpm"]].map(([k, v]) => (
          <div key={k} className={`${panel} px-3 py-2.5`}>
            <div className="text-muted">{k}</div>
            <div className="mt-1 text-[15px] text-fg">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MenPackVisual() {
  const tree = ["src/", "  config/", "  controllers/", "  middleware/", "  models/", "  routes/", "  app.ts", ".github/workflows/release.yml", "package.json"];
  return (
    <div className={frame}>
      <div className={`${panel} h-full overflow-hidden`}>
        <div className="flex gap-1.5 border-b border-line px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
        </div>
        <div className="num space-y-1 p-5 text-[12.5px] leading-relaxed">
          <div><span className="text-accent">$</span> <span className="text-fg">npx men-pack my-api</span></div>
          <div className="text-muted">✓ scaffolded in 1.8s</div>
          <div className="pt-2">
            {tree.map((l) => (
              <div key={l} className={l.endsWith("/") ? "text-cool" : "text-fg/80"} style={{ whiteSpace: "pre" }}>
                {l}
              </div>
            ))}
          </div>
          <div className="pt-2">
            <span className="text-accent">$</span>{" "}
            <span className="inline-block h-4 w-2 translate-y-0.5 bg-fg animate-[blink_1.1s_steps(1)_infinite]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function MyApiVisual() {
  const reqs = [0.55, 0.7, 0.62, 0.95, 1.2, 1.35, 0.9, 0.8, 1.15, 0.6, 0.72, 1.28, 0.66, 0.5, 0.84, 1.1];
  return (
    <div className={`${frame} flex flex-col gap-4`}>
      <div className="flex items-baseline justify-between">
        <span className="text-muted">client 203.0.113.7, requests per second</span>
        <span className="num text-fg">limit 100</span>
      </div>
      <div className={`${panel} relative flex-1 px-4 pb-4 pt-6`}>
        <div className="absolute inset-x-4 top-[38%] border-t border-dashed border-accent/70">
          <span className="num absolute -top-5 right-0 text-[11px] text-accent">100 req/s</span>
        </div>
        <div className="flex h-full items-end gap-1.5">
          {reqs.map((r, i) => {
            const capped = Math.min(r, 1);
            return (
              <div key={i} className="relative flex h-full flex-1 flex-col justify-end">
                {r > 1 && (
                  <div className="w-full rounded-t-sm bg-muted/25" style={{ height: `${(r - 1) * 62}%` }} />
                )}
                <div
                  className="w-full origin-bottom rounded-sm bg-cool/80 animate-[bar_2.8s_ease-in-out_infinite]"
                  style={{ height: `${capped * 62}%`, animationDelay: `${i * -0.17}s`, "--from": 0.85, "--to": 1 } as CSSProperties}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="num flex justify-between text-[12px] text-muted">
        <span>20 concurrent clients</span>
        <span className="text-accent">0 dropped</span>
      </div>
    </div>
  );
}

function AlgoVisualVisual() {
  const arr = [38, 72, 21, 90, 55, 64, 12, 47, 81, 30];
  return (
    <div className={`${frame} flex flex-col gap-4`}>
      <div className="flex items-baseline justify-between">
        <span className="text-muted">Quick sort, partition step 3</span>
        <span className="num text-fg">pivot 47</span>
      </div>
      <div className={`${panel} flex flex-1 items-end gap-2 px-4 pb-10 pt-6`}>
        {arr.map((v, i) => {
          const isI = i === 2;
          const isJ = i === 6;
          const pivot = i === 7;
          return (
            <div key={i} className="relative flex h-full flex-1 flex-col items-center justify-end">
              <div
                className={`w-full rounded-t-md ${pivot ? "bg-accent" : isI || isJ ? "bg-cool" : "bg-muted/30"} ${isI || isJ ? "animate-[bar_1.8s_ease-in-out_infinite]" : ""} origin-bottom`}
                style={{ height: `${v}%`, "--from": 0.92, "--to": 1 } as CSSProperties}
              />
              <span className="num absolute -bottom-7 text-[11px] text-muted">{v}</span>
              {(isI || isJ) && (
                <span className="num absolute -top-6 text-[11px] text-cool">{isI ? "i" : "j"}</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="num flex gap-6 text-[12px] text-muted">
        <span>comparisons 14</span>
        <span>swaps 4</span>
      </div>
    </div>
  );
}

export const visuals: Record<VisualKey, () => React.JSX.Element> = {
  trading: TradingVisual,
  memoryos: MemoryOSVisual,
  miniurl: MiniUrlVisual,
  menpack: MenPackVisual,
  myapi: MyApiVisual,
  algovisual: AlgoVisualVisual,
};
