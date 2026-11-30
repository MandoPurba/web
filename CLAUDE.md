# CLAUDE.md

Personal portfolio of Romando Purba (Backend Developer). Astro static site, neo-brutalist design, scroll-driven GSAP motion.

## Working agreement
- We work step by step. Do ONLY the task requested. No extra features, refactors, or files.
- Ask before adding any dependency.
- Small diffs. Show what changed, not a recap.
- Never invent content: no fake metrics, testimonials, clients, or articles. Use only facts in "Owner facts" below. If content is missing, leave a `TODO:` placeholder.

## Commands
```sh
bun install
bun run dev       # localhost:4321
bun run build     # ./dist
bun run preview
bunx astro check
```

## Stack (decided — do not change without asking)
- Astro (static output), bun (`bun.lock` is the only lockfile), strict TypeScript 6 (`astro check` does not support TS 7)
- Tailwind v4 (`@tailwindcss/vite`), tokens in `@theme`
- three (vanilla, no React/R3F) ONLY for the assistant orb, lazy-loaded when the browser is idle
- GSAP + ScrollTrigger for scroll-driven animation (no anime.js, no second animation lib)
- No smooth-scroll library: native scrolling only (Lenis was removed as unused)
- MDX content collections for project case studies
- OG images for case studies rendered at build time with satori + @resvg/resvg-js (dev deps; fonts read from the `@fontsource/*` `.woff` files, since satori cannot read woff2)
- Medium articles via RSS at build time (`https://medium.com/feed/@<user>`), parsed with fast-xml-parser. Excerpt + link only, never full article HTML.
- Deploy: Cloudflare Workers, static assets only (`wrangler.jsonc`: `dist/`, custom domains `romando.dev` + `www` redirected to it by a dashboard Redirect Rule, `public/_headers`, `404-page`). Workers Builds deploys `main` (`bun run build`, `npx wrangler deploy`); build env `SITE_URL=https://romando.dev` (unset = noindex preview build) and `BUN_VERSION` = the Bun that wrote `bun.lock`. CI (`.github/workflows/ci.yml`) runs `astro check` + build on every PR. Daily rebuild cron for Medium: TODO.

## Architecture rules
- Sections are `.astro` components → zero JS by default. Motion lives in one bundled script (`src/scripts/motion.ts`) driven by `data-*` hooks.
- Site assistant (`src/components/assistant/`, copy in `src/data/assistant.ts`), on every page and every device. Launcher: a glowing Three.js orb (`orb.ts`) fixed bottom-right; a CSS gradient orb stands in until it loads, without WebGL, or if its shader fails. Its mood is `data-state` on `[data-assistant]`: `idle` · `scan` (clue) · `thinking` · `speaking`; it leans toward the cursor and zooms on hover. The console header shows the same orb, copied into a 2D canvas (one WebGL context only).
  - Clues: hover a link or a `data-hint` element for 1.2 s and it locks onto it (corner brackets) and types what it is in a callout by the core (own `data-hint` first, else derived from the link; copy in `hints`). Hover devices only; not repeated for the same element within 30 s; hidden on scroll; no auto-clicking.
  - Click it: a glass console rises from the bottom (bottom sheet on mobile, centered on desktop). Typed questions go to the fine-tuned model (below) when `PUBLIC_ASSISTANT_AI=on`; suggestion chips, and every model failure or timeout (20 s), get the scripted answers. Scripted answers are built at build time in `src/data/chat.ts` from `src/config/site.ts`, `src/data/*` and published case studies only, in the owner's words ("I"), typed out, with the sections they come from as numbered source links. Questions are matched on keywords (`src/lib/chat.ts`; phrase 2, word 1, word prefix 0.5, ties go to the earlier topic); no match → fallback with the email. Suggestion chips = topics with a `question`. Messages are built with `textContent`, never `innerHTML`; screen readers get each answer whole (the typing is `aria-hidden`). Escape closes it.
  - Model: Qwen2.5 0.5B Instruct + LoRA, trained from `training/` on Colab (`colab.ipynb`, free T4) or on the Mac with mlx-lm (see `training/README.md`), served by llama.cpp on a free Hugging Face Space, reached only through `/api/assistant`, which does not exist yet: the Netlify Function that served it was removed with the move to Cloudflare (`git show a598085:netlify/functions/assistant.mts`), so port it to the Worker before turning `PUBLIC_ASSISTANT_AI` on (it did: same-origin check, per-IP rate limit, 200-char questions, last 4 turns, 25 s upstream timeout; env `ASSISTANT_URL`, `ASSISTANT_API_KEY`). Its system prompt (rules + fact sheet) is `systemPrompt()` in `src/data/chat.ts`, published at `/assistant/facts.json`: training and the endpoint both read that file, so the model always answers with the fact sheet it was trained on. The console labels it as a small AI that can be wrong; sources still come from the scripted match.
  - Training data (`training/data/`): question paraphrases (EN + ID), Indonesian translations of each answer (with the English `source` they were made from; `build_dataset.py` refuses stale or fact-losing ones), narrow Q&A, and refusals (`unknown` → email, `offTopic` → decline). Never put a fact in training data that isn't in `facts.json`. `eval.py` holds out questions; a retrain ships only if all pass. Retrain after any content change.
- Each HTML section = one animation "chapter" (`data-chapter`).
- All meaningful text lives in HTML.

## Design system (neo-brutalism)

### Color tokens: rules
- All colors are CSS variables in OKLCH, shadcn-style semantic naming (`--x` + `--x-foreground`).
- Components use ONLY semantic tokens via Tailwind utilities (`bg-primary`, `text-foreground`, `border-border`).
- NEVER hardcode colors (no hex, no `oklch()`, no `bg-[#...]`, no `text-black`/`text-white`) outside `src/styles/global.css`.
- Rebranding/theming = edit variables only. No component changes.
- Every surface token has a matching `-foreground` with WCAG AA contrast.
- Light mode only: no dark mode, no theme toggle, no `.dark` class or `dark:` variants.

## Analytics
Lives in `src/lib/analytics.ts` (the on/off decision) + `src/components/analytics/{Analytics,ConsentBanner}.astro`, mounted in `BaseLayout`.
- Google Analytics 4, measurement ID from env `PUBLIC_GA_ID`. Never hardcode.
- Load ONLY when `import.meta.env.PROD` and `PUBLIC_GA_ID` is a valid `G-…` ID. Never in dev/preview: the Partytown integration itself is only added in `astro.config.mjs` when that is true (keep the two checks in sync), and the snippet configures nothing on a localhost host, so `bun run preview` sends no hits.
- Load via Partytown (`@astrojs/partytown`, `type="text/partytown"`) → off main thread, must not affect LCP/INP. `forward: ['gtag']` (with `window.gtag` defined in the worker snippet) is what lets the banner's `gtag('consent', 'update', …)` reach gtag inside the worker; a raw `dataLayer.push([...])` is ignored by gtag.js.
- Consent Mode v2: default `denied` for analytics_storage/ad_storage; grant only after user accepts a minimal consent banner.
- Banner: static `.astro`, tiny vanilla script, neo-brutalist style, choice stored in localStorage under `analytics-consent` (try/catch).
- No ads features, no ad_user_data/ad_personalization, `anonymize_ip` default.
- Custom events (later): CTA clicks, outbound links (GitHub/LinkedIn/Medium), project card opens.
- Analytics must never block rendering or break when blocked by ad blockers.

### Tokens (`src/styles/global.css`)
```css
@import "tailwindcss";

:root {
  --background: oklch(0.982 0.022 89.8);        /* cream */
  --foreground: oklch(0 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0 0 0);
  --primary: oklch(0.917 0.192 101.4);          /* yellow */
  --primary-foreground: oklch(0 0 0);
  --secondary: oklch(0.495 0.285 269.1);        /* blue */
  --secondary-foreground: oklch(1 0 0);
  --accent: oklch(0.901 0.240 129.4);           /* green */
  --accent-foreground: oklch(0 0 0);
  --muted: oklch(0.912 0.026 92.4);
  --muted-foreground: oklch(0.36 0.02 90);
  --destructive: oklch(0.506 0.193 27.7);
  --destructive-foreground: oklch(1 0 0);
  --border: oklch(0 0 0);
  --input: oklch(0 0 0);
  --ring: oklch(0.495 0.285 269.1);

  /* Site assistant orb (Three.js reads these at runtime). The only place glow and gradients are allowed. */
  --assistant-a: oklch(0.74 0.16 225);          /* cyan */
  --assistant-b: oklch(0.56 0.26 285);          /* violet */
  --assistant-c: oklch(0.72 0.21 340);          /* pink */
  --assistant-glow: oklch(0.97 0.03 230);       /* rim light */

  --radius: 0rem;
  --border-width: 4px;
  --border-width-sm: 2px;
  --shadow-offset: 6px;
  --shadow-offset-sm: 3px;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --radius-lg: var(--radius);
  --radius-md: var(--radius);
  --radius-sm: var(--radius);

  --shadow-brutal: var(--shadow-offset) var(--shadow-offset) 0 0 var(--border);
  --shadow-brutal-sm: var(--shadow-offset-sm) var(--shadow-offset-sm) 0 0 var(--border);

  --font-display: "Space Grotesk Variable", system-ui, sans-serif;
  --font-sans: "Space Grotesk Variable", system-ui, sans-serif;
  --font-mono: "JetBrains Mono Variable", ui-monospace, monospace;
  --font-hand: "Caveat", cursive;

  --animate-blink: blink 1s steps(1) infinite; /* + @keyframes blink */
}
```

### Usage
- Card: `bg-card text-card-foreground border-(length:--border-width) border-border shadow-brutal`
- Button primary: `bg-primary text-primary-foreground shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none`
- Focus: `focus-visible:outline-(length:--border-width-sm) focus-visible:outline-ring`
- Shadows always derive from `--border`.

### Other rules (unchanged)
- Radius 0, borders 2px/4px only, hard shadows no blur.
- Fonts: Space Grotesk + JetBrains Mono (variable), Caveat 700 for handwritten accents only; all self-hosted, `font-display: swap`.
- Motion 80–300ms, sharp easing. Fluid type with `clamp()`.
- Visible focus ring, WCAG AA contrast.

## Assistant rules
- The orb and its console are the one place that does NOT follow neo-brutalism: generic "AI" look on purpose (noise-displaced sphere, flowing bands, fresnel rim, orbit ring, glow). Glow and gradients are allowed there only. Its colors are the site's brand colors: `--assistant-a/b/c/glow` point at `--accent`/`--secondary`/`--primary`/`--card`, so a rebrand recolors it; the orb resolves them at runtime through a 1×1 canvas (THREE.Color can't parse OKLCH).
- The console and the clue callout are light "liquid glass" with NO blur, after Apple's material and Chris Feijoo's "Liquid Glass in the Browser": `liquid-glass` is the clear frame, `liquid-sheet` the dimming layer that ALL text sits on, `liquid-drop` the small surfaces (utilities in `global.css`). `lens.ts` draws, per element size and corner radius, a convex-squircle bezel refracted by Snell's law (n = 1.5) as a `feDisplacementMap` used through `backdrop-filter: url()` (Chromium only; elsewhere clear glass), plus a specular rim map lit from the top-left (every browser, via `--liquid-spec`); it redraws on resize. Every glass token is mixed from the site palette (`--background`, `--card`, `--foreground`, `--muted-foreground`): the sheet is the page's cream, never brighter than the page, and the visitor bubble and send button are the CTA yellow (`--primary` / `--primary-foreground`). Legibility rests on the sheet: check text against black and against the lightest page colors before lowering `--assistant-sheet` (now ≥ 5.5:1 everywhere).
- The orb loops on purpose (the one ambient animation on the site); everything else follows the 80–300ms rule. Reduced motion: one still frame, redrawn only on mood changes; the global rule stops the CSS motion and typing is skipped. Paused while the tab is hidden.
- Perf: dpr ≤ 2, `powerPreference: 'low-power'`, loaded on idle (never on the critical path, never the LCP element).

## SEO & GEO
- Per page: title, description, canonical, Open Graph + Twitter card (OG image 1200×630).
- Case studies get their own OG image at `/work/<slug>/og.png`, rendered at build time (`src/lib/og/`). Its colors are parsed out of `global.css` and converted from OKLCH to hex, so tokens stay the only source. Other pages use `/og-default.png`, also rendered at build time (`src/lib/og/home.ts`) from the hero's own data (headline lines, photo, sticker, tag, and `hero.og` label + role), so it can't fall behind the page.
- `@astrojs/sitemap`, `robots.txt` (allow GPTBot, ClaudeBot, PerplexityBot).
- JSON-LD `Person` with `sameAs` (GitHub, LinkedIn, Medium).
- `/public/llms.txt` with short factual bio + key links.
- Semantic HTML: one `<h1>`, ordered headings, `<main>`, `<article>`, `<nav>`.
- Write factual, quotable sentences. Avoid vague marketing copy.
- Targets: LCP < 2.5s, CLS ≈ 0.

## Approved site copy (from the final design, Oct 2026)
First-person copy in `src/data/*` and project `teaser` frontmatter was approved by the owner with the final design. It adds these claims on top of the facts below — keep them consistent:
- Principles (reworded Nov 2026 from backend-specific to general, same beliefs): use what's already there (Postgres as the example); fewer moving parts; built for whoever debugs it (structured logs with request IDs); assume it will fail (safe to run twice, recoverable halfway).
- Exam seat booking: owner designed and built the concurrency-safe seat claiming (NestJS + PostgreSQL).
- Graduation screening: owner wrote the Go worker.
- Maintains backend services for MyUT. First backend job.
- Side projects: Rust + PostgreSQL LISTEN/NOTIFY sync experiment; REST API in Actix Web (both written up on Medium).
- Now (Nov 2026): learning the fundamentals (data structures and algorithms, distributed systems) alongside the CS degree, because AI now helps with frameworks and boilerplate; building backend and mobile apps plus research; reading books, not all about tech (no specific titles: owner's choice). Course names are deliberately not listed (they change too often).
- Toolbox also includes SQL, PHP, Laravel, Actix Web, CI/CD.

## Owner facts (single source of truth for content)
- Name: Romando Purba (also known as Romando Sigumonrong, Romando Purba Sigumonrong: `site.alternateNames`)
- Role: Backend Developer (Go, NestJS/TypeScript, PostgreSQL)
- Presented as: Software Engineer (`site.role`: page titles, OG cards, RSS, the "I'm …" intro, JSON-LD occupation). The job title at Universitas Terbuka stays Backend Developer (`site.jobTitle`: experience, case-study role, JSON-LD `jobTitle`).
- Location: Pamulang, South Tangerang, Indonesia
- Email: prb.romando@gmail.com
- Current: Backend Developer, Directorate of Digital Technology (DTD), Universitas Terbuka — Nov 2022–present
- Scale: national university platform serving 800K+ students

### Key work (use for case studies)
1. **Course registration & exam seat booking** — 857K+ registrations. Self-service seat booking by location/date/session. Double-booking prevented via atomic seat claiming (`FOR UPDATE SKIP LOCKED`), 2-hour holds, expired-seat reclaim based on billing status.
2. **Graduation screening service** — evaluates thousands of students per study program each period. Cron workers on a DB job queue to avoid API timeouts. Being redesigned as a Go worker on a Postgres-backed queue: atomic batch claiming, per-student fan-out, lease-based recovery, retries with backoff; interrupted batches resume without reprocessing. Per-host concurrency limits + timeouts for legacy PHP grading servers; decision-critical reads routed to primary to avoid replica lag.
3. **MyUT** — student portal for 800K+ students (academic records, GPA, courses).
4. **Legacy migration** — Laravel → NestJS and Go services within the first year.
5. **Student Record System (SRS)** — staff modules: registration, tutorials (TTM), graduation, certification.
6. **BIMON** — online academic supervision platform for Master's students.
7. **Auth** — Microsoft 365 SSO + RBAC. Integration tests for job claiming/lease behavior; GitLab CI.

### Skills
- Languages: Go, TypeScript, JavaScript, Python, Rust (personal projects)
- Backend: NestJS, Node.js, REST, GraphQL, microservices
- Async: job queues, background workers, cron, retry & backoff
- Databases: PostgreSQL (query optimization, row-level locking, primary/replica), Redis
- DevOps: Git, GitLab CI, Docker, Linux
- Certification: Microsoft Certified: Azure AI Fundamentals

### Education
- B.Sc. Computer Science, Universitas Cakrawala — Mar 2026–2030 (expected)
- Multimedia, SMK Negeri 1 Raya — 2020