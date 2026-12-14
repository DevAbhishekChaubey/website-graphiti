# Graphiti Research Technologies — Website Guide

A zero-dependency static website for **Graphiti Research Technologies** (`graphitirt.com`), written in plain HTML, CSS, and vanilla JavaScript. A small 74-line Node script (`scripts/build.js`) stitches shared partials (head, header, footer, contact form) into each page and outputs the deployable site into `dist/`.

> **Golden rule:** Always edit files inside **`src/`** (or `scripts/`). Never edit `dist/` — it is generated fresh every time you run `npm run build` and is ignored by Git so there is no duplicate-file confusion in the codebase.

---

## 1. Quick Start

**Requirements:** Node.js **18 or newer**. There are **no npm packages** to install.

```bash
npm run build   # Builds src/ into dist/ (wipes & recreates dist/, adds .nojekyll)
npm test        # Verifies links, anchors, case-sensitivity, workflow & /website-graphiti/ subpath HTTP
npm run serve   # Serves dist/ locally at http://localhost:8080
npm start       # Runs build first, then starts the local preview server
```

To use a different local preview port:

```powershell
# PowerShell
$env:PORT=3000; npm run serve
```

```bash
# macOS / Linux / Git Bash
PORT=3000 npm run serve
```

### How the pipeline works

```text
src/pages/*.html      (8 page bodies with @page metadata & @include tags)
  + src/partials/*.html (shared head, header, footer, contact form)
  + src/css/            (6 modular CSS files)
  + src/js/             (1 small vanilla JS file)
  + src/assets/         (SVG icons & page illustrations)
          │
          ▼  npm run build  (scripts/build.js)
        dist/           (generated, gitignored — upload this folder to any static host)
          │
          ▼  npm run serve  (scripts/serve.js)
  http://localhost:8080
```

Because `dist/` is gitignored and not kept in the repo, run `npm run build` (or `npm start`) whenever you want to preview locally or generate files for deployment (Netlify, Vercel, GitHub Pages, S3, cPanel, etc.).

---

## 2. Repository Map

```text
website-graphiti/
├── .github/
│   └── workflows/
│       └── deploy.yml        # GitHub Actions workflow: builds, tests & deploys dist/ to GitHub Pages
├── assets/                   # Official Graphiti brand files (PNG, SVG, PDF, wallpaper)
│                             # NOTE: Not copied into builds yet — see Section 4.6
├── scripts/
│   ├── build.js              # Static site generator (~75 lines, zero dependencies)
│   ├── serve.js              # Local HTTP preview server (18 lines, zero dependencies)
│   └── test-pages.js         # GitHub Pages build, link, anchor & subpath HTTP test suite
├── src/                      # SINGLE SOURCE OF TRUTH — edit all website code here
│   ├── pages/                # One HTML file per page (8 pages total)
│   │   ├── index.html        # Home page
│   │   ├── mimir.html        # Mimir — Agentic AI modelling
│   │   ├── qualisense.html   # Qualisense — AI qualitative intelligence + Kiki
│   │   ├── gnetra.html       # Gnetra — In-store footfall & engagement analytics
│   │   ├── research.html     # Market research + Technology & AI services
│   │   ├── work.html         # Anonymised case studies
│   │   ├── about.html        # About Graphiti & principles
│   │   └── thank-you.html    # Contact form confirmation page
│   ├── partials/             # Reusable HTML fragments injected via <!-- @include name -->
│   │   ├── head.html         # <!doctype>, <head>, Google Fonts, CSS link, opens <body>
│   │   ├── header.html       # Sticky top bar, logo, responsive nav, opens <main>
│   │   ├── footer.html       # Closes </main>, footer links, JS tag, closes </html>
│   │   └── contact.html      # Contact section & form (currently included on index.html)
│   ├── css/                  # Layered stylesheets imported by main.css
│   │   ├── main.css          # Entry point — defines exact load order
│   │   ├── tokens.css        # Brand colours, typography, spacing, radii (CSS variables)
│   │   ├── base.css          # Resets, defaults, accessibility helpers
│   │   ├── layout.css        # Container, sections, stacks, split columns, responsive grids
│   │   ├── components.css    # Reusable UI blocks (header, hero, buttons, cards, forms...)
│   │   └── pages.css         # One-off widgets used on individual pages
│   ├── js/
│   │   └── main.js           # Mobile menu toggle, footer year, contact form submission
│   └── assets/               # Assets copied directly into dist/assets/
│       ├── logo.svg          # Official full lockup (cropped from assets/Graphiti transparent.svg)
│       ├── logo-mark.svg     # Official square icon mark (used in footer)
│       ├── favicon.svg       # Adaptive square icon mark (dark on light tabs, white on dark tabs)
│       └── img/              # 9 custom page SVG illustrations + check.svg mask icon
├── package.json              # npm scripts (build, serve, start) & Node >=18 requirement
├── .editorconfig             # Formatting rules (UTF-8, 2 spaces, LF, final newline)
├── .gitignore                # Ignores node_modules/, dist/, .DS_Store, CLAUDE.md, AGENTS.md
└── README.md                 # This guide
```

---

## 3. Code Walkthrough (File by File)

### 3.1 Build & Preview Tooling (`scripts/`)

#### `scripts/build.js` (74 lines)
A custom, zero-dependency static site builder using only Node's built-in `fs` and `path`. Every time you run `npm run build`, it performs 6 steps:

1. **Clean output:** Deletes `dist/` completely (`fs.rmSync`) and creates a fresh empty `dist/`.
2. **Discover pages:** Lists all `.html` files directly inside `src/pages/` (top-level only; subfolders are not scanned).
3. **Parse `@page` metadata:** Reads the required directive at the top of each page:
   ```html
   <!-- @page title="Page Title" description="Meta description" nav="mimir" -->
   ```
   - Extracts every `key="value"` pair and strips the `@page` comment from the output HTML.
   - Throws an error if the `<!-- @page ... -->` comment is missing.
4. **Expand partials:** Replaces every `<!-- @include name -->` with the contents of `src/partials/<name>.html`. Throws an error if a referenced partial does not exist.
5. **Inject variables & active nav state:**
   - Replaces `{{title}}` (defaults to `"Graphiti Research Technologies"`) and `{{description}}` (defaults to `""`), escaping `&`, `"`, `<`, `>` for HTML safety.
   - If `nav="..."` is provided, finds `data-nav="<nav>"` in the rendered HTML and appends `aria-current="page"`, which highlights that item in the header navigation.
6. **Copy static folders:** Recursively copies `src/css/`, `src/js/`, and `src/assets/` into `dist/`.

**Important limitations to know when building on `build.js`:**
- **Single-pass includes:** A partial cannot `<!-- @include ... -->` another partial.
- **Flat pages folder:** Nested paths like `src/pages/blog/post.html` are not processed unless you make the page scanner recursive.
- **Only two template placeholders:** Only `{{title}}` and `{{description}}` are wired up right now. Adding Open Graph tags or canonical URLs requires adding new replacements in `renderPage()`.
- **No watch mode or minification:** Re-run `npm run build` after edits; files are copied as-is.

#### `scripts/serve.js` (18 lines)
A lightweight Node `http` static file server for previewing `dist/`:
- Listens on `process.env.PORT || 8080`.
- Strips query strings (`?foo=bar`), decodes URLs, and maps trailing `/` to `index.html`.
- Includes a path-traversal guard (`file.startsWith(DIST)`) and returns `404 Not found` if a file does not exist.
- Serves MIME types for `.html`, `.css`, `.js`, `.svg`, `.png`, `.jpg`, and `.ico` (anything else falls back to `application/octet-stream`).

**Dev-server quirks to keep in mind:**
- You must run `npm run build` first — if `dist/` doesn't exist yet, every URL returns `404`.
- If you add `.webp`, `.woff2`, `.pdf`, or `.json` files to `src/assets/`, add their MIME types to the `TYPES` object in `scripts/serve.js`.
- No live reload — refresh your browser after rebuilding.

---

### 3.2 Shared HTML Partials (`src/partials/`)

| File | Responsibility | Key Details |
|---|---|---|
| `head.html` | Opens `<!doctype html>`, `<html lang="en">`, `<head>`, and `<body>`. | Inserts `{{title}}` and `{{description}}`, sets `assets/favicon.svg`, preconnects & loads **DM Sans** (400–700) and **Plus Jakarta Sans** (600–800) from Google Fonts, and loads `css/main.css`. Add analytics scripts or Open Graph meta tags here. |
| `header.html` | Renders the sticky top bar (`<header class="site-header">`) and opens `<main>`. | Official full lockup logo (`assets/logo.svg`, `197×38`) linking to `index.html`, accessible hamburger toggle `.nav-toggle` (`aria-controls="site-nav"`, `aria-expanded="false"`), 6 nav links with `data-nav` attributes (`mimir`, `qualisense`, `gnetra`, `research`, `work`, `about`), and the `Let’s talk` CTA button pointing to `index.html#contact`. |
| `footer.html` | Closes `</main>`, renders `<footer class="site-footer">`, loads `js/main.js`, and closes `</body></html>`. | Displays official square icon mark (`assets/logo-mark.svg`, `24×24`), `© <span data-year>2026</span> Graphiti Research Technologies · Gurgaon, India`, links to all 6 internal pages + Contact, plus external links to `https://quali-sense.ai` and `https://gnetra.com` (`target="_blank" rel="noopener"`). |
| `contact.html` | The `#contact` section containing the contact details & inquiry form. | Included **only on `index.html`** — CTA buttons on all other pages link to `index.html#contact`. Displays clickable `mailto:admin@graphitirt.com` and Gurgaon, Delhi NCR details, and renders `<form data-contact-form action="https://formspree.io/f/xqpqrlob" method="POST">` with inputs `name` (required), `email` (required), `interest` (5 options), `message`, hidden `_gotcha` honeypot, submit button, per-field `[data-field-error]` slots, and accessible `.form__status` (`role="status"`). |

---

### 3.3 Pages (`src/pages/`)

Every page follows the exact same skeleton:

```html
<!-- @page title="..." description="..." nav="..." -->
<!-- @include head -->
<!-- @include header -->
  ... page <section> blocks ...
<!-- @include footer -->
```

| File | `nav` value | Hero theme | Key Sections & In-Page Anchors |
|---|---|---|---|
| `index.html` | `home` *(highlights no top nav link, since none has `data-nav="home"`)* | `.hero--navy` | 1. Hero (`home.svg`) with CTAs to `#offers` and `#contact`<br>2. **How it comes together:** interactive `.flow` diagram linking to Mimir, Qualisense, Gnetra, Research<br>3. **`#offers`:** 3 AI product cards (with inline SVG icons + external links to `quali-sense.ai` and `gnetra.com`) + 2 service cards (`research.html` & `research.html#technology`)<br>4. **Work & About teasers** (`work.svg`, `about.svg`)<br>5. **`<!-- @include contact -->`** (`#contact`) |
| `mimir.html` | `mimir` | `.hero--blue` | 1. Hero (`mimir.svg`) with CTAs to `#poc` and `#questions`<br>2. **Threshold example:** custom inline `<svg>` curve chart (labelled illustrative)<br>3. **`#questions`:** 8 business question cards<br>4. **Levers & Data:** 5 levers (Distribution, Brand health, Media, Trade schemes, Price), 8 data source chips, and 3 confidence badges (`Firm`, `Directional`, `Not readable`)<br>5. **What you get:** 6 numbered outputs (Share bridge → Share simulator)<br>6. **How it works (dark panel):** 3 steps (`Frame`, `Model`, `Sign off`) + 4 stat tiles (`2,000+`/`4,000+`, `Days`/`10–14`, `~1/5`, `Every cut`)<br>7. **FMCG case study** (anonymised) + 3 "Who it's for" cards<br>8. **`#poc`:** Blue PoC CTA band |
| `qualisense.html` | `qualisense` | `.hero--teal` | 1. Hero (`qualisense.svg`) with CTAs to `#contact`, `#kiki`, and `https://quali-sense.ai`<br>2. **Evidence matrix:** sample 5×8 heatmap (`R1`–`R8` × 5 themes, `R4` highlighted) + sample verbatim quote<br>3. **Analysis engine:** 7 pipeline cards (`Stage 0: Transcription` through `Stage 6: Cohort analysis`) + 3 capability cards<br>4. **`#kiki` (dark panel):** Kiki AI voice interviewing agent (`kiki.svg`, SMS link, Hindi default + other languages)<br>5. **Use cases & pricing:** 5 chips, target audiences, per-minute pricing (`₹` / `USD`)<br>6. Cyan walkthrough CTA band |
| `gnetra.html` | `gnetra` | `.hero--gold` | 1. Hero (`gnetra.svg`) with CTAs to `#contact`, `#privacy`, and `https://gnetra.com`<br>2. **Weekly view:** sample showroom dashboard with 3-bar funnel (`4,820` → `612` → `238`) + 6-zone dwell heatmap<br>3. **Six metrics:** Unique footfalls, Pass-by opportunity, Entrants, Conversion, Dwell time, Zonal analytics<br>4. **`#privacy` (dark `.panel.split`):** 4-item privacy checklist (no cameras, no facial recognition, no PII, anonymised mobile signals)<br>5. **Sectors & pilot:** Dealerships, Cafés, Retail chains + NCR café chain pilot + per-device pricing card<br>6. Gold pilot CTA band |
| `research.html` | `research` | `.hero--coral` | 1. Hero (`research.svg`) + 7 industry chips<br>2. **What we research:** 8 service cards + 4-step `.approach` arrow strip<br>3. **`#technology` (dark panel):** `tech.svg` + 3 tiles (Software, AI integration, Research tooling)<br>4. Blue CTA band |
| `work.html` | `work` | `.hero--navy` | 1. Hero (`work.svg`)<br>2. **7 anonymised case studies** using `.case` cards colour-coded by practice (`--blue` Mimir, `--teal` Qualisense, `--gold` Gnetra, `--grey` Research/Consulting) + 7 industry chips<br>3. Blue CTA band |
| `about.html` | `about` | `.hero--sky` | 1. Hero (`about.svg`)<br>2. **What we do:** 4 linked summary cards (Research, Mimir, Qualisense, Gnetra)<br>3. **How we work (dark panel):** 5 numbered principles<br>4. **3 highlight cards:** Senior attention (~3 modelling studies at a time), Honest from the start, Based in Gurgaon<br>5. Blue CTA band |
| `thank-you.html` | *(none)* | `.thankyou` | Post-submission confirmation card (`Email sent` badge, clickable `mailto:admin@graphitirt.com`, links back to `index.html` and `index.html#offers`). |

---

### 3.4 Stylesheets (`src/css/`)

`src/css/main.css` loads the 5 CSS layers in strict specificity order:

```text
tokens.css  →  base.css  →  layout.css  →  components.css  →  pages.css
```

Class naming follows a lightweight BEM convention (`.block`, `.block__element`, `.block--modifier`). A few one-off data colours (lever dots, funnel bar widths/colours, numbered badge fills) live inline right next to the data in HTML.

#### 1. `src/css/tokens.css` — Design System Variables
Edit this single file to update brand colours, typography, radii, shadows, or spacing site-wide.

| Token | Value | Purpose |
|---|---|---|
| `--navy` / `--navy-700` / `--navy-900` | `#0b1f3a` / `#11294b` / `#071528` | Primary ink, dark panels, Home & Work heroes |
| `--blue` / `--blue-400` / `--blue-300` | `#1e56d0` / `#4f9cf0` / `#86bdf7` | Brand blue, links, Mimir hero & cards |
| `--gold` / `--gold-200` / `--gold-text` | `#ffb020` / `#ffd27a` / `#8a5d00` | Primary accents, buttons, focus rings, Gnetra |
| `--teal` / `--teal-700` / `--cyan` | `#12b5a5` / `#0f8a85` / `#5fd4e0` | Qualisense hero, matrix, accents |
| `--coral` / `--red-orange` | `#ff7a59` / `#ff6b4a` | Research hero & highlights |
| `--tint-blue` / `--tint-teal` / `--tint-teal-50` / `--tint-gold` / `--tint-grey` | `#e6efff` / `#dcf7f3` / `#eefaf8` / `#fff1d6` / `#f4f7ff` | Soft card & section backgrounds |
| `--ink` / `--muted` / `--on-dark` / `--line` / `--line-strong` | `#0b1f3a` / `#4a5a72` / `#cfdef2` / `#e6edf6` / `#c9d6e8` | Text hierarchy & borders |
| `--font-display` / `--font-body` | `Plus Jakarta Sans` / `DM Sans` | Headings vs body copy |
| `--fs-hero` / `--fs-h2` / `--fs-lead` | `clamp(42px, 5.2vw, 70px)` / `clamp(30px, 3.4vw, 44px)` / `18px` | Fluid heading & lead sizing |
| `--container` / `--gutter` / `--section-y` | `1200px` / `max(5vw, 20px)` / `88px` | Page width, side padding, vertical rhythm |
| `--radius-sm` / `--radius` / `--radius-lg` / `--radius-xl` | `14px` / `22px` / `28px` / `32px` | Rounded corners scale |

#### 2. `src/css/base.css` — Resets & Accessibility
- Global `box-sizing: border-box; min-width: 0;` (prevents grid/flex children from overflowing).
- `scroll-padding-top: 88px` so anchor links (`#contact`, `#kiki`, `#privacy`, `#technology`) aren't hidden behind the sticky header.
- `body` uses `16px` DM Sans, `line-height: 1.55`, and `overflow-x: clip`.
- Headings use `text-wrap: balance`; `:focus-visible` shows a `3px solid var(--gold)` outline; includes `.visually-hidden` for screen readers and respects `prefers-reduced-motion: reduce`.

#### 3. `src/css/layout.css` — Structural Primitives
- **`.container`**: Centers content at max `1200px` with responsive horizontal gutters.
- **`.section`**: Vertical padding (`88px`). Modifiers: `.section--tight` (`64px`), `.section--flush-top` (`padding-top: 0`), `.section--tint` (light grey band).
- **`.stack`** / **`.stack--sm`**: Vertical flex column with `32px` / `14px` gap.
- **`.section-head`**: Constrained intro header block (`max-width: 680px`).
- **`.split`**: Two equal columns (`1fr 1fr`, `48px` gap) that automatically stack into 1 column at `≤ 760px`.
- **`.grid`**: Auto-fitting responsive CSS grid that never overflows narrow screens (`minmax(min(100%, ...), 1fr)`):
  - `.grid` (min `280px`) · `.grid--sm` (`200px`) · `.grid--md` (`240px`) · `.grid--wide` (`420px`).

#### 4. `src/css/components.css` — Reusable UI Library
Quick reference of classes you can combine anywhere:
- **Header & Nav:** `.site-header`, `.brand`, `.nav`, `.nav__link` (bold blue on `[aria-current="page"]`), `.nav-toggle` (collapses into dropdown drawer at **`≤ 960px`**).
- **Buttons:** `.btn` + sizes (`.btn--sm`, `.btn--lg`) + styles (`.btn--gold`, `.btn--white`, `.btn--navy`, `.btn--blue`, `.btn--outline`) wrapped in `.btn-row`.
- **Pills:** `.pill` + `.pill--blue`, `--navy`, `--gold`, `--glass`, `--teal`, `--sand`, `--white`.
- **Heroes:** `.hero` + `.hero--navy | --blue | --teal | --gold | --coral | --sky`, with heading spans `.accent-gold | -gold-light | -white | -blue`.
- **Cards:** `.card` + layout (`.card--compact`, `.card--row`) + themes (`.card--blue | --navy | --teal | --gold | --sky | --grey | --white | --teal-solid`), `.card__links`, `.card__link` (`--ext`, `--white`, `--teal`, `--gold`), `.icon-tile`.
- **Panels & CTAs:** `.panel` (big rounded dark navy block) + `.panel__tile`; `.cta` + `.cta--blue | --gold | --cyan`.
- **Lists & Figures:** `.chips` / `.chip` (`--white`, `--soft`, `--blue`, `--teal`), `.checklist` (uses `../assets/img/check.svg` via CSS `mask`), `.numbered` + `.numbered__badge`, `.stat` (`__value`, `__label`), `.figure-card` (elevated chart card with `--shadow`).
- **Contact & Footer:** `.contact` (2-col dark box, stacks at `≤ 760px`), `.form` / `.form__full` / `.form__status`, `.site-footer`.

#### 5. `src/css/pages.css` — Page-Specific Widgets
Contains CSS used on only one page:
- **Home:** `.flow` (question → framing → 4 product tiles → signed-off answer) & `.teaser` (Work/About horizontal image cards).
- **Mimir:** `.lever` (dot + name + description rows), `.confidence` (badge strip), `.output` (numbered deliverables), `.steps` (3-step dark panel grid).
- **Qualisense:** `.matrix` (9-column heatmap grid with `--0` to `--3` shading & `--focus` gold outline), `.verbatim` (quote callout), `.stages` / `.stage` (Stage 0–6 cards with `--final`), `.kiki` (0.8fr / 1.2fr split, stacks at `≤ 760px`).
- **Gnetra:** `.funnel` (progress bars) & `.zones` (3-column dwell heatmap with `--0` to `--3` intensities).
- **Research:** `.approach` (horizontal arrow-connected pills).
- **Work:** `.case` (3-column case study cards with `--blue`, `--teal`, `--gold`, `--grey` themes).
- **Layout override note:** The final line `.panel.split { display: grid; }` restores grid layout when `.panel` (which sets `display: flex` in `components.css`) is combined with `.split` (used on `gnetra.html`'s `#privacy` section).

#### Responsive Breakpoints Summary
| Breakpoint | What Changes |
|---|---|
| `≤ 960px` | Desktop nav hides; `.nav-toggle` hamburger appears; clicking toggles `.nav.is-open` full-width dropdown (closes on link click or `Escape`). |
| `≤ 760px` | `.split`, `.contact`, and `.kiki` collapse from 2 columns to 1 column. |
| `≤ 420px` | Qualisense `.matrix` scrolls horizontally cleanly inside its card; Gnetra `.zones` shifts to 2 columns. |
| All widths | `.grid*` classes auto-wrap smoothly using CSS Grid `auto-fit` without media queries; headings scale fluidly via `clamp()`. |

---

### 3.5 Client-Side JavaScript (`src/js/main.js`)

A single self-invoking vanilla JS script with zero dependencies, handling **3 behaviours**:

1. **Mobile navigation toggle:** Listens for clicks on `.nav-toggle`, toggles `.is-open` on `#site-nav`, syncs `aria-expanded` (`"true"` / `"false"`), and closes the drawer on nav link click or `Escape`.
2. **Dynamic copyright year:** Finds `[data-year]` in the footer and replaces the hardcoded fallback (`2026`) with `new Date().getFullYear()`.
3. **Contact form handler:** Listens for `submit` on `[data-contact-form]` and submits via native zero-dependency `fetch()` (`POST`, `FormData`, `Accept: application/json`) to the form's `action` URL (no third-party CDN script required):
   - Shows `"Sending…"` and disables the submit button while in flight.
   - Resets the form, updates `.form__status`, and redirects to relative `thank-you.html` on HTTP 2xx.
   - Parses Formspree's JSON `errors` array to highlight invalid fields (`aria-invalid="true"` + `[data-field-error]`) and displays accessible error feedback on HTTP/network failures.

---

### 3.6 Visual Assets (`src/assets/` vs Root `assets/`)

#### Active site assets (`src/assets/` — copied into `dist/assets/`)
| File | Used On | Notes |
|---|---|---|
| `logo.svg` | Every page (`header.html`) | Official horizontal lockup (icon + "GRAPHITI RESEARCH TECHNOLOGIES", `300×58` viewBox, rendered at `38px` height, `30px` on `≤ 480px`), extracted from `assets/Graphiti transparent.svg`. |
| `logo-mark.svg` | Every page (`footer.html`) | Official square chart icon mark (`78×78` viewBox, rendered at `24×24`), extracted from `assets/Graphiti transparent.svg`. |
| `favicon.svg` | Every page (`head.html`) | Adaptive square chart icon mark (`#282828` on light browser tabs, `#ffffff` on dark tabs via `prefers-color-scheme`). |
| `img/check.svg` | `gnetra.html` (`#privacy` checklist) | Used as a CSS `mask` in `components.css` (`.checklist li::before`), tinted with `--gold`. |
| `img/home.svg` | `index.html` | Researcher desk with bar chart, trend line, and insights. |
| `img/mimir.svg` | `mimir.html` | Well of data with rising bars & network over city skyline. |
| `img/qualisense.svg` | `qualisense.html` | Researcher interviewing respondent with matrix forming. |
| `img/kiki.svg` | `qualisense.html` (`#kiki`) | Phone running Kiki voice interview with `HI` / `EN` language chips. |
| `img/gnetra.svg` | `gnetra.html` | Car showroom with wireless sensor & anonymous passers-by. |
| `img/research.svg` | `research.html` | Researcher with magnifier & survey clipboard. |
| `img/tech.svg` | `research.html` (`#technology`) | Laptop with code and analytics card. |
| `img/work.svg` | `work.html`, `index.html` (teaser) | Stacked colour-coded case-study cards. |
| `img/about.svg` | `about.html`, `index.html` (teaser) | Graphiti office building in Gurgaon. |

#### Brand source files (`assets/` at repo root — NOT in builds)
The root `assets/` directory holds the original 7 Graphiti brand source files (`Graphiti.svg`, `Graphiti transparent.svg`, `Graphiti.png`, `Graphiti transparent.png`, `Graphiti Logo White.png`, `Graphiti Wallpaper.png`, `Graphiti Transparent.pdf`). **`scripts/build.js` does not copy this root folder** — the active website uses the tightly cropped vector derivatives in `src/assets/` (`logo.svg`, `logo-mark.svg`, `favicon.svg`).

---

## 4. How to Build & Extend This Site

### Add a new page
1. Copy an existing page in `src/pages/` (e.g., `src/pages/about.html`) to `src/pages/pricing.html`.
2. Update line 1 with the new page's `@page` metadata:
   ```html
   <!-- @page title="Pricing | Graphiti Research Technologies" description="…" nav="pricing" -->
   ```
3. Add a matching link in `src/partials/header.html` (`data-nav="pricing"`) and `src/partials/footer.html`.
4. Run `npm run build` (or `npm start`) to build and preview.

### Add a new reusable partial
1. Create `src/partials/my-block.html`.
2. Insert `<!-- @include my-block -->` inside any file in `src/pages/`.
3. Remember: includes are single-pass, so only put `<!-- @include ... -->` inside `src/pages/*.html`, not inside another partial.

### Change brand colours, fonts, or spacing
- Edit CSS variables in `src/css/tokens.css`.
- If you change fonts, also update the Google Fonts `<link>` in `src/partials/head.html`.

### Update the contact form endpoint
1. Open `src/partials/contact.html`.
2. Update the Formspree form URL in `action="https://formspree.io/f/<id>"`.
3. Rebuild with `npm run build` and verify with `npm test`. `src/js/main.js` reads `form.getAttribute('action')` automatically.

### Swap in the real Graphiti logo
1. Copy/optimize the preferred SVG/PNG from root `assets/` (for example `assets/Graphiti transparent.svg`) into `src/assets/`.
2. Replace `src/assets/logo.svg` (and `src/assets/favicon.svg`), adjusting `.brand img` and `.site-footer__brand img` dimensions in `src/css/components.css` if the official logo is wider than a `1:1` square.

### Add a case study to `work.html`
1. Open `src/pages/work.html`.
2. Copy an `<article class="case ...">` block and pick the colour modifier matching the practice:
   - `case--blue` (Mimir) · `case--teal` (Qualisense) · `case--gold` (Gnetra) · `case--grey` (Market research / consulting).

### Add new `@page` template fields (e.g. Open Graph tags)
1. Add the attribute to a page's `<!-- @page ... ogImage="..." -->` comment.
2. Add `{{ogImage}}` to `src/partials/head.html`.
3. Add a `.replace(/\{\{ogImage\}\}/g, escapeHtml(settings.ogImage || ''))` line inside `renderPage()` in `scripts/build.js`.

---

## 5. Deploying to GitHub Pages

The site is configured for automatic deployment via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) while keeping `dist/` out of Git:

1. Every push to `main` (or manual run from the **Actions** tab) runs `npm run build`, verifies every page/link/asset with `npm test`, and publishes `dist/` to GitHub Pages.
2. **One-time GitHub repository setting:** Open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Once enabled, the site publishes to **`https://devabhishekchaubey.github.io/website-graphiti/`**.
   - Every HTML and CSS asset path in `src/` is relative, so the site works identically under `/website-graphiti/` and on a custom root domain (e.g. `graphitirt.com`).
   - `scripts/build.js` writes `dist/.nojekyll` on every build so GitHub Pages serves static files directly without Jekyll processing.

---

## 6. Pre-Launch Checklist (Open Items in Code)

- [x] **Contact details:** Added clickable `admin@graphitirt.com` and Gurgaon, Delhi NCR in `src/partials/contact.html` and `src/pages/thank-you.html`.
- [x] **Contact form endpoint:** Connected Formspree (`xqpqrlob`) via native zero-dependency `fetch()` with redirect to `thank-you.html` and verified delivery to `admin@graphitirt.com`.
- [x] **Final logo & favicon:** Replaced placeholder logos with official cropped SVGs (`src/assets/logo.svg`, `src/assets/logo-mark.svg`, `src/assets/favicon.svg`, and the building mark in `src/assets/img/about.svg`).
- [x] **External links:** Verified `https://quali-sense.ai` and `https://gnetra.com` return HTTP 200 over HTTPS cleanly.
- [ ] **Client anonymity:** Keep all case studies anonymised unless written permission is obtained.
- [ ] **SEO & analytics:** Add analytics snippet and Open Graph tags in `src/partials/head.html`; add `robots.txt` and `sitemap.xml` if needed (and update `scripts/build.js` to copy them into `dist/`).

---

## 7. Content & Editorial Rules

Follow these guardrails whenever writing or editing copy on the site:

- Never fabricate statistics, client results, accuracy figures, certifications, or testimonials.
- Never name the FMCG modelling client or its category — always refer to **"a large national FMCG company"**.
- Do not publish specific client findings (thresholds, win-rates, coefficients).
- Do not disparage traditional MMM vendors, agencies, or in-house teams.
- **Gnetra privacy rule:** Never claim repeat-visitor identification, facial recognition, or personal identification of any kind.
- **Mimir model counts:** Use **"2,000+ regression models"**, or **"4,000+ including robustness re-runs"**.
- Keep the **"Sample content" / "Sample figures"** labels on the Qualisense evidence matrix and Gnetra showroom dashboard.
