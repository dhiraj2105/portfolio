import "server-only";

import { fmtDay, parseFilters, parseRange, withParams, type SearchParams } from "@/lib/admin/range";
import { getReport } from "@/lib/server/admin/report";

/** Range, filters and both periods' reports for a dashboard screen. Checks the session (via getReport). */
export async function loadScreen(searchParams: Promise<SearchParams>) {
  const sp = await searchParams;
  const range = parseRange(sp);
  const filters = parseFilters(sp);
  const { current, previous } = await getReport(range, filters);
  const filterHref = (key: string, value: string) => `${withParams(sp, { [key]: value })}`;
  return { sp, range, filters, current, previous, filterHref };
}

/** Trend points: per hour for a one-day range, else per day, aligned with the previous period. */
export function trendPoints(
  range: ReturnType<typeof parseRange>,
  current: Awaited<ReturnType<typeof getReport>>["current"],
  previous: Awaited<ReturnType<typeof getReport>>["previous"],
  metric: "visitors" | "pageviews",
) {
  if (range.days.length === 1) {
    return current.hours[metric].map((value, h) => ({
      label: `${String(h).padStart(2, "0")}:00`,
      value,
      prev: previous.hours[metric][h],
      prevLabel: `${fmtDay(range.prevFrom)} ${String(h).padStart(2, "0")}:00`,
    }));
  }
  return current.series.map((p, i) => ({
    label: fmtDay(p.day),
    value: p[metric],
    prev: previous.series[i]?.[metric],
    prevLabel: previous.series[i] ? fmtDay(previous.series[i].day) : undefined,
  }));
}
