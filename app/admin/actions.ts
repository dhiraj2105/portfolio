"use server";

// Admin Server Actions. Each one is a public POST endpoint, so each checks
// who is calling itself (analytics_roadmap.md 9.3). There is deliberately no
// action that creates an admin: the only way to do that is the local,
// gitignored scripts/local/set-admin.mjs. The one write to `admins` here is
// changePassword, which needs a signed-in session and the current password.

import { redirect } from "next/navigation";

import { currentAdmin, verifySession } from "@/lib/server/auth/dal";
import { dummyHash, hashPassword, verifyPassword } from "@/lib/server/auth/password";
import { clearFailures, lockedUntil, recordFailure } from "@/lib/server/auth/rate-limit";
import { authLog, requestInfo } from "@/lib/server/auth/request";
import { createSession, endAllSessions, endOtherSessions, endSession } from "@/lib/server/auth/session";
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

export async function logoutOthers() {
  const admin = await verifySession();
  const ended = await endOtherSessions(admin.db, admin.adminId, admin.sessionId);
  await authLog("logout_others", { adminId: admin.adminId, sessions: ended, ...(await requestInfo()) });
  redirect("/admin/settings");
}

export type PasswordState = { error?: string; ok?: string } | undefined;

/**
 * Change the password: needs the current one (rate-limited like sign-in),
 * keeps this browser signed in and signs out every other one.
 */
export async function changePassword(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const admin = await verifySession();
  const { db, adminId, email } = admin;
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  const info = await requestInfo();
  const keys = [`change:${adminId.toHexString()}`, `ip:${info.ipHash}`];

  const until = await lockedUntil(db, keys);
  if (until) {
    const min = Math.max(1, Math.ceil((until.getTime() - Date.now()) / 60_000));
    return { error: `Too many attempts. Try again in ${min} minute${min === 1 ? "" : "s"}.` };
  }
  const doc = await db.collection<{ passwordHash: string }>("admins").findOne({ _id: adminId }, { projection: { passwordHash: 1 } });
  const valid = !!doc && current.length > 0 && current.length <= 128 && (await verifyPassword(current, doc.passwordHash));
  if (!valid) {
    await recordFailure(db, keys);
    await authLog("password_change_failed", { adminId, ipHash: info.ipHash, device: info.device, country: info.country });
    return { error: "The current password is incorrect." };
  }
  const lower = next.toLowerCase();
  const problem =
    next.length < 15
      ? "The new password must be at least 15 characters."
      : next.length > 128
        ? "The new password must be at most 128 characters."
        : next !== next.trim()
          ? "The new password can't start or end with a space."
          : lower.includes(email) || lower.includes(email.split("@")[0])
            ? "The new password must not contain your email address."
            : ["dhirajkumar", "dhiraj kumar", "portfolio"].some((w) => lower.includes(w))
              ? "The new password must not contain the site or owner name."
              : next === current
                ? "The new password must be different from the current one."
                : next !== confirm
                  ? "The two new passwords don't match."
                  : null;
  if (problem) return { error: problem };

  await db
    .collection("admins")
    .updateOne({ _id: adminId }, { $set: { passwordHash: await hashPassword(next), passwordChangedAt: new Date() } });
  await clearFailures(db, keys);
  const ended = await endOtherSessions(db, adminId, admin.sessionId);
  await authLog("password_changed", { adminId, source: "settings", sessions: ended, ipHash: info.ipHash, device: info.device });
  return { ok: `Password changed. ${ended} other browser${ended === 1 ? " was" : "s were"} signed out.` };
}
