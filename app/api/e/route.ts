// Analytics collector: POST /api/e (project_plan/analytics_roadmap.md, section 7).
//
// Always answers 204 at once and never says why something was dropped. The
// database write happens in after(), once the response has been sent, so
// visitors never wait on MongoDB. Accepts only:
//   - the production host when writing to the production database,
//     or same-origin requests (localhost, a preview URL) for the dev database
//   - real browsers: no bots, no Global Privacy Control, not the signed-in admin
//   - at most 16 KB and 25 events, each validated against the catalog
import { after } from "next/server";

import { LIMITS, sanitize } from "@/lib/analytics/events";
import { ADMIN_SESSION_COOKIE } from "@/lib/server/auth/cookie";
import { dbConfigured, dbTarget, getDb } from "@/lib/server/db";
import { ingest } from "@/lib/server/analytics/ingest";
import { isBot, parseUA } from "@/lib/server/analytics/ua";
import { site } from "@/lib/site";

const PROD_ORIGIN = new URL(site.url).origin;

// Best-effort flood guard per server instance: 120 requests a minute per IP.
const hits = new Map<string, { n: number; t: number }>();
function limited(ip: string, now: number) {
  if (hits.size > 5000) hits.clear();
  const h = hits.get(ip);
  if (!h || now - h.t > 60_000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  return ++h.n > 120;
}

function originOf(req: Request) {
  const o = req.headers.get("origin");
  if (o && o !== "null") return o;
  try {
    return new URL(req.headers.get("referer") ?? "").origin;
  } catch {
    return null;
  }
}

function allowedOrigin(req: Request) {
  const origin = originOf(req);
  if (!origin) return false;
  if (dbTarget === "prod") return origin === PROD_ORIGIN;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

const noContent = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const h = req.headers;
  const userAgent = h.get("user-agent") ?? "";
  if (
    !dbConfigured ||
    Number(h.get("content-length") ?? 0) > LIMITS.bodyBytes ||
    !allowedOrigin(req) ||
    isBot(userAgent) ||
    h.get("sec-gpc") === "1" ||
    (h.get("cookie") ?? "").includes(`${ADMIN_SESSION_COOKIE}=`)
  ) {
    return noContent();
  }

  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "0";
  const now = Date.now();
  if (limited(ip, now)) return noContent();

  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > LIMITS.bodyBytes) return noContent();
    body = JSON.parse(text);
  } catch {
    return noContent();
  }
  if (!Array.isArray(body)) return noContent();
  const events = body.slice(0, LIMITS.events).map(sanitize).filter((e) => e !== null);
  if (!events.length) return noContent();

  const country = h.get("x-vercel-ip-country") ?? undefined;
  const region = h.get("x-vercel-ip-country-region") ?? undefined;
  const ctx = {
    ts: new Date(now),
    ip,
    userAgent,
    ua: parseUA(userAgent, h),
    geo: {
      ...(country && /^[A-Z]{2}$/.test(country) && { country }),
      ...(region && /^[A-Z0-9]{1,3}$/.test(region) && { region }),
    },
  };

  after(async () => {
    try {
      const db = await getDb();
      if (db) await ingest(db, events, ctx);
    } catch (e) {
      console.error("[analytics] write failed:", e instanceof Error ? e.message : e);
    }
  });

  return noContent();
}
