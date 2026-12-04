'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const serveModule = require('../scripts/serve');

function request(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ hostname: '127.0.0.1', port, path: reqPath }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
  });
}

describe('scripts/serve.js', () => {
  let tmpRoot;
  let distDir;
  let server;
  let port;

  before(async () => {
    assert.equal(typeof serveModule.createServer, 'function', 'serve.js must export createServer(distDir)');

    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'graphiti-serve-'));
    distDir = path.join(tmpRoot, 'dist');
    const siblingSecretDir = path.join(tmpRoot, 'dist-secret');

    fs.mkdirSync(path.join(distDir, 'css'), { recursive: true });
    fs.mkdirSync(path.join(distDir, 'js'), { recursive: true });
    fs.mkdirSync(path.join(distDir, 'assets'), { recursive: true });
    fs.mkdirSync(siblingSecretDir, { recursive: true });

    fs.writeFileSync(path.join(distDir, 'index.html'), '<h1>Home</h1>');
    fs.writeFileSync(path.join(distDir, 'about.html'), '<h1>About</h1>');
    fs.writeFileSync(path.join(distDir, 'css', 'main.css'), 'body { color: #000; }');
    fs.writeFileSync(path.join(distDir, 'js', 'main.js'), 'window.ok = true;');
    fs.writeFileSync(path.join(distDir, 'assets', 'logo.svg'), '<svg></svg>');
    fs.writeFileSync(path.join(distDir, 'data.bin'), 'binary');
    fs.writeFileSync(path.join(siblingSecretDir, 'secret.txt'), 'TOP_SECRET');

    server = serveModule.createServer(distDir);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    port = server.address().port;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (tmpRoot) fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('serves index.html for / with text/html content type', async () => {
    const res = await request(port, '/');
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'text/html');
    assert.equal(res.body, '<h1>Home</h1>');
  });

  it('strips query strings and serves known MIME types', async () => {
    const html = await request(port, '/about.html?utm=test');
    assert.equal(html.status, 200);
    assert.equal(html.body, '<h1>About</h1>');

    const css = await request(port, '/css/main.css');
    assert.equal(css.status, 200);
    assert.equal(css.headers['content-type'], 'text/css');

    const js = await request(port, '/js/main.js');
    assert.equal(js.status, 200);
    assert.equal(js.headers['content-type'], 'text/javascript');

    const svg = await request(port, '/assets/logo.svg');
    assert.equal(svg.status, 200);
    assert.equal(svg.headers['content-type'], 'image/svg+xml');

    const bin = await request(port, '/data.bin');
    assert.equal(bin.status, 200);
    assert.equal(bin.headers['content-type'], 'application/octet-stream');
  });

  it('returns 404 for nonexistent files', async () => {
    const res = await request(port, '/does-not-exist.html');
    assert.equal(res.status, 404);
  });

  it('returns 404 for a directory without trailing slash instead of crashing with EISDIR', async () => {
    const dirRes = await request(port, '/css');
    assert.equal(dirRes.status, 404);

    const healthy = await request(port, '/');
    assert.equal(healthy.status, 200);
  });

  it('returns 400 for malformed percent-encoded URLs instead of throwing URIError', async () => {
    const badRes = await request(port, '/%E0%A4%A');
    assert.equal(badRes.status, 400);

    const healthy = await request(port, '/');
    assert.equal(healthy.status, 200);
  });

  it('blocks path traversal including sibling-prefix directories (../dist-secret)', async () => {
    const rawTraversal = await request(port, '/../dist-secret/secret.txt');
    assert.equal(rawTraversal.status, 404);
    assert.doesNotMatch(rawTraversal.body, /TOP_SECRET/);

    const encodedTraversal = await request(port, '/%2e%2e/dist-secret/secret.txt');
    assert.equal(encodedTraversal.status, 404);
    assert.doesNotMatch(encodedTraversal.body, /TOP_SECRET/);
  });
});
