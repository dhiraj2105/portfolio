import "server-only";

import { verifySession } from "@/lib/server/auth/dal";
import { dbTarget } from "@/lib/server/db";

// Admin data functions check the session themselves, so no query can run
// without one, whoever calls them (analytics_roadmap.md 9.3).

/** This admin's signed-in browsers. Only what the page shows: no token hashes. */
export async function getSessions() {
  const { db, adminId, sessionId, email } = await verifySession();
  const sessions = await db
    .collection<{ _id: string; createdAt: Date; lastSeenAt: Date; device: string; country?: string }>("sessions")
    .find({ adminId, expiresAt: { $gt: new Date() } }, { sort: { lastSeenAt: -1 } })
    .toArray();
  return {
    email,
    database: dbTarget,
    sessions: sessions.map((s) => ({
      current: s._id === sessionId,
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      device: s.device,
      country: s.country,
    })),
  };
}
