@AGENTS.md

# CLAUDE.md

Personal portfolio for Dhiraj Kumar. It is a single page for now; a blog and a newsletter are planned. Deployed on Vercel at https://dhiraj-one.vercel.app.

## Stack

- **Next.js 16.2 (App Router)** with **React 19.2**. This Next.js version has breaking changes, so read `node_modules/next/dist/docs/` (see AGENTS.md) before using any Next API you aren't sure of.
- **Tailwind CSS v4**, configured in CSS only: the tokens are in `@theme inline` in `app/globals.css`, and there is no `tailwind.config`.
- **framer-motion**, **lucide-react** and **@vercel/analytics**.
- The WebGL is raw WebGL1, with no three.js.
- TypeScript in strict mode. The `@/*` alias points to the repo root.

## Commands

```bash
npm run dev     # localhost:3000
npm run build   # production build (also type-checks)
npm run lint    # ESLint 9 flat config
```

There are no tests. To verify a change, run `npm run lint` and `npm run build`. For UI changes, also look at the page in a browser.

## Structure

```
app/
  layout.tsx           # fonts, site-wide metadata, JSON-LD, Navbar/Footer/CommandPalette/CustomCursor (shared by future routes)
  page.tsx             # Hero, Work, Experience, Stack, Writing, Contact
  sitemap.ts robots.ts manifest.ts opengraph-image.tsx not-found.tsx
  globals.css          # design tokens, type scale, cursor, keyframes
lib/
  site.ts              # SINGLE source for name, domain, email, links, résumé path
  seo.ts               # createMetadata() helper for future pages (blog posts: type "article")
  data.ts              # projects, experience, education, stack, usage map, writing
  hooks/useInView.ts   # useInView, usePageVisible, useMediaQuery, useReducedMotion
components/
  layout/              # Navbar (client: scroll progress, palette trigger), Footer
  sections/            # one per page section, plus LatencyReadout and CopyEmail client leaves
  ui/                  # CustomCursor, CommandPalette (⌘K / Ctrl+K; also the mobile menu)
  webgl/               # SignalField (shader), SignalFieldLazy (next/dynamic, ssr: false)
  project-visuals/     # visuals.tsx (one HTML/SVG mock per VisualKey) + Pausable
  seo/JsonLd.tsx       # Person, WebSite and ProfilePage graph
```

## Design system

- **Colours** (Tailwind names): `ink` #0B1020 for the background, `panel` #121933, `line` #232C4D, `bone` #ECE6DA for text, `slate` #8F97AE for muted text, `amber` #FFB23F as the signal accent, `ion` #7B93FF as the cool secondary. Use these tokens, not raw hex.
- **Type:**
  - `font-display`: Bricolage Grotesque, a variable font with opsz and wdth axes. Use it for headings through `.type-hero`, `.type-h2` and `.type-h3`.
  - `font-sans`: Geist, for body text.
  - `.num`: Geist Mono with tabular figures. Use it only for real data such as metrics, dates and latencies.
- **Copy and labels:** sentence case everywhere. Avoid ALL-CAPS labels, eyebrow labels and decorative numbering.
- **Motion:**
  - The hero has one orchestrated entrance: the CSS `.rise` class with a `--i` stagger. It is CSS so it runs before hydration and doesn't hurt LCP.
  - Other motion should answer something the user did (scrolling the Work list, hover, the palette).
  - `MotionConfig reducedMotion="user"` and a CSS `prefers-reduced-motion` block cover reduced motion. Keep both working.

## Performance rules

- **Heavy or looping work stops when nobody can see it:**
  - `SignalField` runs its rAF loop only while the canvas is on screen and the tab is visible. Under reduced motion it renders one static frame. DPR is capped at 1.5.
  - Looping CSS animations in project visuals must sit inside `<Pausable>`, which sets `data-paused` and pauses descendant animations off screen.
  - `CustomCursor`'s loop sleeps once the ring has caught up with the pointer.
- **Load WebGL and other browser-only heavy code** through `next/dynamic` with `ssr: false` inside a client component (see `SignalFieldLazy`).

## Conventions

- **Components:** server components by default. Keep `"use client"` to leaves: Work, Stack, Navbar, and the components under ui, webgl and project-visuals.
- **Adding a project:**
  1. Add a `VisualKey` and a component to `components/project-visuals/visuals.tsx`.
  2. Add an entry to `projects` in `lib/data.ts`.

  `tags` must use the same names as `stack` items so the Stack explorer can cross-link them.
- **Cursor:** uses event delegation. Anything matching `a, button, .interactive, [data-cursor]` enlarges the ring, and `data-cursor="Label"` shows a labelled pill. Do not bind per-element listeners.
- **Identity and domain:** change them in `lib/site.ts` only.
- **Hero copy:** the OG image repeats the hero text ("I make slow systems fast.", 800 ms → 300 ms). Keep the two in sync.
- **External links:** use `target="_blank" rel="noopener noreferrer"`.
- **Adding the blog:**
  - Create routes under `app/blog/` and give each page metadata from `createMetadata({ type: "article", ... })`.
  - Add the posts to `app/sitemap.ts`.
  - Enable the commented RSS `alternates.types` in `layout.tsx`.
  - Point the Writing section at `/blog`.
- **Newsletter:** don't add a signup form without a real provider behind it.
