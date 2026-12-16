import "server-only";

import type { Db } from "mongodb";

import type { CleanEvent } from "@/lib/analytics/events";
import { channelOf, routeOf, type Channel } from "./referrer";
import type { UA } from "./ua";
import { istDay, visitorHash } from "./visitor";

// Turns validated events into `raw_events` documents and writes them.
// Document shape: project_plan/analytics_roadmap.md, section 6.1.

export type RequestContext = {
  ts: Date;
  ip: string;
  userAgent: string;
  ua: UA;
  geo: { country?: string; region?: string };
};

type RawEvent = {
  ts: Date;
  m: { n: string; path: string };
  route: string;
  pv: string;
  v: string;
  at_s: number;
  props: Record<string, string | number>;
  ref?: { domain?: string; channel: Channel };
  utm?: { source?: string; medium?: string; campaign?: string };
  geo: RequestContext["geo"];
  ua: UA;
  vw?: string;
};

// Inserting into a missing collection would silently create a *regular* one,
// not the time series collection with its 400-day TTL. So check once per
// server instance that scripts/db-setup.mjs has run, and refuse otherwise.
let verified = false;

async function rawEventsReady(db: Db) {
  if (verified) return true;
  const [info] = await db.listCollections({ name: "raw_events" }).toArray();
  const ok = (info as { type?: string } | undefined)?.type === "timeseries";
  if (!ok) console.error("[analytics] raw_events is missing or not a time series collection: run scripts/db-setup.mjs. Events dropped.");
  verified = ok;
  return ok;
}

function toDoc(e: CleanEvent, v: string, ctx: RequestContext): RawEvent {
  const { ref, utm_source, utm_medium, utm_campaign, vw, ...props } = e.props;
  const doc: RawEvent = {
    ts: ctx.ts,
    m: { n: e.n, path: e.p },
    route: routeOf(e.p),
    pv: e.pv,
    v,
    at_s: e.at_s,
    props,
    geo: ctx.geo,
    ua: ctx.ua,
  };
  if (vw) doc.vw = String(vw);
  // Where the visit came from: only on the first page of a visit.
  if (e.n === "pageview" && props.nav === "load") {
    const utm = { source: utm_source, medium: utm_medium, campaign: utm_campaign };
    const hasUtm = Boolean(utm_source || utm_medium || utm_campaign);
    if (hasUtm) doc.utm = Object.fromEntries(Object.entries(utm).filter(([, x]) => x)) as RawEvent["utm"];
    const domain = ref ? String(ref) : undefined;
    doc.ref = { ...(domain && { domain }), channel: channelOf(domain, hasUtm) };
  }
  return doc;
}

export async function ingest(db: Db, events: CleanEvent[], ctx: RequestContext) {
  if (!events.length || !(await rawEventsReady(db))) return;
  const v = await visitorHash(db, istDay(ctx.ts), ctx.ip, ctx.userAgent);
  await db.collection<RawEvent>("raw_events").insertMany(
    events.map((e) => toDoc(e, v, ctx)),
    { ordered: false },
  );
}
