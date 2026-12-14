#!/usr/bin/env node
/**
 * Site build & GitHub Pages deployment verification — zero dependencies, Node 18+.
 *
 * Verifies:
 *   1. Fresh build from src/ into dist/ (.nojekyll, all pages, no unexpanded directives)
 *   2. Required .github/workflows/deploy.yml permissions, build, test & deploy steps
 *   3. HTML accessibility/consistency (unique IDs, img alt, rel=noopener, aria-current)
 *   4. All internal HTML & CSS links/assets/@imports are relative, case-sensitive, and valid
 *   5. Live HTTP simulation mounted at /website-graphiti/ serves every page & asset (200 + MIME)
 */
'use strict';
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const { build, parseSettings } = require('./build');
const { TYPES } = require('./serve');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const BASE_PATH = '/website-graphiti';

function existsCaseSensitive(absPath) {
  const rel = path.relative(DIST, absPath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
  let dir = DIST;
  for (const part of rel.split(path.sep)) {
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return false;
    if (!fs.readdirSync(dir).includes(part)) return false;
    dir = path.join(dir, part);
  }
  return true;
}

function listFilesRecursive(dir, ext) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...listFilesRecursive(full, ext));
    else if (!ext || entry.name.endsWith(ext)) results.push(full);
  }
  return results;
}

function collectCssRefs(css) {
  const refs = [];
  for (const [, rawUrl] of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
    refs.push(rawUrl);
  }
  for (const [, rawImport] of css.matchAll(/@import\s+["']([^"']+)["']/g)) {
    refs.push(rawImport);
  }
  return refs;
}

describe('site build & GitHub Pages verification', () => {
  let srcPages = [];
  const pageHtml = new Map();
  const pageIds = new Map();
  const urlsToFetch = new Set([`${BASE_PATH}/`]);

  before(() => {
    srcPages = build();
    for (const page of srcPages) {
      const file = path.join(DIST, page);
      const html = fs.readFileSync(file, 'utf8');
      pageHtml.set(page, html);
      pageIds.set(page, new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])));
      urlsToFetch.add(`${BASE_PATH}/${page}`);
    }
  });

  it('validates required GitHub Actions deploy workflow', () => {
    const workflowPath = path.join(ROOT, '.github', 'workflows', 'deploy.yml');
    assert.ok(fs.existsSync(workflowPath), 'Missing .github/workflows/deploy.yml');
    const workflow = fs.readFileSync(workflowPath, 'utf8');
    assert.ok(
      workflow.includes('pages: write') && workflow.includes('id-token: write'),
      'Workflow missing required GitHub Pages permissions'
    );
    assert.ok(workflow.includes('actions/configure-pages@'), 'Workflow missing actions/configure-pages');
    assert.ok(
      workflow.includes('actions/upload-pages-artifact@') && workflow.includes('path: dist'),
      'Workflow missing upload-pages-artifact for dist'
    );
    assert.ok(workflow.includes('actions/deploy-pages@'), 'Workflow missing actions/deploy-pages');
    assert.ok(workflow.includes('npm run build'), 'Workflow missing npm run build step');
    assert.ok(workflow.includes('npm test'), 'Workflow missing npm test step');
    assert.equal(
      fs.existsSync(path.join(ROOT, '.github', 'workflows-tag')),
      false,
      'Remove stale duplicate .github/workflows-tag directory'
    );
  });

  it('generates dist/.nojekyll and expands all directives and metadata', () => {
    assert.ok(fs.existsSync(DIST), 'dist/ must exist');
    assert.ok(fs.existsSync(path.join(DIST, '.nojekyll')), 'Missing dist/.nojekyll');
    if (fs.existsSync(path.join(ROOT, 'CNAME'))) {
      assert.ok(fs.existsSync(path.join(DIST, 'CNAME')), 'Missing dist/CNAME');
    }
    assert.ok(srcPages.length > 0, 'Expected at least one page in src/pages/');

    for (const page of srcPages) {
      const file = path.join(DIST, page);
      assert.ok(existsCaseSensitive(file), `Missing built page: dist/${page}`);
      const html = pageHtml.get(page);
      assert.doesNotMatch(html, /<!--\s*@(?:page|include)\b/, `dist/${page} has unexpanded build directive`);
      assert.doesNotMatch(html, /\{\{(?:title|description)\}\}/, `dist/${page} has unexpanded template placeholder`);
      assert.match(html, /<title>[^<]+<\/title>/, `dist/${page} missing non-empty <title>`);
      assert.match(html, /<meta\s+name="description"\s+content="[^"]+"/, `dist/${page} missing meta description`);
    }
  });

  it('maintains valid IDs, image alt attributes, external link rel, and active nav state', () => {
    const headerHtml = fs.readFileSync(path.join(SRC, 'partials', 'header.html'), 'utf8');
    const headerNavKeys = new Set([...headerHtml.matchAll(/data-nav="([^"]+)"/g)].map((m) => m[1]));

    for (const page of srcPages) {
      const html = pageHtml.get(page);
      const allIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      const duplicates = allIds.filter((id, i) => allIds.indexOf(id) !== i);
      assert.deepEqual(duplicates, [], `dist/${page} has duplicate id attributes: ${duplicates.join(', ')}`);

      const imgsWithoutAlt = [...html.matchAll(/<img\b[^>]*>/g)].filter((m) => !/\balt=/.test(m[0]));
      assert.equal(imgsWithoutAlt.length, 0, `dist/${page} has <img> without alt attribute`);

      const unsafeBlankLinks = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)]
        .filter((m) => !/\brel="[^"]*noopener/.test(m[0]));
      assert.equal(unsafeBlankLinks.length, 0, `dist/${page} has target="_blank" link missing rel="noopener"`);

      const { settings } = parseSettings(fs.readFileSync(path.join(SRC, 'pages', page), 'utf8'), page);
      const expectedActive = settings.nav && headerNavKeys.has(settings.nav) ? 1 : 0;
      const actualActive = (html.match(/aria-current="page"/g) || []).length;
      assert.equal(actualActive, expectedActive, `dist/${page} expected ${expectedActive} aria-current="page", got ${actualActive}`);

      // Valid HTML5 nesting: no block headings or paragraphs inside inline <span> elements
      const blockInSpan = [...html.matchAll(/<span\b[^>]*>[\s\S]*?<\/span>/gi)]
        .filter((m) => /<(h[1-6]|p|div)\b/i.test(m[0]));
      assert.equal(blockInSpan.length, 0, `dist/${page} nests block elements inside <span>`);

      // Public email addresses must be clickable mailto: links
      const emailCount = (html.match(/admin@graphitirt\.com/g) || []).length;
      const mailtoCount = (html.match(/href="mailto:admin@graphitirt\.com"/g) || []).length;
      assert.equal(
        mailtoCount * 2,
        emailCount,
        `dist/${page} has plain-text admin@graphitirt.com not wrapped in a mailto: link`
      );

      // Load Formspree AJAX SDK only on pages that actually render the contact form
      const hasContactForm = html.includes('data-contact-form');
      const hasFormspreeSdk = html.includes('@formspree/ajax');
      assert.equal(
        hasFormspreeSdk,
        hasContactForm,
        `dist/${page} should include @formspree/ajax if and only if it has data-contact-form`
      );

      // Footer brand text must be wrapped in a single element beside the icon so flex gap does not split "©" and year (MOB-03)
      assert.match(
        html,
        /<span class="site-footer__brand">\s*<img\b[^>]*>\s*<span>[^<]*<span data-year>/,
        `dist/${page} .site-footer__brand must wrap copyright copy in a single <span> beside the icon (MOB-03)`
      );
    }

    // CSS hover contrast guardrails (BUG-01 & BUG-02)
    const componentsCss = fs.readFileSync(path.join(DIST, 'css', 'components.css'), 'utf8');
    assert.doesNotMatch(
      componentsCss,
      /\.btn:hover\s*\{[^}]*color:\s*inherit/,
      'components.css: .btn:hover must not use color: inherit (turns white/gold buttons unreadable on dark backgrounds)'
    );
    const baseCss = fs.readFileSync(path.join(DIST, 'css', 'base.css'), 'utf8');
    assert.doesNotMatch(
      baseCss,
      /^a:hover\s*\{/m,
      'base.css: scope global a:hover with :where(a:hover) so it cannot override dark card/link colors'
    );
    const pagesCss = fs.readFileSync(path.join(DIST, 'css', 'pages.css'), 'utf8');
    assert.match(
      pagesCss,
      /\.kiki img\s*\{[^}]*max-width:\s*min\(100%,\s*360px\)/,
      'pages.css: .kiki img must bound max-width to 100% on narrow mobile viewports (MOB-01)'
    );
    assert.match(
      pagesCss,
      /@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*?\.lever\s*\{[^}]*flex-wrap:\s*wrap/,
      'pages.css: .lever must wrap on small phone viewports so descriptions do not overflow (MOB-02)'
    );
  });

  it('resolves all local HTML links, assets, and #anchors with case-sensitive relative paths', () => {
    const errors = [];
    for (const page of srcPages) {
      const html = pageHtml.get(page);
      for (const [, attr, rawRef] of html.matchAll(/\b(href|src)=["']([^"']+)["']/g)) {
        if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(rawRef)) continue;
        if (rawRef.startsWith('/')) {
          errors.push(`dist/${page}: root-absolute ${attr}="${rawRef}" breaks subpath hosting`);
          continue;
        }
        const [pathAndQuery, hash] = rawRef.split('#');
        const targetPath = pathAndQuery.split('?')[0];
        const targetPage = targetPath || page;

        if (targetPath) {
          const resolved = path.resolve(DIST, targetPath);
          if (!existsCaseSensitive(resolved)) {
            errors.push(`dist/${page}: broken or wrong-case ${attr}="${rawRef}"`);
          } else {
            urlsToFetch.add(`${BASE_PATH}/${targetPath}`);
          }
        }
        if (hash) {
          const ids = pageIds.get(targetPage);
          if (!ids || !ids.has(hash)) {
            errors.push(`dist/${page}: broken anchor ${attr}="${rawRef}" (missing id="${hash}" on ${targetPage})`);
          }
        }
      }
    }
    assert.deepEqual(errors, [], errors.join('\n'));
  });

  it('resolves all CSS @import and url() references with case-sensitive relative paths', () => {
    const errors = [];
    const cssFiles = listFilesRecursive(path.join(DIST, 'css'), '.css');
    assert.ok(cssFiles.length > 0, 'Expected CSS files in dist/css/');

    for (const cssPath of cssFiles) {
      const cssDir = path.dirname(cssPath);
      const relCss = path.relative(DIST, cssPath).split(path.sep).join('/');
      urlsToFetch.add(`${BASE_PATH}/${relCss}`);

      const css = fs.readFileSync(cssPath, 'utf8');
      for (const rawRef of collectCssRefs(css)) {
        if (/^(https?:|data:)/i.test(rawRef)) continue;
        if (rawRef.startsWith('/')) {
          errors.push(`dist/${relCss}: root-absolute reference "${rawRef}" breaks subpath hosting`);
          continue;
        }
        const cleanRef = rawRef.split('?')[0].split('#')[0];
        const resolved = path.resolve(cssDir, cleanRef);
        if (!existsCaseSensitive(resolved)) {
          errors.push(`dist/${relCss}: broken or wrong-case reference "${rawRef}"`);
        } else {
          const relFromDist = path.relative(DIST, resolved).split(path.sep).join('/');
          urlsToFetch.add(`${BASE_PATH}/${relFromDist}`);
        }
      }
    }
    assert.deepEqual(errors, [], errors.join('\n'));
  });

  it('serves every page and asset with 200 and expected Content-Type under /website-graphiti/', async () => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent(req.url.split('?')[0]);
      if (!reqPath.startsWith(`${BASE_PATH}/`)) { res.writeHead(404); return res.end('Not found'); }
      let rel = reqPath.slice(BASE_PATH.length);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.resolve(DIST, rel.replace(/^[/\\]+/, ''));
      if (!existsCaseSensitive(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    const get = (urlPath) => new Promise((resolve, reject) => {
      http.get({ hostname: '127.0.0.1', port, path: urlPath }, (res) => {
        let size = 0;
        res.on('data', (chunk) => { size += chunk.length; });
        res.on('end', () => resolve({ status: res.statusCode, contentType: res.headers['content-type'], size }));
      }).on('error', reject);
    });

    try {
      const rootRes = await get('/');
      assert.equal(rootRes.status, 404, `Expected 404 outside ${BASE_PATH}/, got ${rootRes.status}`);

      for (const urlPath of urlsToFetch) {
        const res = await get(urlPath);
        assert.equal(res.status, 200, `Expected HTTP 200 for ${urlPath}, got ${res.status}`);
        assert.ok(res.size > 0, `Expected non-empty response body for ${urlPath}`);
        const ext = urlPath.endsWith('/') ? '.html' : path.extname(urlPath);
        const expectedMime = TYPES[ext] || 'application/octet-stream';
        assert.equal(res.contentType, expectedMime, `Unexpected Content-Type for ${urlPath}`);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
