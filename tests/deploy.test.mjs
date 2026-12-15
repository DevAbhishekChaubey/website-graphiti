import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "out");

const HTML_PAGES = [
  "index.html",
  "qual-at-scale/index.html",
  "mmm/index.html",
  "multimodal-research/index.html",
  "footfall-tracking/index.html",
  "about/index.html",
  "thank-you/index.html",
];

function readRoot(relPath) {
  const fullPath = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(fullPath), `Expected repo file to exist: ${relPath}`);
  return fs.readFileSync(fullPath, "utf8");
}

function readOut(relPath) {
  const fullPath = path.join(OUT_DIR, relPath);
  assert.ok(fs.existsSync(fullPath), `Expected exported file to exist: out/${relPath}`);
  return fs.readFileSync(fullPath, "utf8");
}

function resolveOutAsset(urlPath) {
  const clean = urlPath.split("#")[0].split("?")[0];
  if (!clean || clean === "/") {
    return path.join(OUT_DIR, "index.html");
  }
  const trimmed = clean.replace(/^\/+/, "");
  const direct = path.join(OUT_DIR, trimmed);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
    return direct;
  }
  const nestedIndex = path.join(OUT_DIR, trimmed, "index.html");
  if (fs.existsSync(nestedIndex) && fs.statSync(nestedIndex).isFile()) {
    return nestedIndex;
  }
  return null;
}

function httpGet(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: reqPath, method: "GET" }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString("utf8"),
        });
      });
    });
    req.on("error", reject);
    req.end();
  });
}

test("GitHub Pages workflow is active at .github/workflows/deploy.yml and runs build, typecheck, and tests", () => {
  assert.equal(
    fs.existsSync(path.join(ROOT, "workflows")),
    false,
    "Stray root workflows/ directory should not exist; keep workflows under .github/"
  );

  const workflow = readRoot(".github/workflows/deploy.yml");
  assert.match(workflow, /branches:\s*\[main\]/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /run:\s*npm ci/);
  assert.match(workflow, /run:\s*npm run build/);
  assert.match(workflow, /run:\s*npx tsc --noEmit/);
  assert.match(workflow, /run:\s*npm test/);
  assert.match(workflow, /path:\s*out\b/);

  const mirrorPath = path.join(ROOT, ".github", "workflows-mg", "deploy.yml");
  if (fs.existsSync(mirrorPath)) {
    const mirror = fs.readFileSync(mirrorPath, "utf8").replace(/\r\n/g, "\n");
    assert.equal(
      mirror,
      workflow.replace(/\r\n/g, "\n"),
      ".github/workflows-mg/deploy.yml must stay in sync with .github/workflows/deploy.yml"
    );
  }
});

test(".editorconfig and package.json match deployment and cross-platform standards", () => {
  const editorconfig = readRoot(".editorconfig");
  assert.match(editorconfig, /charset\s*=\s*utf-8/i);
  assert.match(editorconfig, /indent_style\s*=\s*space/i);
  assert.match(editorconfig, /indent_size\s*=\s*2/i);
  assert.match(editorconfig, /end_of_line\s*=\s*lf/i);
  assert.match(editorconfig, /insert_final_newline\s*=\s*true/i);

  const pkg = JSON.parse(readRoot("package.json"));
  assert.ok(pkg.scripts.dev, "package.json must define dev script");
  assert.doesNotMatch(pkg.scripts.dev, /NODE_OPTIONS=/, "dev script must be cross-platform (no POSIX inline env)");
  assert.ok(pkg.scripts.serve, "package.json must define static serve script");
  assert.ok(pkg.scripts.typecheck, "package.json must define typecheck script");
  assert.ok(pkg.scripts.test, "package.json must define test script");

  const nextVersion = String(pkg.dependencies?.next || "").replace(/^[^\d]*/, "");
  const [major, minor] = nextVersion.split(".").map(Number);
  assert.ok(
    major > 15 || (major === 15 && minor >= 5),
    `Expected patched Next.js (>= 15.5.x) for CVE-2025-66478, found ${pkg.dependencies?.next}`
  );
});

test("out/ includes CNAME, .nojekyll, and zero broken internal links or local assets", () => {
  const cname = readOut("CNAME").replace(/\r\n/g, "\n");
  assert.equal(cname, "dev.graphitirt.com\n", "out/CNAME must equal dev.graphitirt.com with trailing newline");
  assert.ok(fs.existsSync(path.join(OUT_DIR, ".nojekyll")), "out/.nojekyll must exist for GitHub Pages");

  for (const page of HTML_PAGES) {
    const html = readOut(page);
    const hrefs = [...html.matchAll(/\bhref="(\/[^"]*)"/gi)].map((m) => m[1]);
    const srcs = [...html.matchAll(/\bsrc="(\/[^"]*)"/gi)].map((m) => m[1]);

    for (const target of [...hrefs, ...srcs]) {
      assert.ok(
        resolveOutAsset(target),
        `Broken internal reference "${target}" found in out/${page}`
      );
    }

    const blankLinks = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)].map((m) => m[0]);
    for (const anchor of blankLinks) {
      assert.match(anchor, /\brel="[^"]*noopener/i, `External target="_blank" link must include rel="noopener" in out/${page}`);
    }
  }
});

test("LeadModal wires Formspree AJAX SDK (xqpqrlob) for Formshield delivery with autofill-safe honeypot", () => {
  const source = readRoot("components/LeadModal.tsx");
  assert.ok(source.includes("https://unpkg.com/@formspree/ajax@1"), "LeadModal must load @formspree/ajax@1");
  assert.ok(source.includes("xqpqrlob") && /formId:\s*(?:["']xqpqrlob["']|FORMSPREE_ID)/.test(source), "LeadModal must configure Formspree formId xqpqrlob");
  assert.ok(source.includes("initForm"), "LeadModal must initialize Formspree via initForm");
  assert.ok(source.includes("https://formspree.io/f/"), "LeadModal form action must target Formspree endpoint");
  assert.ok(source.includes("data-fs-field"), "LeadModal inputs must carry data-fs-field");
  assert.ok(source.includes("data-fs-submit-btn"), "LeadModal submit button must carry data-fs-submit-btn");
  assert.match(source, /name="_gotcha"[^>]*hidden/i, "LeadModal must include autofill-safe hidden _gotcha field");
  assert.ok(source.includes("aria-busy"), "LeadModal must manage aria-busy state during submission");
  assert.ok(source.includes('role="alert"'), "LeadModal error box must expose role=alert");
  assert.ok(source.includes("submitBtn.hidden = false"), "LeadModal failure state must keep Submit visible for retry");
  assert.ok(source.includes('"/thank-you/"'), "LeadModal must redirect to /thank-you/ on success");
  assert.doesNotMatch(source, /YOUR_FORM_ID/, "LeadModal must not contain placeholder YOUR_FORM_ID");

  const homeHtml = readOut("index.html");
  assert.ok(homeHtml.includes('action="https://formspree.io/f/xqpqrlob"'), "Exported HTML must include Formspree form action");
  assert.ok(homeHtml.includes('name="_gotcha"'), "Exported HTML must include _gotcha honeypot");

  const thankYouHtml = readOut("thank-you/index.html");
  assert.match(thankYouHtml, /<meta[^>]+name="robots"[^>]+content="noindex,\s*follow"/i, "/thank-you/ must be noindex");
});

test("scripts/serve.mjs serves exported out/ routes, SEO/AI files, 404s, and blocks path traversal", async () => {
  const { createServer } = await import("../scripts/serve.mjs");
  const server = createServer(OUT_DIR);

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  try {
    const checks = [
      ["/", "text/html"],
      ["/qual-at-scale/", "text/html"],
      ["/mmm/", "text/html"],
      ["/multimodal-research/", "text/html"],
      ["/footfall-tracking/", "text/html"],
      ["/about/", "text/html"],
      ["/thank-you/", "text/html"],
      ["/robots.txt", "text/plain"],
      ["/sitemap.xml", "application/xml"],
      ["/llms.txt", "text/plain"],
      ["/llm.txt", "text/plain"],
      ["/llms-full.txt", "text/plain"],
      ["/manifest.webmanifest", "application/manifest+json"],
      ["/favicon.svg", "image/svg+xml"],
      ["/assets/img/graphiti-logo.png", "image/png"],
    ];

    for (const [reqPath, expectedType] of checks) {
      const res = await httpGet(port, reqPath);
      assert.equal(res.status, 200, `Expected 200 for ${reqPath}, got ${res.status}`);
      assert.ok(
        String(res.headers["content-type"] || "").includes(expectedType),
        `Expected content-type ${expectedType} for ${reqPath}, got ${res.headers["content-type"]}`
      );
    }

    const missing = await httpGet(port, "/does-not-exist/");
    assert.equal(missing.status, 404);

    for (const badPath of ["/../package.json", "/%2e%2e/package.json", "/%E0%A4%A"]) {
      const res = await httpGet(port, badPath);
      assert.ok(res.status === 400 || res.status === 403 || res.status === 404, `Blocked traversal for ${badPath}, got ${res.status}`);
      assert.doesNotMatch(res.body, /"dependencies"/, `Must never leak package.json for ${badPath}`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
