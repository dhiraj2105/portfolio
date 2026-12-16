import "server-only";

import { MongoClient, type Db } from "mongodb";

// One MongoDB client per server instance, cached on globalThis so serverless
// invocations and dev hot reloads reuse it instead of opening new connections.
//
// Which database (project_plan/analytics_roadmap.md, section 9.4):
//   Vercel Production (VERCEL_ENV=production) -> MONGODB_URI     (database `portfolio`)
//   everything else (dev, local builds, previews) -> MONGODB_URI_DEV (any name but `portfolio`)
// The database name comes from the URI path. If anything is off, analytics is
// disabled (getDb returns null) and the public site is unaffected.

export type DbTarget = "prod" | "dev";

export const dbTarget: DbTarget = process.env.VERCEL_ENV === "production" ? "prod" : "dev";

const PROD_DB = "portfolio";

const dbNameOf = (uri: string) =>
  decodeURIComponent(uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/)?.[1] ?? "");

function resolve(): { uri: string; name: string } | null {
  const prod = process.env.MONGODB_URI;
  const dev = process.env.MONGODB_URI_DEV;
  const uri = dbTarget === "prod" ? prod : dev;
  if (!uri) return null;
  const name = dbNameOf(uri);
  const problem = !name
    ? "has no database name in its path"
    : prod && dev && prod === dev
      ? "is identical to the other environment's"
      : dbTarget === "prod" && name !== PROD_DB
        ? `should name the production database (${PROD_DB})`
        : dbTarget === "dev" && name === PROD_DB
          ? `names the production database (${PROD_DB})`
          : null;
  if (problem) {
    // Never log the URI itself.
    console.error(`[db] ${dbTarget === "prod" ? "MONGODB_URI" : "MONGODB_URI_DEV"} ${problem}; analytics is off.`);
    return null;
  }
  return { uri, name };
}

const config = resolve();

/** False when the variable for this environment is missing or fails the checks. */
export const dbConfigured = config !== null;

const g = globalThis as typeof globalThis & { __mongo?: Promise<MongoClient> };

export async function getDb(): Promise<Db | null> {
  if (!config) return null;
  g.__mongo ??= new MongoClient(config.uri, {
    maxPoolSize: 5,
    appName: `portfolio-${dbTarget}`,
    serverSelectionTimeoutMS: 5000,
  })
    .connect()
    .catch((e) => {
      g.__mongo = undefined; // retry on the next call
      throw e;
    });
  return (await g.__mongo).db(config.name);
}
