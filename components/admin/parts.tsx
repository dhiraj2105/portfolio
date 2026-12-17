// Server-rendered dashboard pieces: cards, stat tiles, bar lists, funnel,
// histogram, the range/filter toolbar. No client JS: hover details use the
// values printed beside each mark, and every chart has a table twin.
import Link from "next/link";

import {
  FILTER_KEYS,
  fmtDay,
  FILTER_LABELS,
  PRESETS,
  withParams,
  type Filters,
  type FilterKey,
  type Range,
  type SearchParams,
} from "@/lib/admin/range";

// ---------- formatting ----------

export const int = (n: number) => Math.round(n).toLocaleString("en-US");
export const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");
export function duration(s: number) {
  if (!Number.isFinite(s) || s <= 0) return "0s";
  s = Math.round(s);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m ${s % 60}s` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
export function countryName(code: string) {
  if (code === "unknown") return "Unknown";
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}
const languageNames = new Intl.DisplayNames(["en"], { type: "language" });
export function languageName(code: string) {
  try {
    return languageNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export const CHANNEL_LABELS: Record<string, string> = {
  search: "Search",
  ai: "AI assistants",
  social: "Social",
  code: "Code (GitHub, npm)",
  campaign: "Campaigns",
  referral: "Other sites",
  direct: "Direct",
};

/** Labels for the six engaged-time buckets (rollup ENGAGED_BUCKETS: 10, 30, 60, 180, 600 s). */
export const TIME_BUCKETS = ["< 10s", "10–30s", "30–60s", "1–3m", "3–10m", "10m +"];

// ---------- layout ----------

export function Card({
  title,
  children,
  className = "",
  aside,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  aside?: React.ReactNode;
}) {
  return (
    <section className={`min-w-0 rounded-2xl border border-line bg-surface p-5 ${className}`}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-medium text-fg">{title}</h2>
        {aside && <div className="text-xs text-muted">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-sm text-muted">{children}</p>;
}

// ---------- stat tiles ----------

export function StatTile({
  label,
  value,
  current,
  previous,
  upIsGood = true,
  hint,
}: {
  label: string;
  value: string;
  current: number;
  previous: number | null;
  upIsGood?: boolean;
  hint?: string;
}) {
  let delta: React.ReactNode = <span className="text-dim">no earlier data</span>;
  if (previous !== null && previous > 0) {
    const change = (current - previous) / previous;
    const r = Math.round(change * 100);
    const good = r === 0 ? null : r > 0 === upIsGood;
    delta = (
      <span className={good === null ? "text-muted" : good ? "text-accent" : "text-muted"}>
        <span aria-hidden>{r > 0 ? "↑" : r < 0 ? "↓" : "→"}</span> {r > 0 ? "+" : ""}
        {r}%<span className="sr-only">{good === null ? "" : good ? ", better" : ", worse"}</span>
      </span>
    );
  } else if (previous === 0 && current > 0) {
    delta = <span className="text-muted">new this period</span>;
  }
  return (
    <div className="min-w-0 bg-surface p-4 sm:p-5">
      <p className="text-xs text-muted" title={hint}>
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-fg">{value}</p>
      <p className="num mt-1 text-xs">{delta}</p>
    </div>
  );
}

// ---------- bar list ----------

export type BarRow = { key: string; label: React.ReactNode; value: number; href?: string; note?: string };

/**
 * Ranked rows with a thin bar under each label (share of the largest row).
 * The value is printed, so the bar never gates the number.
 */
export function BarList({
  rows,
  valueLabel,
  empty,
  limit = 8,
  total,
}: {
  rows: BarRow[];
  valueLabel: string;
  empty: React.ReactNode;
  limit?: number;
  total?: number;
}) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  const shown = rows.slice(0, limit);
  const max = Math.max(...shown.map((r) => r.value), 1);
  const rest = rows.slice(limit);
  return (
    <div>
      <div className="mb-2 flex justify-between text-xs text-dim">
        <span />
        <span>{valueLabel}</span>
      </div>
      <ol className="space-y-2.5">
        {shown.map((r) => {
          const inner = (
            <>
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-sm text-fg" title={typeof r.label === "string" ? r.label : r.key}>
                  {r.label}
                  {r.note && <span className="ml-2 text-xs text-muted">{r.note}</span>}
                </span>
                <span className="num shrink-0 text-sm tabular-nums text-fg">
                  {int(r.value)}
                  {total !== undefined && <span className="ml-2 text-xs text-muted">{pct(r.value, total)}</span>}
                </span>
              </span>
              <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-full bg-line">
                <span
                  className="block h-full rounded-full bg-accent/70 transition-colors group-hover:bg-accent"
                  style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%` }}
                />
              </span>
            </>
          );
          return (
            <li key={r.key}>
              {r.href ? (
                <Link href={r.href} className="group block rounded-md outline-none focus-visible:ring-1 focus-visible:ring-accent/60" title="Filter by this">
                  {inner}
                </Link>
              ) : (
                <div className="group">{inner}</div>
              )}
            </li>
          );
        })}
      </ol>
      {rest.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs text-muted hover:text-fg">{rest.length} more</summary>
          <ol className="mt-2 space-y-1">
            {rest.map((r) => (
              <li key={r.key} className="flex justify-between gap-3 text-sm">
                {r.href ? (
                  <Link href={r.href} className="min-w-0 truncate text-muted hover:text-fg">
                    {r.label}
                  </Link>
                ) : (
                  <span className="min-w-0 truncate text-muted">{r.label}</span>
                )}
                <span className="num tabular-nums text-muted">{int(r.value)}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

// ---------- funnel ----------

export function Funnel({ steps, empty }: { steps: { label: string; value: number }[]; empty: React.ReactNode }) {
  const top = steps[0]?.value ?? 0;
  if (!top) return <Empty>{empty}</Empty>;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-fg">{s.label}</span>
            <span className="num tabular-nums text-fg">
              {int(s.value)} <span className="ml-1 text-xs text-muted">{i === 0 ? "100%" : pct(s.value, top)}</span>
            </span>
          </div>
          <span aria-hidden className="mt-1 block h-2 overflow-hidden rounded-full bg-line">
            <span className="block h-full rounded-r-full bg-accent/70" style={{ width: `${Math.max(1, (s.value / top) * 100)}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

// ---------- histogram ----------

/** Columns from a shared baseline, 4px rounded caps, value in the hover title and in the table twin. */
export function Histogram({ bins, empty, unit }: { bins: { label: string; value: number }[]; empty: React.ReactNode; unit: string }) {
  const total = bins.reduce((a, b) => a + b.value, 0);
  if (!total) return <Empty>{empty}</Empty>;
  const max = Math.max(...bins.map((b) => b.value));
  const W = 360;
  const H = 140;
  const bw = W / bins.length;
  const colW = Math.min(22, bw - 8);
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="block h-auto w-full" role="img" aria-label={`Distribution of ${unit}; a table follows.`}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="#1c1c1c" strokeWidth="1" />
        {bins.map((b, i) => {
          const h = b.value ? Math.max(3, (b.value / max) * (H - 18)) : 0;
          const x = i * bw + (bw - colW) / 2;
          const r = Math.min(4, h);
          return (
            <g key={b.label}>
              <title>{`${b.label}: ${int(b.value)} (${pct(b.value, total)})`}</title>
              {h > 0 && (
                <path
                  d={`M${x},${H}V${H - h + r}Q${x},${H - h} ${x + r},${H - h}H${x + colW - r}Q${x + colW},${H - h} ${x + colW},${H - h + r}V${H}Z`}
                  fill="#58f29a"
                  fillOpacity={b.value === max ? 0.9 : 0.55}
                />
              )}
              <rect x={i * bw} y="0" width={bw} height={H} fill="transparent" />
              <text x={i * bw + bw / 2} y={H + 15} textAnchor="middle" className="num fill-dim text-[10px]">
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-xs text-muted hover:text-fg">Show as table</summary>
        <table className="mt-2 w-full text-left text-xs">
          <tbody className="num">
            {bins.map((b) => (
              <tr key={b.label} className="border-t border-line">
                <td className="py-1">{b.label}</td>
                <td className="py-1 text-right">{int(b.value)}</td>
                <td className="py-1 text-right text-muted">{pct(b.value, total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

// ---------- toolbar: range + filters ----------

export function Toolbar({ sp, range, filters, clamped }: { sp: SearchParams; range: Range; filters: Filters; clamped: boolean }) {
  const active = FILTER_KEYS.filter((k) => filters[k]);
  return (
    <div className="mb-8 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Date range" className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1">
          {PRESETS.map((p) => {
            const on = range.preset === p.id;
            return (
              <Link
                key={p.id}
                href={withParams(sp, { range: p.id, from: undefined, to: undefined })}
                aria-current={on ? "true" : undefined}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs transition-colors ${on ? "bg-fg text-canvas" : "text-muted hover:text-fg"}`}
              >
                {p.label}
              </Link>
            );
          })}
        </nav>
        <details className="group relative">
          <summary
            className={`cursor-pointer list-none rounded-full border px-3 py-2 text-xs transition-colors ${range.preset === "custom" ? "border-fg text-fg" : "border-line text-muted hover:text-fg"}`}
          >
            {range.preset === "custom" ? range.label : "Custom"}
          </summary>
          <form className="absolute left-0 z-20 mt-2 flex flex-wrap items-end gap-3 rounded-xl border border-line bg-raised p-4 text-xs shadow-xl">
            {FILTER_KEYS.filter((k) => filters[k]).map((k) => (
              <input key={k} type="hidden" name={k} value={filters[k]} />
            ))}
            <label className="text-muted">
              From
              <input type="date" name="from" defaultValue={range.from} required className="mt-1 block rounded-md border border-line bg-surface px-2 py-1.5 text-fg [color-scheme:dark]" />
            </label>
            <label className="text-muted">
              To
              <input type="date" name="to" defaultValue={range.to} required className="mt-1 block rounded-md border border-line bg-surface px-2 py-1.5 text-fg [color-scheme:dark]" />
            </label>
            <button type="submit" className="rounded-full bg-fg px-3 py-1.5 font-medium text-canvas">
              Apply
            </button>
          </form>
        </details>
        <span className="num ml-auto hidden text-xs text-dim sm:inline" title="The ↑/↓ changes and the grey chart line compare with this period">
          {range.days.length === 1
            ? `vs the day before (${fmtDay(range.prevFrom)})`
            : `vs the previous ${range.days.length} days (${fmtDay(range.prevFrom)} – ${fmtDay(range.prevTo, range.prevFrom.slice(0, 4) !== range.to.slice(0, 4))})`}
        </span>
      </div>
      {(active.length > 0 || clamped) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {active.map((k: FilterKey) => (
            <Link
              key={k}
              href={withParams(sp, { [k]: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-fg hover:border-accent"
              aria-label={`Remove filter ${FILTER_LABELS[k]}: ${filters[k]}`}
            >
              <span className="text-muted">{FILTER_LABELS[k]}</span>
              {k === "country" ? countryName(filters[k]!) : k === "channel" ? (CHANNEL_LABELS[filters[k]!] ?? filters[k]) : filters[k]}
              <span aria-hidden className="text-muted">×</span>
            </Link>
          ))}
          {active.length > 1 && (
            <Link href={withParams(sp, Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])))} className="text-muted hover:text-fg">
              Clear all
            </Link>
          )}
          {clamped && <span className="text-muted">With filters, only the last 92 days of the range are used.</span>}
        </div>
      )}
    </div>
  );
}
