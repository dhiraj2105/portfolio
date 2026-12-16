import "server-only";

import { catchUp } from "@/lib/server/analytics/rollup";
import { verifySession } from "@/lib/server/auth/dal";
import { dbTarget } from "@/lib/server/db";

// Admin data functions check the session themselves, so no query can run
// without one, whoever calls them (analytics_roadmap.md 9.3).

export async function getOverview() {
  const { db, adminId, sessionId } = await verifySession();
  // No cron: opening the dashboard summarises any finished days still missing.
  const rollup = await catchUp(db);
  const lastDay = await db
    .collection<{ _id: string; day: string; doneAt: Date }>("rollup_state")
    .find({}, { sort: { day: -1 }, limit: 1 })
    .next();
  const since = new Date(Date.now() - 24 * 60 * 60_000);
  const [events, last24h, sessions] = await Promise.all([
    db.collection("raw_events").estimatedDocumentCount(),
    db.collection("raw_events").countDocuments({ ts: { $gte: since }, "m.n": "pageview" }),
    db
      .collection<{ _id: string; createdAt: Date; lastSeenAt: Date; device: string; country?: string }>("sessions")
      .find({ adminId, expiresAt: { $gt: new Date() } }, { sort: { lastSeenAt: -1 } })
      .toArray(),
  ]);
  return {
    database: dbTarget,
    events,
    pageviews24h: last24h,
    rollup: { done: rollup.done.length, remaining: rollup.remaining, lastDay: lastDay?.day ?? null },
    // Only what the page shows: no token hashes leave this function.
    sessions: sessions.map((s) => ({
      current: s._id === sessionId,
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      device: s.device,
      country: s.country,
    })),
  };
}
