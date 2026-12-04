'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const buildModule = require('../scripts/build');

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

describe('scripts/build.js', () => {
  it('exports pure build functions without running side effects on require', () => {
    assert.equal(typeof buildModule.parseSettings, 'function');
    assert.equal(typeof buildModule.escapeHtml, 'function');
    assert.equal(typeof buildModule.renderPage, 'function');
    assert.equal(typeof buildModule.build, 'function');
  });

  it('parseSettings extracts @page attributes and strips the directive', () => {
    const input = '<!-- @page title="Mimir | Graphiti" description="AI modelling" nav="mimir" -->\n<h1>Hello</h1>';
    const { settings, body } = buildModule.parseSettings(input, 'mimir.html');
    assert.deepEqual(settings, {
      title: 'Mimir | Graphiti',
      description: 'AI modelling',
      nav: 'mimir',
    });
    assert.equal(body.trim(), '<h1>Hello</h1>');
  });

  it('parseSettings throws when @page directive is missing', () => {
    assert.throws(
      () => buildModule.parseSettings('<h1>No directive</h1>', 'bad.html'),
      /first line must be a <!-- @page/
    );
  });

  it('escapeHtml escapes &, ", <, and >', () => {
    assert.equal(
      buildModule.escapeHtml('A & B "quoted" <script>'),
      'A &amp; B &quot;quoted&quot; &lt;script&gt;'
    );
  });

  it('renderPage expands partials, escapes metadata, and sets aria-current="page"', () => {
    const tmp = makeTempDir('graphiti-render-');
    try {
      const srcDir = path.join(tmp, 'src');
      fs.mkdirSync(path.join(srcDir, 'partials'), { recursive: true });
      fs.mkdirSync(path.join(srcDir, 'pages'), { recursive: true });

      fs.writeFileSync(
        path.join(srcDir, 'partials', 'head.html'),
        '<title>{{title}}</title><meta name="description" content="{{description}}">'
      );
      fs.writeFileSync(
        path.join(srcDir, 'partials', 'nav.html'),
        '<a data-nav="mimir" href="mimir.html">Mimir</a><a data-nav="about" href="about.html">About</a>'
      );
      const pageFile = path.join(srcDir, 'pages', 'mimir.html');
      fs.writeFileSync(
        pageFile,
        '<!-- @page title="Mimir & Co" description="Fast & <clear>" nav="mimir" -->\n<!-- @include head -->\n<!-- @include nav -->'
      );

      const rendered = buildModule.renderPage(pageFile, srcDir);
      assert.match(rendered, /<title>Mimir &amp; Co<\/title>/);
      assert.match(rendered, /content="Fast &amp; &lt;clear&gt;"/);
      assert.match(rendered, /data-nav="mimir" aria-current="page"/);
      assert.doesNotMatch(rendered, /data-nav="about" aria-current="page"/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('renderPage falls back to default title and empty description when omitted', () => {
    const tmp = makeTempDir('graphiti-defaults-');
    try {
      const srcDir = path.join(tmp, 'src');
      fs.mkdirSync(path.join(srcDir, 'partials'), { recursive: true });
      fs.mkdirSync(path.join(srcDir, 'pages'), { recursive: true });
      fs.writeFileSync(path.join(srcDir, 'partials', 'head.html'), '<title>{{title}}</title><meta content="{{description}}">');

      const pageFile = path.join(srcDir, 'pages', 'bare.html');
      fs.writeFileSync(pageFile, '<!-- @page nav="home" -->\n<!-- @include head -->');

      const rendered = buildModule.renderPage(pageFile, srcDir);
      assert.equal(rendered, '<title>Graphiti Research Technologies</title><meta content="">');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('renderPage throws when an included partial does not exist', () => {
    const tmp = makeTempDir('graphiti-missing-partial-');
    try {
      const srcDir = path.join(tmp, 'src');
      fs.mkdirSync(path.join(srcDir, 'partials'), { recursive: true });
      fs.mkdirSync(path.join(srcDir, 'pages'), { recursive: true });

      const pageFile = path.join(srcDir, 'pages', 'broken.html');
      fs.writeFileSync(pageFile, '<!-- @page title="Broken" -->\n<!-- @include nope -->');

      assert.throws(() => buildModule.renderPage(pageFile, srcDir), /Missing partial: nope/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('build cleans stale output, renders pages, copies static dirs, and writes .nojekyll', () => {
    const tmp = makeTempDir('graphiti-build-');
    try {
      const srcDir = path.join(tmp, 'src');
      const distDir = path.join(tmp, 'dist');
      for (const dir of ['pages', 'partials', 'css', 'js', 'assets/img']) {
        fs.mkdirSync(path.join(srcDir, dir), { recursive: true });
      }
      fs.mkdirSync(distDir, { recursive: true });
      fs.writeFileSync(path.join(distDir, 'stale.html'), 'old');

      fs.writeFileSync(path.join(srcDir, 'partials', 'head.html'), '<title>{{title}}</title>');
      fs.writeFileSync(path.join(srcDir, 'pages', 'index.html'), '<!-- @page title="Home" -->\n<!-- @include head -->');
      fs.writeFileSync(path.join(srcDir, 'css', 'main.css'), 'body{}');
      fs.writeFileSync(path.join(srcDir, 'js', 'main.js'), 'console.log(1);');
      fs.writeFileSync(path.join(srcDir, 'assets', 'img', 'icon.svg'), '<svg/>');
      fs.writeFileSync(path.join(tmp, 'CNAME'), 'dev.graphitirt.com\n');

      const builtPages = buildModule.build({ srcDir, distDir });
      assert.deepEqual(builtPages, ['index.html']);
      assert.equal(fs.existsSync(path.join(distDir, 'stale.html')), false);
      assert.equal(fs.existsSync(path.join(distDir, '.nojekyll')), true);
      assert.equal(fs.readFileSync(path.join(distDir, 'CNAME'), 'utf8'), 'dev.graphitirt.com\n');
      assert.equal(fs.readFileSync(path.join(distDir, 'index.html'), 'utf8'), '<title>Home</title>');
      assert.equal(fs.readFileSync(path.join(distDir, 'css', 'main.css'), 'utf8'), 'body{}');
      assert.equal(fs.readFileSync(path.join(distDir, 'js', 'main.js'), 'utf8'), 'console.log(1);');
      assert.equal(fs.readFileSync(path.join(distDir, 'assets', 'img', 'icon.svg'), 'utf8'), '<svg/>');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
