# Graphiti Research Technologies website

A static, dependency-free site: plain HTML, CSS and a little vanilla JavaScript.
Six pages: Home, Qual at scale, MMM, Multimodal research, Footfall tracking, About us.

## Quick start

```bash
node build.mjs          # builds src/ into dist/   (Node 18 or newer, no npm install needed)
npm run serve           # build, then serve dist/ at http://localhost:8080
```

`dist/` is already built, so you can also open `dist/index.html` straight from the zip.
Deploy the contents of `dist/` to any static host.

## Structure

```
src/
  pages/        one file per page: a front-matter block (title, nav) then the page body
  layouts/      base.html, the page shell (head, header, footer, popup, scripts)
  partials/     header, footer, lead-modal, and art/ (the large inline SVG illustrations)
  css/
    tokens.css      colours, fonts, radii. Change the palette here
    base.css        reset, body, focus styles
    components.css  buttons, header, footer, lead popup (hand-written, BEM-style names)
    sections.css    named layout and content classes (card, eyebrow, grid-250, band ...)
    misc.css        one-off styles for single elements, named u-001, u-002 ...
    art.css         colours and animation for the SVG illustrations
  js/
    config.js       Formspree endpoint and fallback email. Edit this, not the script
    lead-modal.js   the three-step lead popup
  assets/img/   logos
build.mjs       the build script (about 70 lines)
dist/           generated output
```

Partials are included with `{{> name}}`, for example `{{> header}}` or `{{> art/qual-illustration-of-a-phone-running-an}}`.
The current page is marked in the nav automatically from the `nav:` value in its front matter.

## Lead capture (Formspree)

1. Create a form at https://formspree.io and copy its endpoint, for example `https://formspree.io/f/abcdwxyz`.
2. Put it in `src/js/config.js` as `formspreeEndpoint`, then run `node build.mjs`.

The popup asks for the product, then email (required) and company (optional), then shows the drafted message with a phone box.
Submit posts JSON to Formspree: `product`, `email`, `company`, `phone`, `message`, `page`, plus `_subject` and a hidden `_gotcha` spam trap.
If the request fails, or the endpoint is still the placeholder, the popup shows `fallbackEmail` and a "Send by email" button. The address does not appear anywhere else on the site.

## Notes for the developer

- The CSS was extracted from the design, so many classes in `sections.css` and `misc.css` are specific to one block. The names in `misc.css` (`u-001`...) are placeholders: rename or merge them as you refactor.
- The inline SVG icons and illustrations still carry some hard-coded colours. The illustration colours live in `art.css`; icon strokes are set in the markup.
- Page copy lives directly in `src/pages/*.html`. Search there to edit text.
- The footfall page is `footfall-tracking.html`. The MMM page is `mmm.html`. The old product names are not used anywhere.
- Illustrations and figures on the site are labelled "Illustrative" or "Sample". Replace them with real data before presenting them as results.
- Fonts (Archivo, Inter) load from Google Fonts. Self-host them if you need to avoid that request.
- `assets/img/graphiti-logo-white.png` is included for dark backgrounds and is not used yet.
