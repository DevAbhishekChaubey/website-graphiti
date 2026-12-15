#!/usr/bin/env node
/** Path-safe static HTTP server for previewing out/ locally. Run: npm run serve */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_OUT = path.join(ROOT, "out");
const PORT = Number(process.env.PORT) || 8080;

export const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

export function resolveFile(outDir, reqUrl) {
  const rawPath = (reqUrl || "/").split("?")[0];
  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return { status: 400 };
  }

  if (decoded.endsWith("/")) {
    decoded += "index.html";
  }

  const root = path.resolve(outDir);
  const candidate = path.resolve(root, decoded.replace(/^[/\\]+/, ""));
  const rel = path.relative(root, candidate);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    return { status: 404 };
  }

  if (!fs.existsSync(candidate)) {
    return { status: 404 };
  }

  let file = candidate;
  if (fs.statSync(file).isDirectory()) {
    const nested = path.join(file, "index.html");
    if (!fs.existsSync(nested) || fs.statSync(nested).isDirectory()) {
      return { status: 404 };
    }
    file = nested;
  }

  return { status: 200, file };
}

export function createServer(outDir = DEFAULT_OUT) {
  return http.createServer((req, res) => {
    const result = resolveFile(outDir, req.url);
    if (result.status !== 200) {
      res.writeHead(result.status, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(result.status === 400 ? "Bad request" : "Not found");
      return;
    }

    const ext = path.extname(result.file).toLowerCase();
    res.writeHead(200, { "Content-Type": TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(result.file).pipe(res);
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  createServer(DEFAULT_OUT).listen(PORT, () => {
    console.log(`Previewing out/ at http://localhost:${PORT}`);
  });
}
