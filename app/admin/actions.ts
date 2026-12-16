"use server";

// Admin Server Actions. Each one is a public POST endpoint, so each checks
// who is calling itself (analytics_roadmap.md 9.3). There is deliberately no
// action that creates an admin or sets a password: the only way to do that is
// the local, gitignored scripts/local/set-admin.mjs.

import { redirect } from "next/navigation";

import { currentAdmin, verifySession } from "@/lib/server/auth/dal";
import { dummyHash, verifyPassword } from "@/lib/server/auth/password";
import { clearFailures, lockedUntil, recordFailure } from "@/lib/server/auth/rate-limit";
import { authLog, requestInfo } from "@/lib/server/auth/request";
import { createSession, endAllSessions, endSession } from "@/lib/server/auth/session";
import { getDb } from "@/lib/server/db";

export type LoginState = { error?: string; email?: string } | undefined;

const WRONG = "Email or password is incorrect.";

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(form.get("password") ?? "");
  const db = await getDb();
  if (!db) return { error: "Sign-in is unavailable: the database isn't configured.", email };

  const info = await requestInfo();
  const keys = [`ip:${info.ipHash}`, `email:${email}`];
  const log = { email, ipHash: info.ipHash, device: info.device, country: info.country };

  const until = await lockedUntil(db, keys);
  if (until) {
    await authLog("login_locked", log);
    const min = Math.max(1, Math.ceil((until.getTime() - Date.now()) / 60_000));
    return { error: `Too many attempts. Try again in ${min} minute${min === 1 ? "" : "s"}.`, email };
  }

  const admin = email
    ? await db.collection<{ email: string; passwordHash: string }>("admins").findOne({ email })
    : null;
  // Unknown email: check against a dummy hash anyway, so both cases take as long.
  const valid =
    password.length > 0 &&
    password.length <= 128 &&
    (await verifyPassword(password, admin?.passwordHash ?? (await dummyHash())));

  if (!admin || !valid) {
    const locks = await recordFailure(db, keys);
    await authLog("login_failed", log);
    for (const l of locks) await authLog("lock_started", { ...log, key: l.key.split(":")[0], until: l.until });
    return { error: WRONG, email };
  }

  await clearFailures(db, keys);
  await createSession(db, admin._id, { device: info.device, country: info.country });
  await authLog("login_ok", { ...log, adminId: admin._id });
  redirect("/admin");
}

export async function logout() {
  const admin = await currentAdmin();
  const db = await getDb();
  if (db) await endSession(db);
  if (admin) await authLog("logout", { adminId: admin.adminId, ...(await requestInfo()) });
  redirect("/admin/login");
}

export async function logoutEverywhere() {
  const admin = await verifySession();
  await endSession(admin.db);
  const ended = await endAllSessions(admin.db, admin.adminId);
  await authLog("logout_all", { adminId: admin.adminId, sessions: ended + 1, ...(await requestInfo()) });
  redirect("/admin/login");
}
