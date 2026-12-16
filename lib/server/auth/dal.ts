import "server-only";

import type { Db, ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getDb } from "@/lib/server/db";

import { ADMIN_SESSION_COOKIE } from "./cookie";
import { readSession } from "./session";

// Data Access Layer (analytics_roadmap.md 9.3). Every admin page, Server
// Action, route handler and data function calls verifySession() itself: a
// layout check alone isn't enough, because layouts don't re-run on every
// navigation and Server Actions are reachable by direct POST.

export type Admin = { adminId: ObjectId; email: string; sessionId: string; db: Db };

/** The signed-in admin, or null. Doesn't redirect (for the login page). */
export const currentAdmin = cache(async (): Promise<Admin | null> => {
  // The cookie first: no cookie means no database round trip, and it marks
  // the page dynamic before anything else runs (so builds never connect).
  if (!(await cookies()).get(ADMIN_SESSION_COOKIE)) return null;
  const db = await getDb();
  if (!db) return null;
  const s = await readSession(db);
  if (!s) return null;
  const admin = await db
    .collection<{ email: string }>("admins")
    .findOne({ _id: s.adminId }, { projection: { email: 1 } });
  if (!admin) return null; // admin replaced or removed: the session is void
  return { adminId: s.adminId, email: admin.email, sessionId: s._id, db };
});

/** The signed-in admin; anyone else is sent to the sign-in page. */
export const verifySession = cache(async (): Promise<Admin> => {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
});
