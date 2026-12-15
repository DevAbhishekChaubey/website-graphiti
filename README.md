# Graphiti Research Technologies website

Next.js (App Router) static-export website for **Graphiti Research Technologies** (`graphitirt.com`).

## Commands

Requires Node.js `>=18`.

```bash
npm ci             # install dependencies cleanly
npm run dev        # cross-platform local dev server (auto-applies Node 25 webstorage flag)
npm run build      # static export to out/
npm run serve      # preview exported out/ at http://localhost:8080 (override with PORT)
npm start          # build + serve out/ locally
npm run typecheck  # TypeScript check (tsc --noEmit)
npm test           # verify SEO/AI files, links, assets, CNAME, workflow & HTTP serving
```

## Structure

- `app/` — routes (`/`, `/qual-at-scale/`, `/mmm/`, `/multimodal-research/`, `/footfall-tracking/`, `/about/`), root layout/template, and static metadata routes (`robots.ts`, `sitemap.ts`, `manifest.ts`)
- `components/` — shared UI/behavior (`Header`, `Footer`, `LeadModal`, `CardDepthFX`, `SmoothScroll`, `JsonLd`)
- `lib/seo.ts` — centralized canonical URL (`NEXT_PUBLIC_SITE_URL`, defaults to `https://graphitirt.com`), per-page metadata, Open Graph/Twitter cards, and JSON-LD builders
- `styles/` — global, component, section, and illustration styles
- `public/` — static assets (`assets/img`, `favicon.svg`, `CNAME`, `.nojekyll`, `llms.txt`, `llm.txt`, `llms-full.txt`)
- `scripts/` — cross-platform `dev.mjs` launcher and path-safe static `serve.mjs` preview server
- `tests/` — zero-dependency `node:test` suites (`seo.test.mjs`, `deploy.test.mjs`)
- `.github/workflows/deploy.yml` — GitHub Actions CI/CD deploying `out/` to GitHub Pages on push to `main`

## Lead capture (Formspree)

The 3-step lead modal ([components/LeadModal.tsx](components/LeadModal.tsx)) submits to Formspree (`xqpqrlob`) using the official `@formspree/ajax@1` SDK (for Formshield inbox delivery) with an autofill-safe hidden `_gotcha` field, falling back gracefully to `fetch()` and a `mailto:` link if the SDK is unavailable.

## Deployment (GitHub Pages)

1. Push or merge to `main` (or run **Deploy to GitHub Pages** manually via `workflow_dispatch`).
2. CI runs `npm ci` → `npm run build` → `npx tsc --noEmit` → `npm test`, then uploads `out/` and deploys to GitHub Pages.
3. Custom domain is configured in `public/CNAME` (currently `dev.graphitirt.com` for staging; switch to `graphitirt.com` when cutting over to production).
4. SEO canonical URLs default to `https://graphitirt.com` and can be overridden at build time with `NEXT_PUBLIC_SITE_URL`.
