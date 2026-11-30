#!/usr/bin/env node
/**
 * Graphiti website build — no dependencies, Node 18+.
 *
 * What it does
 *   1. Reads every page in src/pages/*.html
 *   2. Reads the page settings from its first line:
 *        <!-- @page title="..." description="..." nav="mimir" -->
 *   3. Replaces <!-- @include name --> with src/partials/name.html
 *   4. Fills {{title}} and {{description}}
 *   5. Marks the current menu item (data-nav="<nav>") with aria-current="page"
 *   6. Writes the result to dist/ and copies css/, js/ and assets/ alongside
 *
 * Run:  npm run build      (or: node scripts/build.js)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

function readPartial(name) {
  const file = path.join(SRC, 'partials', `${name}.html`);
  if (!fs.existsSync(file)) throw new Error(`Missing partial: ${name} (expected ${file})`);
  return fs.readFileSync(file, 'utf8');
}

function parseSettings(html, file) {
  const m = html.match(/<!--\s*@page\s+([\s\S]*?)-->/);
  if (!m) throw new Error(`${file}: first line must be a <!-- @page ... --> comment`);
  const settings = {};
  for (const [, key, value] of m[1].matchAll(/(\w+)="([^"]*)"/g)) settings[key] = value;
  return { settings, body: html.replace(m[0], '') };
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderPage(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const { settings, body } = parseSettings(raw, file);
  let html = body.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, name) => readPartial(name));
  html = html
    .replace(/\{\{title\}\}/g, escapeHtml(settings.title || 'Graphiti Research Technologies'))
    .replace(/\{\{description\}\}/g, escapeHtml(settings.description || ''));
  if (settings.nav) {
    html = html.replace(new RegExp(`data-nav="${settings.nav}"`, 'g'), `data-nav="${settings.nav}" aria-current="page"`);
  }
  return html.trimStart();
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const pagesDir = path.join(SRC, 'pages');
const pages = fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'));
for (const name of pages) {
  fs.writeFileSync(path.join(DIST, name), renderPage(path.join(pagesDir, name)));
}
for (const dir of ['css', 'js', 'assets']) copyDir(path.join(SRC, dir), path.join(DIST, dir));
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

console.log(`Built ${pages.length} pages into dist/: ${pages.join(', ')}`);
