import "server-only";

import type { Db } from "mongodb";

// Sign-in throttling (analytics_roadmap.md 9.2), kept in `login_limits`:
// one document per key, `ip:<hash>` and `email:<address>`. 5 failures within
// 15 minutes lock that key for 15 minutes, doubling with each lock up to 24
// hours. A key's history is forgotten 24 hours after its last failure or lock
// (TTL index on expiresAt).

const WINDOW_MS = 15 * 60_000;
const MAX_FAILS = 5;
const BASE_LOCK_MS = 15 * 60_000;
const MAX_LOCK_MS = 24 * 60 * 60_000;
const MEMORY_MS = 24 * 60 * 60_000;

type Limit = {
  _id: string;
  fails: number;
  windowStart: Date;
  level: number; // locks so far
  lockedUntil?: Date;
  expiresAt: Date;
};

const col = (db: Db) => db.collection<Limit>("login_limits");

/** The latest time any of these keys is locked until, or null. */
export async function lockedUntil(db: Db, keys: string[]): Promise<Date | null> {
  const now = new Date();
  const docs = await col(db)
    .find({ _id: { $in: keys }, lockedUntil: { $gt: now } })
    .toArray();
  const t = Math.max(0, ...docs.map((d) => d.lockedUntil!.getTime()));
  return t ? new Date(t) : null;
}

/** Count a failure against each key. Returns the keys that just became locked. */
export async function recordFailure(db: Db, keys: string[]): Promise<{ key: string; until: Date }[]> {
  const now = Date.now();
  const locked: { key: string; until: Date }[] = [];
  for (const key of keys) {
    const d = await col(db).findOne({ _id: key });
    const fresh = !d || d.windowStart.getTime() < now - WINDOW_MS;
    let fails = fresh ? 1 : d.fails + 1;
    let windowStart = fresh ? new Date(now) : d.windowStart;
    let level = d?.level ?? 0;
    let until = d?.lockedUntil;
    if (fails >= MAX_FAILS) {
      until = new Date(now + Math.min(MAX_LOCK_MS, BASE_LOCK_MS * 2 ** level));
      level += 1;
      fails = 0;
      windowStart = new Date(now);
      locked.push({ key, until });
    }
    const last = Math.max(now + WINDOW_MS, until?.getTime() ?? 0);
    await col(db).updateOne(
      { _id: key },
      { $set: { fails, windowStart, level, expiresAt: new Date(last + MEMORY_MS), ...(until && { lockedUntil: until }) } },
      { upsert: true },
    );
  }
  return locked;
}

/** A successful sign-in clears the counters for its keys. */
export async function clearFailures(db: Db, keys: string[]) {
  await col(db).deleteMany({ _id: { $in: keys } });
}
