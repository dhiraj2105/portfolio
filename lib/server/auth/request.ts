import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

import { getDb } from "@/lib/server/db";
import { parseUA } from "@/lib/server/analytics/ua";

/** Who is asking: an IP hash (never the IP) and a short device summary. */
export async function requestInfo() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "0";
  const ua = parseUA(h.get("user-agent") ?? "", h);
  return {
    ipHash: createHash("sha256").update(`auth|${ip}`).digest("base64url").slice(0, 22),
    device: `${ua.browser} on ${ua.os} (${ua.device})`,
    country: h.get("x-vercel-ip-country") ?? undefined,
  };
}

export type AuthEvent =
  | "login_ok"
  | "login_failed"
  | "login_locked"
  | "lock_started"
  | "logout"
  | "logout_all"
  | "logout_others"
  | "password_changed"
  | "password_change_failed";

/** Append to auth_log. Never throws: logging must not break sign-in. */
export async function authLog(event: AuthEvent, fields: Record<string, unknown> = {}) {
  try {
    const db = await getDb();
    await db?.collection("auth_log").insertOne({ ts: new Date(), event, ...fields });
  } catch (e) {
    console.error("[auth] could not write auth_log:", (e as Error).name);
  }
}
