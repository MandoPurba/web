# romando.dev

Personal portfolio of Romando Purba, Backend Developer (Go, NestJS/TypeScript, PostgreSQL).
Live at [romando.dev](https://romando.dev).

A static Astro site with a neo-brutalist design, scroll-driven GSAP motion, and a site assistant
(a Three.js orb that answers questions about the site's own content).

## Stack

- [Astro](https://astro.build) (static output) on [Bun](https://bun.sh), strict TypeScript
- Tailwind CSS v4, all colors as OKLCH tokens in `src/styles/global.css`
- GSAP + ScrollTrigger for motion, Three.js for the assistant orb only
- MDX content collections for case studies, Medium articles pulled from RSS at build time
- OG images rendered at build time with satori + resvg
- Cloudflare Workers (static assets) for hosting

## Commands

| Command            | Action                                     |
| :----------------- | :----------------------------------------- |
| `bun install`      | Install dependencies                       |
| `bun run dev`      | Start the dev server at `localhost:4321`   |
| `bun run build`    | Build the site to `./dist/`                |
| `bun run preview`  | Preview the build locally                  |
| `bunx astro check` | Type-check `.astro` and `.ts` files        |

## Project structure

```text
src/
├── components/   sections, ui, seo, analytics, assistant, artifacts
├── config/       site.ts: name, links, location, stack
├── content/      projects/*.mdx: case studies
├── data/         page copy (hero, experience, skills, assistant answers, …)
├── layouts/      BaseLayout.astro
├── lib/          SEO, llms.txt, OG images, Medium feed, assistant matching
├── pages/        routes, plus llms.txt, robots.txt, rss.xml, og-default.png
├── scripts/      motion.ts: all scroll and intro animation
└── styles/       global.css: design tokens
public/           favicons, _headers
training/         the assistant's optional fine-tuned model (see training/README.md)
```

## Environment variables

Copy `.env.example` to `.env` for local builds.

| Variable              | Used for                                                                                   |
| :-------------------- | :----------------------------------------------------------------------------------------- |
| `SITE_URL`            | Canonical URLs, sitemap, OG images. Unset or localhost = preview build: `noindex` and `Disallow: /` |
| `PUBLIC_GA_ID`        | Google Analytics 4 (`G-…`), production only, behind a consent banner. Empty = no analytics |
| `PUBLIC_ASSISTANT_AI` | `on` sends typed questions to the fine-tuned model. Off by default: scripted answers only  |

## Deploy

Cloudflare Workers, static assets only (`wrangler.jsonc`), on `romando.dev`. Workers Builds deploys
every push to `main`:

- Build command: `bun run build` · Deploy command: `npx wrangler deploy`
- Build variables: `SITE_URL=https://romando.dev`, `BUN_VERSION=1.4.5` (the Bun that wrote
  `bun.lock`), `PUBLIC_GA_ID` (optional). Set them as **build** variables: runtime variables are
  not read by the build.
- `www.romando.dev` is redirected to `romando.dev` by a Redirect Rule in the Cloudflare dashboard.
- Response headers (security, long cache for `/_astro/*`) live in `public/_headers`; unknown paths
  get `src/pages/404.astro`.

Pull requests run `astro check` and the build in GitHub Actions (`.github/workflows/ci.yml`).

## For LLMs

- [`/llms.txt`](https://romando.dev/llms.txt): short summary with links
- [`/llms-full.txt`](https://romando.dev/llms-full.txt): bio, experience, skills and every case study
