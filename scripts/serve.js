#!/usr/bin/env node
/** Tiny static server for previewing dist/ locally. Run: npm run serve → http://localhost:8080 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const DEFAULT_DIST = path.resolve(__dirname, '..', 'dist');
const PORT = process.env.PORT || 8080;
const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function resolveFile(distDir, reqUrl) {
  const rawPath = (reqUrl || '/').split('?')[0];
  let url;
  try {
    url = decodeURIComponent(rawPath);
  } catch {
    return { status: 400 };
  }
  if (url.endsWith('/')) url += 'index.html';

  const root = path.resolve(distDir);
  const file = path.resolve(root, url.replace(/^[/\\]+/, ''));
  const rel = path.relative(root, file);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return { status: 404 };
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404 };
  return { status: 200, file };
}

function createServer(distDir = DEFAULT_DIST) {
  return http.createServer((req, res) => {
    const result = resolveFile(distDir, req.url);
    if (result.status !== 200) {
      res.writeHead(result.status);
      return res.end(result.status === 400 ? 'Bad request' : 'Not found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(result.file)] || 'application/octet-stream' });
    fs.createReadStream(result.file).pipe(res);
  });
}

if (require.main === module) {
  createServer(DEFAULT_DIST).listen(PORT, () => console.log(`Preview at http://localhost:${PORT}`));
}

module.exports = { TYPES, resolveFile, createServer };
