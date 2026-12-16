import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { Db, ObjectId } from "mongodb";
import { cookies } from "next/headers";

import { ADMIN_SESSION_COOKIE } from "./cookie";

// Sessions (analytics_roadmap.md 9.2): a random 32-byte token in the
// `__Host-session` cookie; the database keeps only its SHA-256, so a leaked
// database holds no usable session. 12 hours idle or 7 days in all, whichever
// comes first; the TTL index on expiresAt removes old rows.

export const IDLE_MS = 12 * 60 * 60_000;
export const MAX_AGE_MS = 7 * 24 * 60 * 60_000;
const TOUCH_MS = 5 * 60_000;

export type Session = {
  _id: string; // sha256(token), base64url
  adminId: ObjectId;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  device: string;
  country?: string;
};

const col = (db: Db) => db.collection<Session>("sessions");
const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url");
const expiry = (createdAt: Date, now: number) => new Date(Math.min(now + IDLE_MS, createdAt.getTime() + MAX_AGE_MS));

/** A new session for this admin, and its cookie. Only call from a Server Action or route handler. */
export async function createSession(db: Db, adminId: ObjectId, info: { device: string; country?: string }) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  await col(db).insertOne({
    _id: hashToken(token),
    adminId,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: expiry(now, now.getTime()),
    ...info,
  });
  (await cookies()).set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true, // required by the __Host- prefix; browsers accept it on http://localhost
    sameSite: "strict",
    path: "/",
    maxAge: MAX_AGE_MS / 1000,
  });
}

/** The live session for the cookie, if any. Refreshes lastSeenAt at most every 5 minutes. */
export async function readSession(db: Db): Promise<Session | null> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const now = Date.now();
  const s = await col(db).findOne({ _id: hashToken(token), expiresAt: { $gt: new Date(now) } });
  if (!s) return null;
  if (now - s.lastSeenAt.getTime() > TOUCH_MS) {
    await col(db).updateOne({ _id: s._id }, { $set: { lastSeenAt: new Date(now), expiresAt: expiry(s.createdAt, now) } });
  }
  return s;
}

/** Ends this browser's session: the row and the cookie. Server Action or route handler only. */
export async function endSession(db: Db) {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  if (token) await col(db).deleteOne({ _id: hashToken(token) });
  store.delete({ name: ADMIN_SESSION_COOKIE, path: "/", secure: true, httpOnly: true, sameSite: "strict" });
}

/** Signs this admin out everywhere. Returns how many sessions ended. */
export async function endAllSessions(db: Db, adminId: ObjectId) {
  return (await col(db).deleteMany({ adminId })).deletedCount;
}

/** Signs this admin out everywhere except the given session. Returns how many ended. */
export async function endOtherSessions(db: Db, adminId: ObjectId, keepSessionId: string) {
  return (await col(db).deleteMany({ adminId, _id: { $ne: keepSessionId } })).deletedCount;
}
