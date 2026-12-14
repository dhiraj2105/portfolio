@AGENTS.md

# CLAUDE.md

Personal portfolio for Dhiraj Kumar, a backend-heavy full-stack developer. It has a home page plus `/blog`; a newsletter is planned. Deployed on Vercel at https://dhirajkumar.co.in (DNS stays at GoDaddy, pointing at Vercel; the old https://dhiraj-one.vercel.app redirects there).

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

There are no tests. To verify a change, run `npm run lint` and `npm run build`. For UI changes, also look at the page in a browser at desktop width and at 390px.

## Structure

```
app/
  layout.tsx            # fonts, site-wide metadata, RSS alternate, JSON-LD, Navbar/Footer/CommandPalette/CustomCursor
  page.tsx              # Hero, Experience, Work, Stack, Writing, Contact (this order)
  blog/page.tsx         # blog index (own posts + "published elsewhere")
  blog/[slug]/page.tsx  # post page: SSG from Markdown, dynamicParams=false, article JSON-LD, TOC
  blog/rss.xml/route.ts # RSS feed (force-static)
  sitemap.ts robots.ts manifest.ts opengraph-image.tsx not-found.tsx
lib/
  site.ts               # SINGLE source for name, domain, email, links, résumé path
  seo.ts                # createMetadata() for any page (blog posts: type "article")
  blog.ts               # reads content/blog/*.md (front matter + marked); getAllPosts/getPost. Server-only (fs)
  data.ts               # projects (personal only), experience (ISO months), education, stack, usage map, externalWriting
  hooks/useInView.ts    # useInView, usePageVisible, useMediaQuery, useReducedMotion
content/blog/            # Markdown posts; _template.md documents front matter (files starting with _ are ignored)
components/
  hero/                 # system.ts (nodes, edges, journeys), SystemMap (UI), PacketLayer (WebGL)
  layout/               # Navbar (live "~/route" indicator, active pill, palette trigger), Footer
  sections/             # one per home-page section; Timeline is the client half of Experience
  blog/PostList.tsx     # PostList (own posts) and ExternalList (Medium etc.)
  ui/                   # CustomCursor, CommandPalette (⌘K / Ctrl+K; also the mobile menu), SectionHeader
  project-visuals/      # visuals.tsx (one HTML/SVG mock per VisualKey) + Pausable
  seo/JsonLd.tsx        # Person, WebSite and ProfilePage graph
```

## Design system (the user's original palette; keep it)

- **Colours** (Tailwind names):
  - `canvas` #050505: page background
  - `surface` #0c0c0c and `raised` #131313: cards and hover states
  - `line` #1c1c1c: hairlines
  - `fg` #f5f5f5: text
  - `muted` #8a8a8a: secondary text
  - `dim` #4d4d4d: tertiary text
  - `accent` #58f29a: green, for live state, data and focus
  - `cool` #b4b4b4: neutral chart colour

  Never name a colour `base`, because `text-base` is a Tailwind font-size utility.
- **Type:** Geist for everything (`.type-hero`, `.type-h2`, `.type-h3`, with tight tracking), and Geist Mono via `.num` and `.route` for data only.
- **Section headers:** use `<SectionHeader route="/work" …>`. The green mono route mirrors the anchor or page, and the navbar shows the same route as you scroll (and the pathname on other pages).
- **Motion:**
  - The hero entrance is the CSS `.rise` class with a `--i` stagger, so it runs before hydration.
  - The hero map intro is CSS too (`.map-node`, `.map-late` in `globals.css`): nodes gather at the map's centre, float, then spread to their places; lines, counters and inspector fade in after. Packets start at `INTRO_MS` in `SystemMap.tsx`, so keep it in step with the CSS timings.
  - Section reveals use the CSS `.reveal` class (scroll-driven `animation-timeline: view()`), a progressive enhancement that needs no JS.
  - `MotionConfig reducedMotion="user"` and a CSS `prefers-reduced-motion` block both stay.
- **3D layers** (subtle; all off under reduced motion):
  - A `[data-tilt="max°"]` host exposes `--nx`/`--ny`. Children with `.layer` and `[--depth:N]` shift by up to N/2 px (negative values move the other way, so they read as behind). `.sheen` adds a pointer-following glare.
  - The hero map has three planes: the dot grid (back), the diagram (middle; lines, packets and nodes must stay in one plane), and the counters and inspector (front). `data-gyro` drives it from device tilt on phones, where the browser allows it.
  - `.scroll-tilt` (CSS scroll-driven, named timeline `--map`) leans the map back as it leaves the screen. `.scroll-front` and `.scroll-back` push its planes apart. These animate `translate`, while the mouse planes use `transform`.
  - In the project previews, every `panel` is a `.layer`, and the stat tiles sit deeper (`--depth:22`).
  - The hero section uses `overflow-clip`, not `overflow-hidden`: hidden creates a scroll container, which breaks the scroll timeline.
- **Scramble text** (`components/ui/ScrambleText.tsx`): a short window of random glyphs sweeps across the real text, once on view (the section routes, the Contact route and heading) or on hover (the navbar name). The real text is server-rendered, the effect runs only for its duration, and it's off under reduced motion. Keep it to these few places.
- **Micro-interactions** (`components/ui/Interactions.tsx` plus an unlayered block in `globals.css`):
  - `data-magnetic="0.3"` pulls an element toward the pointer (that fraction of the offset, capped by `data-magnetic-max`, default 8px). It springs back with `--ease-bounce` and squashes slightly on press. It needs a mouse and is off under reduced motion.
  - `data-tilt` tilts the project previews a few degrees toward the pointer.
  - Small bounces use the `ease-bounce` utility, and `animate-[pop_…]` for a state that just turned on. `pop` animates `scale`, so it composes with the magnet's `transform`.
  - Don't put `data-magnetic` on an element that also has `.rise` or any other `transform` animation: the animation's fill overrides the magnet. Don't give magnetic elements a `hover:-translate-*` lift either.
- **Hero map:**
  - An architecture diagram of what Dhiraj builds. Hover or tap a component to show real résumé facts in the inspector, with links to projects.
  - Packets are simulated and labelled as such.
  - Below 640px the map rotates to a portrait layout with x and y swapped (the `vertical` flag in SystemMap and PacketLayer).

## Performance rules

- **Heavy or looping work stops when nobody can see it:**
  - `PacketLayer`'s rAF loop runs only while the map is on screen and the tab is visible. It is off under reduced motion, uses one draw call, and caps DPR at 2.
  - The map's counters update the DOM directly every 500 ms, so there is no React re-render per packet.
  - Looping CSS animations in project visuals must sit inside `<Pausable>`.
  - `CustomCursor`'s loop sleeps once the ring has settled.
- **Load WebGL** through `next/dynamic` with `ssr: false` inside a client component.
- **Grids:** single-column grids need `grid-cols-[minmax(0,1fr)]`, otherwise wide children (tickers, mono rows) overflow on mobile.

## Conventions

- **Selected work is personal projects only.** Job work (for example the Kimbly Labs trading platform) belongs in Experience, not in `projects`. Hero map nodes about job work link to `#experience`.
- **Adding a project:**
  1. Add a `VisualKey` and a component to `components/project-visuals/visuals.tsx`.
  2. Add an entry to `projects` in `lib/data.ts`.

  `tags` must use the same names as `stack` items. Hero map nodes link to projects through `#project-<slug>`.
- **Blog posts:**
  - Add `content/blog/<slug>.md` with front matter: `title`, `description`, `date` (YYYY-MM-DD), and optionally `updated`, `tags` and `draft`.
  - Drafts render only in dev.
  - Posts flow automatically to /blog, the home Writing section, RSS and the sitemap.
  - Styles are in `.prose-post` in `globals.css`.
  - SEO is built in for every post: canonical URL, OG/Twitter tags, a per-post social card (`app/blog/[slug]/opengraph-image.tsx`), BlogPosting and BreadcrumbList JSON-LD, sitemap, RSS and "Related posts" (shared tags). When writing or editing a post, follow the SEO checklist in `content/blog/_template.md`: title 40-60 characters, description 120-160, several links to primary sources, at least one internal link, and alt text on images.
  - `roadmap.md` holds the SEO, analytics and admin-dashboard plan.
  - External articles (Medium) are a separate list (`externalWriting` in `lib/data.ts`), are never mixed with own posts, and are not in RSS.
- **Cursor:** uses event delegation. Anything matching `a, button, .interactive, [data-cursor]` enlarges the ring, and `data-cursor="Label"` shows a labelled pill.
- **Identity and domain:** change them in `lib/site.ts` only.
- **OG image:** repeats the hero (name, "backend heavy", the Redis path, 800 → 300 ms). Keep the two in sync.
- **External links:** use `target="_blank" rel="noopener noreferrer"`.
- **Newsletter:** don't add a signup form without a real provider behind it. RSS is the current subscribe path.
- **History:** commit 2c30b01 holds the rejected v1 redesign (midnight/amber, wave hero); v2 (this design) is on `main`.
