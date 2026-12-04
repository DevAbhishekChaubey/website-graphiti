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
const DEFAULT_SRC = path.join(ROOT, 'src');
const DEFAULT_DIST = path.join(ROOT, 'dist');

function readPartial(name, srcDir = DEFAULT_SRC) {
  const file = path.join(srcDir, 'partials', `${name}.html`);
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

function renderPage(file, srcDir = DEFAULT_SRC) {
  const raw = fs.readFileSync(file, 'utf8');
  const { settings, body } = parseSettings(raw, file);
  let html = body.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, name) => readPartial(name, srcDir));
  html = html
    .replace(/\{\{title\}\}/g, () => escapeHtml(settings.title || 'Graphiti Research Technologies'))
    .replace(/\{\{description\}\}/g, () => escapeHtml(settings.description || ''));
  if (settings.nav) {
    const marker = `data-nav="${settings.nav}"`;
    html = html.replaceAll(marker, () => `${marker} aria-current="page"`);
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

function build({ srcDir = DEFAULT_SRC, distDir = DEFAULT_DIST } = {}) {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  const pagesDir = path.join(srcDir, 'pages');
  const pages = fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'));
  for (const name of pages) {
    fs.writeFileSync(path.join(distDir, name), renderPage(path.join(pagesDir, name), srcDir));
  }
  for (const dir of ['css', 'js', 'assets']) copyDir(path.join(srcDir, dir), path.join(distDir, dir));
  const cname = path.join(path.dirname(srcDir), 'CNAME');
  if (fs.existsSync(cname)) fs.copyFileSync(cname, path.join(distDir, 'CNAME'));
  fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
  return pages;
}

if (require.main === module) {
  const pages = build();
  console.log(`Built ${pages.length} pages into dist/: ${pages.join(', ')}`);
}

module.exports = { readPartial, parseSettings, escapeHtml, renderPage, copyDir, build };
