---
title: Building snapid, a short ID generator nobody can guess
description: Why Math.random() and modulo bias make short IDs guessable, and how snapid builds secure, URL-safe IDs with Web Crypto and rejection sampling.
date: 2026-12-14
tags: [JavaScript, TypeScript, Node.js, Security, Open source]
draft: false
---

Almost every backend I build needs IDs that end up somewhere public: a share link, an invite code, a password-reset token, an order reference in a URL. For those, an ID has three jobs. It has to be **unique**, it has to be **short enough to sit in a URL**, and, the part that is easy to get wrong, it has to be **impossible to guess**.

[snapid](https://www.npmjs.com/package/snapid) is the small, secure ID generator for JavaScript I wrote for that. It has zero dependencies and runs in Node.js, browsers and Deno. This post covers why the obvious approaches fall short, how snapid works inside, and how to use it.

## Why not just use what's already there?

**`Math.random()`** is the first thing most of us reach for, and it is the wrong tool. [MDN says so directly](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/random): it is not a cryptographically secure generator, so its output can be predictable. An ID built from it might look random and still be guessable. That's fine for a CSS animation, but not for a reset link.

**[`crypto.randomUUID()`](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID)** is secure, but a UUID is 36 characters of hex and dashes, like `3b241101-e2bb-4255-8caf-4136c566a962`. That's long for a URL, and only 122 of its 128 bits are random; the other 6 mark the version and variant ([RFC 9562](https://www.rfc-editor.org/rfc/rfc9562)).

**Rolling your own** is where the subtle bug lives. The usual snippet takes random bytes and maps each one onto an alphabet with `%`:

```ts
// Looks fine. Isn't.
const id = [...crypto.getRandomValues(new Uint8Array(22))]
  .map((b) => alphabet[b % alphabet.length])
  .join("");
```

A byte has 256 possible values. With a 58-character alphabet, 256 isn't a multiple of 58: 256 = 4 × 58 + 24. So the first 24 characters of the alphabet each come up 5 times in 256, and the other 34 only 4 times. Those 24 characters are **25% more likely** than the rest. That is _modulo bias_, the main bug to avoid in any random ID generator. It makes IDs easier to guess than their length suggests, and it never shows up in a quick test.

snapid exists so you don't have to think about any of this.

## Using snapid

Install it:

```bash
npm install snapid
```

Then call it:

```ts
import snapid from "snapid";

snapid(); // "DiAsCjojg9QGzxVdt1qCe7"
snapid({ size: 10 }); // "uvts5huPXy"
snapid({ alphabet: "base62" }); // "jP2ntTqV7V198jV2YT9Frl"
snapid({ alphabet: "hex" }); // "f114ac2bf801aba79c45d2b57680035f"
snapid({ time: true }); // "1pDF842HJBrukUyKFnkZMfXwwKZucb"
```

The IDs in these comments are examples. Every call returns a new random value. The last one starts with a timestamp, so these IDs sort by creation time (more on that below).

There are three options, and that's the whole API for secure IDs:

| Option     | Values                            | Default             |
| ---------- | --------------------------------- | ------------------- |
| `size`     | a whole number from 1 to 1024     | `22` (`32` for hex) |
| `alphabet` | `"base58"`, `"base62"` or `"hex"` | `"base58"`          |
| `time`     | `true` or `false`                 | `false`             |

A few things worth knowing:

- **The length is exact.** `size: 16` always gives 16 characters, so IDs fit a fixed-width database column.
- **base58 is the default** (a [binary-to-text alphabet](https://en.wikipedia.org/wiki/Binary-to-text_encoding) popularised by Bitcoin addresses) because it leaves out characters that look alike (`0`, `O`, `I` and `l`). Someone reading an ID off a screen, or typing it from a support email, won't mix them up.
- **The defaults are chosen for strength.** Each character carries log₂(alphabet size) bits, so 22 base58 characters give about **128.9 bits** of randomness. At that size you would need on the order of 2⁶⁴ IDs before a collision became likely. The [birthday problem](https://en.wikipedia.org/wiki/Birthday_problem) puts the 50% mark at roughly the square root of the number of possible IDs.
- **Shorter is a trade-off you choose.** `size: 10` is fine for something like a short invite code that also expires. It's too weak for a long-lived secret token.

### Sortable IDs

`time: true` puts a fixed-width timestamp in front of the random part. That's 8 characters for base58 and base62, and 13 for hex. It's the current time in milliseconds, written in the same alphabet with the most significant digit first and padded to a fixed width. Each alphabet is in ASCII order, so plain string sorting puts later IDs after earlier ones. That makes them friendly to database indexes and easy to page through in creation order. In a database, use a case-sensitive (binary) collation for the column. A case-insensitive one treats `a` and `A` as equal and breaks the order.

Two caveats. The prefix adds no randomness, because the time is public. And IDs created in the same millisecond are ordered by their random part, not by which came first.

### Mistakes fail loudly

snapid checks its options strictly and throws a clear error instead of guessing what you meant:

```ts
snapid({ size: "16" }); // RangeError: size must be an integer from 1 through 1024
snapid({ lenght: 16 }); // TypeError: Unknown option "lenght". Allowed options: size, time, alphabet.
snapid({ alphabet: "base64" }); // TypeError: alphabet must be one of: base58, base62, hex
```

A typo in an option name that silently fell back to a default would mean IDs weaker than you think, with nothing to tell you.

## How it's built

### Randomness comes from Web Crypto, and nowhere else

The only source of randomness is [`crypto.getRandomValues()`](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues), reached through `globalThis.crypto`. It's the operating system's secure generator, available in Node.js 20+, every modern browser and Deno. Using it is what lets one package run unchanged in all three. snapid reads it once, when the module loads, so code that later replaces `globalThis.crypto` can't swap the source. If no secure generator exists, it throws an error instead of quietly falling back to `Math.random()`.

### Rejection sampling removes the bias

The fix for modulo bias is simple: throw away the bytes that cause it. This is a small case of [rejection sampling](https://en.wikipedia.org/wiki/Rejection_sampling). For base58, the largest multiple of 58 that fits in a byte is 232 (4 × 58). Any byte from 0 to 231 maps to exactly four characters' worth of values, evenly. Bytes 232 to 255 are discarded and replaced with fresh ones. This is the core of the generator:

```ts
const chars = ALPHABETS[alphabet];
const limit = 256 - (256 % chars.length); // 232 for base58, 248 for base62, 256 for hex
let result = "";

while (result.length < size) {
  // Over-request a little so one batch is almost always enough.
  const batch = Math.ceil(((size - result.length) * 256) / limit) + 8;
  const bytes = getRandomBytes(batch);
  for (let i = 0; i < bytes.length && result.length < size; i++) {
    if (bytes[i] < limit) result += chars[bytes[i] % chars.length];
  }
}
```

About 9% of bytes are rejected for base58 (24 in 256). The batch asks for a little more than it needs, so a whole ID almost always comes from a single call to the secure generator. Hex needs no rejection at all, because 16 divides 256 exactly. Every character is now exactly equally likely, so the 128.9-bit figure is real.

### Seeded IDs live in their own function

Tests often need the same "random" IDs on every run. Version 1 let you pass a `seed` to `snapid()`. That's dangerous, because one stray `seed` in production code makes every ID predictable. In version 2, seeded generation moved to its own function, so it can't be switched on by accident:

```ts
import { seededId } from "snapid";

seededId("test-user-1"); // the same ID every run. For tests and fixtures, never for secrets.
```

`snapid({ seed })` now throws an error that points you to `seededId`.

### Version 2.0.0 was a security pass

Some of the hardening came from finding real bugs:

- **A validation bug that broke every ID.** The alphabet check looked names up on a plain object, so `alphabet: "constructor"`, a property every object inherits, passed validation. Every ID it produced was just the word `undefined`, repeated. Alphabet names are now checked as the object's own properties, and the alphabet and default tables are frozen so other code can't change them.
- **Defaults too short for secrets.** The default length went from 10 to 22, at least 128 bits, so an ID is strong enough for a token out of the box.
- **A timestamp that would run out.** A 7-character base58 timestamp overflows in December 2039. The prefix is now 8 characters, and a clock value that doesn't fit throws an error instead of producing a wrong ID.

### The release pipeline matters too

A library that generates secrets is only as trustworthy as how it reaches you. The GitHub Actions workflow:

- runs the tests on Node 20, 22 and 24, and checks that the committed build matches the source
- pins every action to an exact commit, and gives each job only the permissions it needs
- installs dependencies with install scripts turned off, and audits them on every run
- publishes to npm only from a version tag, with **[npm provenance](https://docs.npmjs.com/generating-provenance-statements)**: a signed [SLSA](https://slsa.dev/) record that links the published package to the exact commit and workflow that built it

You can see that record on the [npm page](https://www.npmjs.com/package/snapid).

## When to use what

- **Tokens, share links, invite codes, public references:** `snapid()` with the defaults.
- **IDs that should sort by creation time:** `snapid({ time: true })`.
- **Fixed-width hex for interop:** `snapid({ alphabet: "hex" })`.
- **Repeatable IDs in tests:** `seededId(seed)`. Never for anything secret.
- **Internal database keys:** your database's own IDs, or UUIDs, are usually fine. snapid is for IDs that people see.

snapid is open source. The code and [changelog](https://github.com/dhiraj2105/snapid/blob/main/changes.md) are on [GitHub](https://github.com/dhiraj2105/snapid), and there's a docs site at [dhiraj2105.github.io/snapid](https://dhiraj2105.github.io/snapid/). You'll also find it with my other open-source work in [my projects](/#project-snapid), next to [Men-Pack](/#project-men-pack), a CLI that scaffolds production-ready Node.js APIs. If you find a bug, or a way to make an ID easier to guess, please open an issue.
