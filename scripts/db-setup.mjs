// Creates the analytics collections and indexes. Safe to run again: it only
// creates what's missing and checks what exists. Holds no secrets; the
// connection strings come from .env.
//
//   node --env-file=.env scripts/db-setup.mjs --dev    # MONGODB_URI_DEV
//   node --env-file=.env scripts/db-setup.mjs --prod   # MONGODB_URI (asks you to type the database name)
//
// Run it on a database before the app writes to it: the collector refuses to
// write until raw_events exists as a time series collection.
// Plan: project_plan/analytics_roadmap.md, sections 6 and 14 (Phase 1).
import { createInterface } from "node:readline/promises";
import { MongoClient } from "mongodb";

const RAW_TTL_S = 400 * 24 * 60 * 60; // 34,560,000 s
const SALT_TTL_S = 48 * 60 * 60;

const args = new Set(process.argv.slice(2));
const target = args.has("--prod") ? "prod" : args.has("--dev") ? "dev" : null;
if (!target || (args.has("--prod") && args.has("--dev"))) {
  console.error("Choose exactly one database: --dev or --prod.");
  process.exit(1);
}
const varName = target === "prod" ? "MONGODB_URI" : "MONGODB_URI_DEV";
const uri = process.env[varName];
if (!uri) {
  console.error(`${varName} is not set. Run with: node --env-file=.env scripts/db-setup.mjs --${target}`);
  process.exit(1);
}
const dbName = decodeURIComponent(uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/)?.[1] ?? "");
const host = uri.match(/^mongodb(?:\+srv)?:\/\/(?:[^@/]*@)?([^/?]+)/)?.[1] ?? "?";
if (!dbName) {
  console.error(`${varName} has no database name in its path (…mongodb.net/<name>?…).`);
  process.exit(1);
}
if (target === "dev" && dbName === "portfolio") {
  console.error("MONGODB_URI_DEV names the production database (portfolio). Refusing.");
  process.exit(1);
}

console.log(`Target: ${target}  database: ${dbName}  cluster: ${host}`);
if (target === "prod") {
  if (!process.stdin.isTTY) {
    console.error("--prod needs an interactive terminal to confirm.");
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Type the database name (${dbName}) to continue: `);
  rl.close();
  if (answer.trim() !== dbName) {
    console.error("Not confirmed. Nothing changed.");
    process.exit(1);
  }
}

const client = new MongoClient(uri, { appName: `portfolio-setup-${target}`, serverSelectionTimeoutMS: 15000 });
const log = (what, status) => console.log(`  ${status.padEnd(9)} ${what}`);

try {
  await client.connect();
  const db = client.db(dbName);
  const existing = new Map((await db.listCollections().toArray()).map((c) => [c.name, c]));

  // raw_events: time series, 400-day TTL.
  const raw = existing.get("raw_events");
  if (!raw) {
    await db.createCollection("raw_events", {
      timeseries: { timeField: "ts", metaField: "m", granularity: "minutes" },
      expireAfterSeconds: RAW_TTL_S,
    });
    log("raw_events (time series, minutes, TTL 400 days)", "created");
  } else {
    const ts = raw.options?.timeseries;
    if (raw.type !== "timeseries" || ts?.timeField !== "ts" || ts?.metaField !== "m") {
      console.error(
        `raw_events exists but isn't a time series with timeField "ts" and metaField "m" ` +
          `(found type=${raw.type}, timeField=${ts?.timeField}, metaField=${ts?.metaField}). ` +
          "Those can't be changed: drop it in Atlas (it holds no data yet?) and run this again.",
      );
      process.exit(1);
    }
    log("raw_events (time series)", "ok");
    if (ts.granularity === "seconds") {
      await db.command({ collMod: "raw_events", timeseries: { granularity: "minutes" } });
      log("raw_events granularity seconds -> minutes", "updated");
    }
    if (raw.options?.expireAfterSeconds !== RAW_TTL_S) {
      await db.command({ collMod: "raw_events", expireAfterSeconds: RAW_TTL_S });
      log(`raw_events TTL -> 400 days (was ${raw.options?.expireAfterSeconds ?? "none"})`, "updated");
    }
  }

  const ensure = async (name) => {
    if (!existing.has(name)) {
      await db.createCollection(name);
      log(name, "created");
    } else log(name, "ok");
  };
  const index = async (coll, keys, options = {}) => {
    const name = await db.collection(coll).createIndex(keys, options);
    log(`${coll} index ${name}`, "ensured");
  };

  await index("raw_events", { "m.n": 1, ts: -1 });
  await index("raw_events", { "m.path": 1, ts: -1 });
  await index("raw_events", { v: 1, ts: 1 });

  // Daily salts for visitor hashes: deleted after 48 hours.
  await ensure("salts");
  await index("salts", { createdAt: 1 }, { expireAfterSeconds: SALT_TTL_S });

  // Daily summaries (Phase 4), kept forever.
  for (const [coll, keys] of [
    ["daily_site", { day: 1 }],
    ["daily_pages", { day: 1, path: 1 }],
    ["daily_posts", { day: 1, slug: 1 }],
    ["daily_events", { day: 1, n: 1 }],
    ["daily_search", { day: 1, source: 1, q: 1 }],
    ["daily_vitals", { day: 1, route: 1, metric: 1 }],
  ]) {
    await ensure(coll);
    await index(coll, keys, { unique: true });
  }
  await ensure("rollup_state");

  // Admin sign-in (Phase 3).
  await ensure("admins");
  await index("admins", { email: 1 }, { unique: true });
  await ensure("sessions");
  await index("sessions", { expiresAt: 1 }, { expireAfterSeconds: 0 });
  await index("sessions", { adminId: 1 });
  await ensure("auth_log");
  await index("auth_log", { ts: -1 });
  await ensure("login_limits");
  await index("login_limits", { expiresAt: 1 }, { expireAfterSeconds: 0 });

  console.log("Done.");
} catch (e) {
  console.error("Setup failed:", String(e?.message ?? e).replace(/mongodb(\+srv)?:\/\/\S*/g, "<uri>"));
  process.exitCode = 1;
} finally {
  await client.close();
}
