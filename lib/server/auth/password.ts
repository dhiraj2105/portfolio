import "server-only";

import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

// Password hashes: scrypt from node:crypto, at the OWASP minimum
// (N = 2^17, r = 8, p = 1, 64-byte key, 16-byte salt). Stored as
//   scrypt$<log2 N>$<r>$<p>$<salt b64url>$<hash b64url>
// so the cost can be raised later without breaking old hashes.
// scripts/local/set-admin.mjs writes the same format; keep the two in step.

const scrypt = (pw: string, salt: Buffer, len: number, opts: ScryptOptions) =>
  new Promise<Buffer>((res, rej) => scryptCb(pw, salt, len, opts, (e, k) => (e ? rej(e) : res(k))));

const LOG_N = 17;
const R = 8;
const P = 1;
const KEY_LEN = 64;

const options = (logN: number, r: number, p: number): ScryptOptions => ({
  N: 2 ** logN,
  r,
  p,
  // scrypt needs 128 * N * r bytes; give it twice that.
  maxmem: 256 * 2 ** logN * r,
});

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEY_LEN, options(LOG_N, R, P));
  return ["scrypt", LOG_N, R, P, salt.toString("base64url"), key.toString("base64url")].join("$");
}

/** Constant-time check. False for a malformed hash, never throws for bad input. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, logN, r, p, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const [n, rr, pp] = [Number(logN), Number(r), Number(p)];
  if (![n, rr, pp].every(Number.isInteger) || n < 14 || n > 20 || rr < 1 || rr > 32 || pp < 1 || pp > 4) return false;
  const expected = Buffer.from(hash, "base64url");
  if (expected.length < 32) return false;
  try {
    const key = await scrypt(password, Buffer.from(salt, "base64url"), expected.length, options(n, rr, pp));
    return timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

let dummy: Promise<string> | undefined;

/**
 * A hash of a random password, made once per instance. Sign-in verifies
 * against it when the email is unknown, so both cases take the same time.
 */
export const dummyHash = () => (dummy ??= hashPassword(randomBytes(24).toString("base64url")));
