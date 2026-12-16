import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { Db } from "mongodb";

// Visitors without cookies: hash(daily salt + IP + user agent). The salt is
// random per IST day, stored in `salts` and deleted after 48 hours (TTL index),
// so hashes can't be reversed or linked across days. IPs are never stored.

/** "2026-12-16": the IST calendar day of `d`. */
export const istDay = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

let cached: { day: string; salt: string } | null = null;

async function dailySalt(db: Db, day: string): Promise<string> {
  if (cached?.day === day) return cached.salt;
  const salts = db.collection<{ _id: string; salt: string; createdAt: Date }>("salts");
  let doc;
  try {
    doc = await salts.findOneAndUpdate(
      { _id: day },
      { $setOnInsert: { salt: randomBytes(32).toString("base64url"), createdAt: new Date() } },
      { upsert: true, returnDocument: "after" },
    );
  } catch {
    doc = await salts.findOne({ _id: day }); // lost an upsert race: the other one won
  }
  if (!doc) throw new Error("no daily salt");
  cached = { day, salt: doc.salt };
  return doc.salt;
}

export async function visitorHash(db: Db, day: string, ip: string, ua: string) {
  const salt = await dailySalt(db, day);
  return createHash("sha256").update(`${salt}|${ip}|${ua}`).digest("base64url").slice(0, 16);
}
