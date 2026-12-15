import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("LeadModal prevents Step 2 Enter premature submit, checks live SDK readiness, removes global window leak, and traps focus", () => {
  const src = readFile("components/LeadModal.tsx");

  assert.doesNotMatch(src, /window\.GRAPHITI\s*=/, "LeadModal must not leak config/email onto global window.GRAPHITI");
  assert.doesNotMatch(src, /admin@graphitirt\.com/, "LeadModal should not embed literal admin@graphitirt.com string in bundle");
  assert.match(src, /activeStep\s*===\s*["']2["']|data-step/, "LeadModal must check active step before allowing form submission");
  assert.match(src, /!window\.formspree\.q|window\.formspree\?\.q/, "LeadModal must check live Formspree queue state in addition to onLoad ref");
  assert.match(src, /usePathname/, "LeadModal must close and unlock scroll on route pathname changes");
  assert.match(src, /e\.key\s*===\s*["']Tab["']/, "LeadModal must trap keyboard Tab focus while open");
  assert.match(src, /setAttribute\(["']aria-labelledby["']/, "LeadModal must update aria-labelledby for each active step");
});

test("SmoothScroll removes global window.__lenis leak, cancels rAF, cleans up listeners on reduced-motion, and syncs route changes", () => {
  const src = readFile("components/SmoothScroll.tsx");

  assert.doesNotMatch(src, /window\.__lenis/, "SmoothScroll must not expose global window.__lenis");
  assert.match(src, /cancelAnimationFrame/, "SmoothScroll must cancel pending requestAnimationFrame on cleanup");
  assert.match(src, /usePathname/, "SmoothScroll must reset scroll position / resize on client route navigation");
  assert.match(src, /destroyed|teardown/, "SmoothScroll must tear down stop/start listeners when destroyed on reduced-motion change");
});

test("CardDepthFX clears inline transition on unmount, caches resting shadow once, and respects reduced-motion updates", () => {
  const src = readFile("components/CardDepthFX.tsx");

  assert.match(src, /card\.style\.transition\s*=\s*["']["']/, "CardDepthFX must clear inline transition on cleanup");
  assert.match(src, /reduceMotion\.addEventListener/, "CardDepthFX must react to prefers-reduced-motion runtime changes");
});

test("Header closes mobile navigation on outside tap", () => {
  const src = readFile("components/Header.tsx");

  assert.match(src, /useRef/, "Header should hold a ref to detect outside clicks");
  assert.match(src, /contains\(e\.target/, "Header must close mobile menu when clicking outside header");
});

test("CSS resolves mobile 320px clipping, dead base.css header rule, font variables, and WCAG AA tile contrast", () => {
  const baseCss = readFile("styles/base.css");
  const componentsCss = readFile("styles/components.css");
  const sectionsCss = readFile("styles/sections.css");
  const miscCss = readFile("styles/misc.css");

  assert.doesNotMatch(baseCss, /\.site-header/, "base.css must not contain overridden .site-header mobile rules");
  assert.match(componentsCss, /@media\s*\(max-width:\s*960px\)[\s\S]*\.site-header\s*\{[^}]*top:\s*8px/, "components.css must own the <= 960px .site-header top/margin rule");

  assert.doesNotMatch(miscCss, /minmax\(240px,\s*1fr\)/, ".u-005 must use minmax(min(100%, 240px), 1fr)");
  assert.doesNotMatch(miscCss, /minmax\(290px,\s*1fr\)/, ".u-018 must use minmax(min(100%, 290px), 1fr)");
  assert.doesNotMatch(miscCss, /minmax\(270px,\s*1fr\)/, ".u-020 must use minmax(min(100%, 270px), 1fr)");
  assert.doesNotMatch(miscCss, /minmax\(130px,\s*1fr\)/, ".u-082 must use minmax(min(100%, 130px), 1fr)");
  assert.match(miscCss, /@media\s*\(max-width:\s*480px\)[\s\S]*\.u-018[\s\S]*grid-template-columns:\s*1fr/, "misc.css must enforce 1fr on .u-* grids at <= 480px");

  assert.doesNotMatch(sectionsCss, /font-family:\s*'Archivo'/, "sections.css must use var(--font-head) instead of hardcoded 'Archivo'");
  assert.doesNotMatch(miscCss, /font-family:\s*'Archivo'/, "misc.css must use var(--font-head) instead of hardcoded 'Archivo'");

  assert.match(miscCss, /\.u-083\s*\{[^}]*color:\s*var\(--white\)/, "Darkest footfall tile .u-083 must use white text for WCAG AA contrast");
  assert.match(miscCss, /\.u-084\s*\{[^}]*color:\s*var\(--white\)/, "Dark footfall tile .u-084 must use white text for WCAG AA contrast");
  assert.match(componentsCss, /\.site-footer__links a\s*\{[^}]*min-height:\s*44px|@media[\s\S]*\.site-footer__links a\s*\{[^}]*min-height:\s*44px/, "Mobile footer links must provide >= 44px touch targets");
});
