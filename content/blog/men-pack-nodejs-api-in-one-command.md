---
title: "Men-Pack: a production-ready Node.js API in one command"
description: How I built Men-Pack, a CLI that scaffolds Express, Fastify or NestJS APIs with security defaults, tests, Docker and live OpenAPI 3.1 docs.
date: 2026-12-15
tags: [Node.js, TypeScript, Express, Fastify, NestJS, Open source]
draft: false
---

Every new Node.js API starts the same way. Pick a framework, wire up a database, add security headers, CORS and rate limiting, write a health check, set up tests, a Docker Compose file for the local database, linting, and API docs that someone has to keep in sync by hand. It takes a day or two before you write a single line of the code you actually came to write.

[Men-Pack](https://www.npmjs.com/package/men-pack) is the open-source CLI I built to make that one command. You choose a framework, a database and a language, and it writes a project that runs, passes its tests and documents its own API. It has had more than 4,000 downloads on npm so far. This post covers why it exists, how to use it, and how it's built, including the feature I'm proudest of: **live API docs that can't drift from the code**.

## The problem with starting from scratch, or from a template

Copying an old project or a GitHub template feels faster, but it carries everything that project got wrong, its old dependencies, and its half-removed features. Hand-written setups tend to miss the same things:

- **Security defaults** that someone meant to add later: security headers, a CORS allowlist, rate limiting, a body-size limit.
- **A database check at startup.** Without one, the server happily accepts traffic and then fails on the first query.
- **API docs.** A hand-maintained OpenAPI file or wiki page is out of date by the second sprint.
- **Tests from day one.** Projects without a test setup on day one rarely get one later.

Men-Pack's answer is to generate all of that, correctly, for every combination it supports, and to **test every combination** so the generated code doesn't rot.

## Using Men-Pack

You need Node.js 22.13 or newer. Docker Compose is only needed if you choose MongoDB or PostgreSQL. There's nothing to install globally:

```bash
npx men-pack init my-api
```

Without flags it asks three questions: framework, database and language. Press Enter to accept the defaults (Express, MongoDB, TypeScript). Or answer them up front:

```bash
npx men-pack init billing-api --framework fastify --database postgresql --language typescript --yes
```

| Choice    | Options                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------- |
| Framework | [Express](https://expressjs.com/), [Fastify](https://fastify.dev/), [NestJS](https://nestjs.com/) |
| Database  | MongoDB (Mongoose), PostgreSQL (`pg`), SQLite (`better-sqlite3`)                                  |
| Language  | TypeScript, JavaScript                                                                            |

That's 3 × 3 × 2 = **18 combinations**, and the test suite generates and checks every one of them.

Then start it:

```bash
cd billing-api
docker compose up -d   # MongoDB or PostgreSQL only
npm install
npm run dev
```

### What you get

Every generated project includes:

- **Security on by default.** [Helmet](https://helmetjs.github.io/) security headers, a CORS allowlist from `CORS_ORIGIN`, a rate limit of 100 requests per 15 minutes, and a 1 MiB JSON body limit.
- **A startup check.** The server loads `.env`, connects to the database and checks it _before_ it starts listening. If the database isn't reachable, it stops with an error instead of accepting requests it can't serve. On `SIGINT` and `SIGTERM` it closes the HTTP server and the database connection cleanly.
- **`GET /health`**, which returns `{ "status": "ok" }`, ready for a load balancer or container health check.
- **Tests** with the built-in [`node:test`](https://nodejs.org/api/test.html) runner and [supertest](https://github.com/ladjs/supertest), plus ESLint.
- **[Docker Compose](https://docs.docker.com/compose/)** for the local database, `.env.example`, `.editorconfig`, and a README for the project itself.
- **Live API docs** at `/docs`, covered in its own section below.

Men-Pack isn't a framework or a runtime dependency. Once the files are written, the project is yours: no men-pack package in your `dependencies`, and nothing to upgrade later.

### Adding endpoints

```bash
npx men-pack generate users
```

This creates `GET /api/users` and `POST /api/users`, a test file, and the route's API-docs description, then registers the route in your app. If registration fails part-way, the files and folders it created are removed again, so you're never left with a half-generated resource. It also refuses to overwrite files that already exist.

## Live API docs that can't drift

This is the feature I'd build Men-Pack for even if it did nothing else.

Every generated API serves two things while you develop:

- **`/openapi.json`**: an [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0) description of your API.
- **`/docs`**: a page that lists every endpoint, grouped by tag, where you can fill in path and query parameters and a JSON body, then **Send request** to see the real status, response time and response.

The key difference from a hand-written spec: **the docs are read from the routes your framework has actually registered.** The description is built when `/openapi.json` is requested, from Express's router, Fastify's route table or NestJS's controllers. There's no separate YAML file to forget about. If a route exists, it's in the docs. If you delete it, it's gone. Add a route and save; `npm run dev` restarts the server, and the route is there when you refresh.

You add detail where you want it, using [JSON Schema](https://json-schema.org/), in the style of each framework. In Express, put `apiDoc()` before the handler:

```ts
import { apiDoc } from "../api-docs";

router.post(
  "/",
  apiDoc({
    summary: "Create a user",
    tags: ["users"],
    body: {
      type: "object",
      required: ["email"],
      properties: { email: { type: "string" } },
    },
    responses: { 201: { description: "Created" } },
  }),
  createUser,
);
```

In Fastify, it's the route schema you'd write anyway, which [Fastify also uses to validate requests](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/), so one definition gives you both validation and docs:

```ts
app.get(
  "/users/:id",
  {
    schema: {
      summary: "Get a user",
      params: { type: "object", properties: { id: { type: "string" } } },
      response: {
        200: { type: "object", properties: { id: { type: "string" } } },
      },
    },
  },
  getUser,
);
```

In NestJS, it's a decorator:

```ts
@Post()
@ApiDoc({ summary: "Create a user", body: { type: "object" }, responses: { 201: { description: "Created" } } })
create(@Body() payload: unknown) {}
```

A few details I cared about:

- **No dependencies.** The docs page is about 10 KB of HTML, CSS and JavaScript served by your own app. Nothing from a CDN, and nothing added to `package.json`.
- **Off in production by default.** The docs turn off when `NODE_ENV=production`, unless you set `API_DOCS=true`. `API_DOCS=false` turns them off in development too.
- **Title and version** come from your `package.json`.

It's the experience [FastAPI](https://fastapi.tiangolo.com/) users get with `/docs`, brought to Express, Fastify and NestJS.

### Add live docs to a project you already have

You don't need to start with Men-Pack to get this. In an existing Express, Fastify or NestJS project, run:

```bash
npx men-pack docs
```

It adds a single `src/api-docs.ts` (or `.js`) file and prints the two lines to register it. For Express, that's an import and `mountApiDocs(app)` after your middleware and before any catch-all 404 handler. For Fastify it's `registerApiDocs(app)`, and for NestJS `mountApiDocs(app)` in `main.ts`. The full details are in the [API docs guide](https://dhiraj2105.github.io/men-pack/docs/api-docs.html).

## Built for CI and AI agents

More and more projects are started by scripts and coding agents, not people at a prompt. Every Men-Pack command takes `--json`: it never prompts, writes one JSON object to stdout, sends diagnostics to stderr, and exits non-zero on failure.

```bash
npx men-pack init agent-api --framework fastify --database postgresql --dry-run --json
```

```json
{
  "ok": true,
  "command": "init",
  "dryRun": true,
  "name": "agent-api",
  "framework": "fastify",
  "database": "postgresql",
  "language": "typescript",
  "projectPath": "/path/to/generated/agent-api",
  "files": ["package.json", "README.md", "src/server.ts"]
}
```

The `files` list above is shortened. `--dry-run` reports what _would_ be created without writing anything, so an agent can check the plan, run it for real, then confirm `ok` and `projectPath` before it continues. The repository also ships a JSON Schema for this output, an `llms.txt` index and an `AGENTS.md`, so tools can read the docs directly.

## How it's built

- **A small CLI.** It's written in TypeScript and has only two runtime dependencies: [commander](https://www.npmjs.com/package/commander) for parsing commands and [inquirer](https://www.npmjs.com/package/inquirer) for the prompts.
- **Strict input checks.** Project names follow npm-style rules (lowercase letters, numbers, dots, underscores and hyphens, up to 214 characters), and the target folder must not already exist, so `init` never overwrites your work.
- **Resource generation reads the project.** `generate` reads the framework and language from the project's own files, and only edits projects that Men-Pack created and can register routes in safely. Otherwise it stops and explains why.
- **Templates tested as a matrix.** The test suite generates all 18 framework, database and language combinations, checks the syntax of the generated source, exercises resource generation and registration, and verifies the non-interactive CLI and overwrite protection.
- **A careful release pipeline.** GitHub Actions runs lint, tests, the build and `npm audit` on Node 22 and 24. It publishes only from a version tag whose number matches `package.json`, with [npm provenance](https://docs.npmjs.com/generating-provenance-statements), so you can check which commit and workflow built the package you install.

## When to use Men-Pack

- **A new REST API or microservice** in Express, Fastify or NestJS, where you want a solid baseline in minutes.
- **Prototypes that might become real.** The security, health check and tests are already there when they do.
- **Existing APIs without docs.** `men-pack docs` adds live docs in one command.
- **Agents and CI** that need to create services repeatably.

What it deliberately doesn't do: authentication, authorization, request validation (beyond Fastify's schemas) and real persistence logic. Those depend on your product, so Men-Pack leaves them to you instead of guessing. Also note: the built-in rate limiter keeps counts in memory, so if you run several instances, move it to a shared store.

## Try it

```bash
npx men-pack init my-api
```

The code is on [GitHub](https://github.com/dhiraj2105/men-pack), and the full guides are at [dhiraj2105.github.io/men-pack](https://dhiraj2105.github.io/men-pack/), including the [CLI reference](https://dhiraj2105.github.io/men-pack/docs/cli-reference.html). If you're also generating IDs for your new API's public URLs, I wrote about [building snapid, a secure short ID generator](/blog/building-snapid). You can see both projects in [my work](/#project-men-pack).
