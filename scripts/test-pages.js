#!/usr/bin/env node
/**
 * GitHub Pages deployment verification test — zero dependencies, Node 18+.
 *
 * Verifies:
 *   1. .github/workflows/deploy.yml exists with valid GitHub Pages permissions & actions
 *   2. dist/ contains .nojekyll and every rendered page with no unexpanded directives
 *   3. All internal HTML & CSS links/assets are relative (subpath-safe), exist with exact
 *      case-sensitive filenames (Linux/GitHub Pages parity), and all #anchors exist
 *   4. Live HTTP simulation mounted at /website-graphiti/ serves every page & asset with 200
 */
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const BASE_PATH = '/website-graphiti';

const failures = [];
const check = (ok, msg) => { if (!ok) failures.push(msg); };

function existsCaseSensitive(absPath) {
  const rel = path.relative(DIST, absPath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return false;
  let dir = DIST;
  for (const part of rel.split(path.sep)) {
    if (!fs.existsSync(dir)) return false;
    const entries = fs.readdirSync(dir);
    if (!entries.includes(part)) return false;
    dir = path.join(dir, part);
  }
  return true;
}

// 1. Validate GitHub Actions Pages workflow
const workflowPath = path.join(ROOT, '.github', 'workflows', 'deploy.yml');
const workflow = fs.existsSync(workflowPath) ? fs.readFileSync(workflowPath, 'utf8') : '';
check(Boolean(workflow), 'Missing .github/workflows/deploy.yml');
check(workflow.includes('pages: write') && workflow.includes('id-token: write'), 'Workflow missing required GitHub Pages permissions');
check(workflow.includes('actions/configure-pages@'), 'Workflow missing actions/configure-pages');
check(workflow.includes('actions/upload-pages-artifact@') && workflow.includes('path: dist'), 'Workflow missing upload-pages-artifact for dist');
check(workflow.includes('actions/deploy-pages@'), 'Workflow missing actions/deploy-pages');
check(workflow.includes('npm run build'), 'Workflow missing npm run build step');

// 2. Validate dist/ structure and .nojekyll
check(fs.existsSync(DIST), 'dist/ does not exist — run npm run build first');
check(fs.existsSync(path.join(DIST, '.nojekyll')), 'Missing dist/.nojekyll (required to disable Jekyll on GitHub Pages)');

const srcPages = fs.readdirSync(path.join(SRC, 'pages')).filter((f) => f.endsWith('.html'));
const pageIds = new Map();
const urlsToFetch = new Set([`${BASE_PATH}/`]);

for (const page of srcPages) {
  const file = path.join(DIST, page);
  check(existsCaseSensitive(file), `Missing built page: dist/${page}`);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  check(!/<!--\s*@(?:page|include)\b/.test(html), `dist/${page} still contains unexpanded build directive`);
  check(!/\{\{(?:title|description)\}\}/.test(html), `dist/${page} still contains unexpanded template placeholder`);
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  pageIds.set(page, ids);
  urlsToFetch.add(`${BASE_PATH}/${page}`);
}

// 3. Validate every local HTML link/asset & anchor (relative + case-sensitive)
for (const page of srcPages) {
  const file = path.join(DIST, page);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');

  for (const [, attr, rawRef] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(rawRef)) continue;
    check(!rawRef.startsWith('/'), `dist/${page}: root-absolute ${attr}="${rawRef}" breaks GitHub Pages subpath hosting`);

    const [targetPath, hash] = rawRef.split('#');
    const targetPage = targetPath || page;
    if (targetPath) {
      const resolved = path.resolve(DIST, targetPath);
      check(existsCaseSensitive(resolved), `dist/${page}: broken or wrong-case ${attr}="${rawRef}"`);
      urlsToFetch.add(`${BASE_PATH}/${targetPath}`);
    }
    if (hash) {
      const ids = pageIds.get(targetPage);
      check(ids && ids.has(hash), `dist/${page}: broken anchor ${attr}="${rawRef}" (missing id="${hash}" on ${targetPage})`);
    }
  }
}

// 4. Validate CSS @import and url(...) references
const cssDir = path.join(DIST, 'css');
if (fs.existsSync(cssDir)) {
  for (const cssFile of fs.readdirSync(cssDir).filter((f) => f.endsWith('.css'))) {
    const cssPath = path.join(cssDir, cssFile);
    const css = fs.readFileSync(cssPath, 'utf8');
    urlsToFetch.add(`${BASE_PATH}/css/${cssFile}`);
    for (const [, rawUrl] of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      if (/^(https?:|data:)/i.test(rawUrl)) continue;
      check(!rawUrl.startsWith('/'), `dist/css/${cssFile}: root-absolute url("${rawUrl}") breaks subpath hosting`);
      const resolved = path.resolve(cssDir, rawUrl);
      check(existsCaseSensitive(resolved), `dist/css/${cssFile}: broken or wrong-case url("${rawUrl}")`);
      const relFromDist = path.relative(DIST, resolved).split(path.sep).join('/');
      urlsToFetch.add(`${BASE_PATH}/${relFromDist}`);
    }
  }
}

// 5. Simulate GitHub Pages subpath HTTP hosting (/website-graphiti/)
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };

function runSubpathHttpTest() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent(req.url.split('?')[0]);
      if (!reqPath.startsWith(`${BASE_PATH}/`)) { res.writeHead(404); return res.end('Not found'); }
      let rel = reqPath.slice(BASE_PATH.length);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.join(DIST, path.normalize(rel));
      if (!existsCaseSensitive(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });

    server.listen(0, '127.0.0.1', async () => {
      const { port } = server.address();
      const getStatus = (urlPath) => new Promise((done) => {
        http.get({ hostname: '127.0.0.1', port, path: urlPath }, (res) => {
          res.resume();
          done(res.statusCode);
        }).on('error', () => done(0));
      });

      // Verify root outside subpath returns 404 (just like GitHub Pages project sites)
      const rootStatus = await getStatus('/');
      check(rootStatus === 404, `Expected 404 outside ${BASE_PATH}/, got ${rootStatus}`);

      let checkedUrls = 0;
      for (const urlPath of urlsToFetch) {
        const status = await getStatus(urlPath);
        check(status === 200, `HTTP ${status} for ${urlPath}`);
        checkedUrls++;
      }

      server.close(() => resolve(checkedUrls));
    });
  });
}

runSubpathHttpTest().then((checkedUrls) => {
  if (failures.length) {
    console.error(`GitHub Pages verification FAILED (${failures.length}):`);
    for (const f of failures) console.error(` - ${f}`);
    process.exit(1);
  }
  console.log(`GitHub Pages verification PASSED: ${srcPages.length} pages, ${checkedUrls} subpath URLs tested under ${BASE_PATH}/`);
});
