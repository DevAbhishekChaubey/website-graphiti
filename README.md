# Graphiti Research Technologies website

Next.js (App Router) static-export website for Graphiti Research Technologies.

## Commands

```bash
npm install
npm run dev      # local dev (includes Node 25 webstorage workaround)
npm run build    # static export to out/
npm run start    # run Next server (not used for static export)
```

## Structure

- `app/` — routes (`/`, `/qual-at-scale/`, `/mmm/`, `/multimodal-research/`, `/footfall-tracking/`, `/about/`) and root layout/template
- `components/` — shared UI/behavior (header, footer, lead modal, page enter/card effects, smooth scroll)
- `styles/` — global/component/section styles
- `public/` — static assets (`assets/img`, `CNAME`, `.nojekyll`)
- `next.config.ts` — `output: "export"`, `trailingSlash: true`, `images.unoptimized: true`

## Lead capture

The lead modal posts to Formspree. Update the endpoint/fallback in `components/LeadModal.tsx` (`GRAPHITI.formspreeEndpoint` / `fallbackEmail`).

## Notes

- Static export is configured for GitHub Pages/custom domain (`public/CNAME`).
- Do not reintroduce a deploy workflow on `graphiti-v2` (deployment orchestration is handled on `main`).
