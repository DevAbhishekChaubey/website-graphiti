// Tiny static-site builder. No dependencies. Run: node build.mjs
//
//   src/pages/*.html      page bodies, each starting with a front-matter block (title, nav)
//   src/layouts/base.html the page shell; {{content}} is replaced with the page body
//   src/partials/**       reusable pieces, included with {{> name}} (e.g. {{> art/home-hero}})
//   src/css, src/js, src/assets   copied as they are
//
// Output goes to dist/, which is what you deploy.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

// partials: "header" -> contents, "art/home-hero" -> contents
const partials = {};
for (const file of walk(join(src, 'partials'))) {
  const name = relative(join(src, 'partials'), file).replace(/\\/g, '/').replace(/\.html$/, '');
  partials[name] = readFileSync(file, 'utf8');
}

function include(text, depth = 0) {
  if (depth > 8) throw new Error('Partials nested too deeply');
  return text.replace(/\{\{>\s*([\w\-\/]+)\s*\}\}/g, (_, name) => {
    if (!(name in partials)) throw new Error('Missing partial: ' + name);
    return include(partials[name].trimEnd(), depth + 1);
  });
}

function parsePage(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('Page is missing its front-matter block');
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: m[2] };
}

const layout = readFileSync(join(src, 'layouts', 'base.html'), 'utf8');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const file of readdirSync(join(src, 'pages')).filter((f) => f.endsWith('.html'))) {
  const { meta, body } = parsePage(readFileSync(join(src, 'pages', file), 'utf8'));
  let html = layout.replace('{{content}}', () => body.trim());
  html = include(html).replace(/\{\{title\}\}/g, meta.title || 'Graphiti Research Technologies');
  // mark the current page in the main navigation
  html = html.replace(new RegExp('(<a [^>]*data-nav="' + meta.nav + '")', 'g'), '$1 aria-current="page"');
  writeFileSync(join(dist, file), html);
  console.log('built', file);
}

for (const dir of ['css', 'js', 'assets']) {
  for (const file of walk(join(src, dir))) {
    const out = join(dist, relative(src, file));
    mkdirSync(dirname(out), { recursive: true });
    copyFileSync(file, out);
  }
}
if (!existsSync(join(dist, 'index.html'))) throw new Error('No index.html produced');
console.log('done ->', relative(process.cwd(), dist) || 'dist');
