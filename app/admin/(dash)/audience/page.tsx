import { BarList, Card, countryName, languageName, Toolbar } from "@/components/admin/parts";
import type { SearchParams } from "@/lib/admin/range";

import { loadScreen } from "../_lib/load";

export const metadata = { title: "Audience" };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const VIEWPORTS: Record<string, string> = {
  sm: "Phone (under 640px)",
  md: "Tablet (640–1023px)",
  lg: "Laptop (1024–1439px)",
  xl: "Large screen (1440px +)",
};

export default async function Audience({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { sp, range, filters, current: c, filterHref } = await loadScreen(searchParams);
  const total = c.totals.visitors;
  const L = c.lists;

  return (
    <>
      <header className="mb-6">
        <h1 className="type-h3">Audience</h1>
        <p className="mt-1 text-sm text-muted">
          {range.label}. Counted per visitor per day, from their first page view of the day. Nothing here identifies a person.
        </p>
      </header>
      <Toolbar sp={sp} range={range} filters={filters} clamped={c.clamped} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card title="Countries">
          <BarList
            valueLabel="Visitors"
            total={total}
            limit={10}
            rows={L.countries.map((r) => ({ key: r.k, label: countryName(r.k), value: r.n, href: filterHref("country", r.k) }))}
            empty="Countries come from Vercel's location headers, so they appear on the live site only."
          />
        </Card>
        <Card title="Regions">
          <BarList
            valueLabel="Visitors"
            total={total}
            limit={10}
            rows={L.regions.map((r) => {
              const [cc, ...rest] = r.k.split("-");
              return { key: r.k, label: `${rest.join("-")}, ${countryName(cc)}`, value: r.n };
            })}
            empty="Regions appear on the live site, where Vercel provides them."
          />
        </Card>
        <Card title="Devices">
          <BarList
            valueLabel="Visitors"
            total={total}
            rows={L.devices.map((r) => ({ key: r.k, label: cap(r.k), value: r.n, href: filterHref("device", r.k) }))}
            empty="Devices appear with the first visit."
          />
        </Card>
        <Card title="Screen sizes">
          <BarList
            valueLabel="Visitors"
            total={total}
            rows={L.viewports.map((r) => ({ key: r.k, label: VIEWPORTS[r.k] ?? r.k, value: r.n }))}
            empty="Screen sizes appear with the first visit."
          />
        </Card>
        <Card title="Operating systems">
          <BarList valueLabel="Visitors" total={total} rows={L.os.map((r) => ({ key: r.k, label: r.k, value: r.n }))} empty="Operating systems appear with the first visit." />
        </Card>
        <Card title="Browsers">
          <BarList valueLabel="Visitors" total={total} rows={L.browsers.map((r) => ({ key: r.k, label: r.k, value: r.n }))} empty="Browsers appear with the first visit." />
        </Card>
        <Card title="Languages" aside="Browser language, visitors">
          <BarList
            valueLabel="Visitors"
            total={total}
            rows={L.languages.map((r) => ({ key: r.k, label: languageName(r.k), value: r.n, note: r.k }))}
            empty="Languages appear with the first visit."
          />
        </Card>
      </div>
    </>
  );
}
