// Dashboard date ranges and filters, kept in the URL (analytics_roadmap.md
// section 10). Pure functions, safe on server and client. Days are IST.
//   ?range=today|yesterday|7d|30d|90d|12m   or   ?from=YYYY-MM-DD&to=YYYY-MM-DD
//   &page=/blog&country=IN&device=mobile&channel=search&referrer=google.com

export const PRESETS = [
  { id: "today", label: "Today", days: 1 },
  { id: "yesterday", label: "Yesterday", days: 1 },
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
  { id: "12m", label: "12 months", days: 365 },
] as const;

export type PresetId = (typeof PRESETS)[number]["id"];
export const DEFAULT_PRESET: PresetId = "30d";

export const FILTER_KEYS = ["page", "country", "device", "channel", "referrer"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export type Filters = Partial<Record<FilterKey, string>>;

export const FILTER_LABELS: Record<FilterKey, string> = {
  page: "Page",
  country: "Country",
  device: "Device",
  channel: "Channel",
  referrer: "Referrer",
};

/** Ranges with a filter are computed from raw events, so they are capped. */
export const MAX_FILTERED_DAYS = 92;

export type Range = {
  preset: PresetId | "custom";
  from: string; // inclusive, IST day
  to: string; // inclusive, IST day
  days: string[];
  prevFrom: string;
  prevTo: string;
  label: string;
};

export type SearchParams = Record<string, string | string[] | undefined>;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const ONE = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export const istToday = (now = new Date()) => new Date(now.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const span = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
const valid = (d: string | undefined): d is string => !!d && DAY_RE.test(d) && !Number.isNaN(Date.parse(d));

export function fmtDay(day: string, withYear = false) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
    timeZone: "UTC",
  });
}

export function parseRange(sp: SearchParams, now = new Date()): Range {
  const today = istToday(now);
  let from: string;
  let to: string;
  let preset: Range["preset"];
  const f = ONE(sp.from);
  const t = ONE(sp.to);
  if (valid(f) && valid(t) && f <= t) {
    preset = "custom";
    from = f < addDays(today, -730) ? addDays(today, -730) : f;
    to = t > today ? today : t;
    if (from > to) from = to;
  } else {
    const p = PRESETS.find((x) => x.id === ONE(sp.range)) ?? PRESETS.find((x) => x.id === DEFAULT_PRESET)!;
    preset = p.id;
    to = p.id === "yesterday" ? addDays(today, -1) : today;
    from = addDays(to, -(p.days - 1));
  }
  const n = span(from, to);
  const days = Array.from({ length: n }, (_, i) => addDays(from, i));
  const label =
    preset === "custom"
      ? `${fmtDay(from, true)} to ${fmtDay(to, true)}`
      : PRESETS.find((x) => x.id === preset)!.label;
  return { preset, from, to, days, prevFrom: addDays(from, -n), prevTo: addDays(from, -1), label };
}

export function parseFilters(sp: SearchParams): Filters {
  const out: Filters = {};
  for (const k of FILTER_KEYS) {
    const v = ONE(sp[k])?.trim();
    if (v && v.length <= 200) out[k] = v;
  }
  return out;
}

/** The current URL's query with some keys changed (undefined removes a key). */
export function withParams(sp: SearchParams, changes: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const one = ONE(v);
    if (one !== undefined && !(k in changes)) q.set(k, one);
  }
  for (const [k, v] of Object.entries(changes)) if (v !== undefined) q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : "?";
}
