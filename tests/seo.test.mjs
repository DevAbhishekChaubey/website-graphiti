import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "out");
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://graphitirt.com").replace(/\/+$/, "");

const ROUTES = [
  { path: "/", file: "index.html", expectedTypes: ["Organization", "WebSite", "FAQPage"] },
  { path: "/qual-at-scale/", file: "qual-at-scale/index.html", expectedTypes: ["Organization", "WebSite", "Service", "BreadcrumbList"] },
  { path: "/mmm/", file: "mmm/index.html", expectedTypes: ["Organization", "WebSite", "Service", "BreadcrumbList"] },
  { path: "/multimodal-research/", file: "multimodal-research/index.html", expectedTypes: ["Organization", "WebSite", "Service", "BreadcrumbList"] },
  { path: "/footfall-tracking/", file: "footfall-tracking/index.html", expectedTypes: ["Organization", "WebSite", "Service", "BreadcrumbList"] },
  { path: "/about/", file: "about/index.html", expectedTypes: ["Organization", "WebSite", "AboutPage", "BreadcrumbList"] },
];

function readOut(relPath) {
  const fullPath = path.join(OUT_DIR, relPath);
  assert.ok(fs.existsSync(fullPath), `Expected exported file to exist: out/${relPath}`);
  return fs.readFileSync(fullPath, "utf8");
}

function getHead(html) {
  const match = html.match(/<head>([\s\S]*?)<\/head>/i);
  assert.ok(match, "HTML must contain a <head> section");
  return match[1];
}

function extractMeta(head, attr, value) {
  const regex = new RegExp(`<meta[^>]+${attr}="${value}"[^>]*>`, "i");
  const tag = head.match(regex)?.[0];
  if (!tag) return null;
  const content = tag.match(/content="([^"]*)"/i)?.[1] ?? null;
  return content;
}

function extractJsonLdObjects(html) {
  const scripts = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const nodes = [];
  for (const match of scripts) {
    const parsed = JSON.parse(match[1]);
    if (Array.isArray(parsed)) {
      nodes.push(...parsed);
    } else if (Array.isArray(parsed["@graph"])) {
      nodes.push(...parsed["@graph"]);
    } else {
      nodes.push(parsed);
    }
  }
  return nodes;
}

test("social share image is a sharp 1200x630 PNG whose declared size matches the file", () => {
  const OG_IMAGE_URL = `${SITE_URL}/assets/img/og-image.png`;
  const MAX_BYTES = 300 * 1024; // WhatsApp skips thumbnails larger than ~300 KB
  const imagePath = path.join(OUT_DIR, "assets/img/og-image.png");
  assert.ok(fs.existsSync(imagePath), "out/assets/img/og-image.png must be exported");

  const png = fs.readFileSync(imagePath);
  assert.equal(png.readUInt32BE(16), 1200, "og-image.png width");
  assert.equal(png.readUInt32BE(20), 630, "og-image.png height");
  assert.ok(png.length <= MAX_BYTES, `og-image.png must be <= 300 KB (got ${png.length})`);

  for (const route of ROUTES) {
    const head = getHead(readOut(route.file));
    assert.equal(extractMeta(head, "property", "og:image"), OG_IMAGE_URL, `${route.path} og:image`);
    assert.equal(extractMeta(head, "property", "og:image:width"), "1200", `${route.path} og:image:width`);
    assert.equal(extractMeta(head, "property", "og:image:height"), "630", `${route.path} og:image:height`);
    assert.equal(extractMeta(head, "name", "twitter:image"), OG_IMAGE_URL, `${route.path} twitter:image`);
    assert.equal(extractMeta(head, "name", "twitter:card"), "summary_large_image", `${route.path} twitter:card`);
  }
});

test("robots.txt allows search and AI crawlers and declares sitemap", () => {
  const robots = readOut("robots.txt");
  assert.match(robots, /User-agent:\s*\*/i);
  assert.match(robots, /Allow:\s*\//i);
  assert.doesNotMatch(robots, /Disallow:\s*\/\s*$/im);

  const requiredBots = [
    "Googlebot",
    "Bingbot",
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "PerplexityBot",
    "Google-Extended",
    "Applebot-Extended",
    "CCBot",
  ];
  for (const bot of requiredBots) {
    assert.ok(robots.includes(bot), `robots.txt must explicitly list ${bot}`);
  }

  assert.ok(
    robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`),
    `robots.txt must reference Sitemap: ${SITE_URL}/sitemap.xml`
  );
});

test("sitemap.xml lists all 6 canonical routes cleanly", () => {
  const sitemap = readOut("sitemap.xml");
  assert.match(sitemap, /^<\?xml/i);
  assert.match(sitemap, /<urlset[^>]*>/i);
  assert.match(sitemap, /<\/urlset>/i);

  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((m) => m[1].trim());
  const expectedLocs = ROUTES.map((route) => `${SITE_URL}${route.path}`);

  assert.equal(locs.length, expectedLocs.length, "sitemap.xml should contain exactly the 6 public routes");
  assert.deepEqual([...new Set(locs)].sort(), [...expectedLocs].sort());
  assert.doesNotMatch(sitemap, /\/(mimir|gnetra|qualisense|work|research|thank-you)\b/i);
});

test("llms.txt, llm.txt, and llms-full.txt provide grounded AI discovery content without leaking private email", () => {
  const llms = readOut("llms.txt");
  const llmAlias = readOut("llm.txt");
  const llmsFull = readOut("llms-full.txt");

  assert.equal(llmAlias, llms, "llm.txt alias must stay in sync with llms.txt");
  assert.match(llms, /^# Graphiti Research Technologies/m);
  assert.match(llms, /^> /m, "llms.txt should include a blockquote summary per llmstxt.org");

  for (const route of ROUTES) {
    assert.ok(llms.includes(`${SITE_URL}${route.path}`), `llms.txt must link ${SITE_URL}${route.path}`);
  }
  assert.ok(llms.includes(`${SITE_URL}/llms-full.txt`), "llms.txt must link llms-full.txt");
  assert.ok(llms.includes("https://quali-sense.ai"), "llms.txt must reference Qualisense");
  assert.ok(llms.includes("https://gnetra.com"), "llms.txt must reference gnetra.com");

  for (const fact of [
    "Gurgaon, India",
    "18 cities",
    "119 SKUs",
    "12 quarters",
    "4,000+",
    "200+",
    "No cameras",
    "no facial recognition",
    "no personal identification",
  ]) {
    assert.ok(
      llmsFull.toLowerCase().includes(fact.toLowerCase()),
      `llms-full.txt should include verified fact: ${fact}`
    );
  }

  for (const [name, text] of [["llms.txt", llms], ["llms-full.txt", llmsFull]]) {
    assert.doesNotMatch(text, /admin@graphitirt\.com/i, `${name} must not expose private fallback email`);
    assert.doesNotMatch(text, /YOUR_FORM_ID|TODO|TBD/i, `${name} must not contain placeholders`);
  }
});

test("manifest.webmanifest and favicon.svg are exported and valid", () => {
  const manifestRaw = readOut("manifest.webmanifest");
  const manifest = JSON.parse(manifestRaw);

  assert.equal(manifest.name, "Graphiti Research Technologies");
  assert.equal(manifest.short_name, "Graphiti");
  assert.equal(manifest.start_url, "/");
  assert.ok(manifest.description && manifest.description.length >= 40);
  assert.ok(manifest.theme_color);
  assert.ok(manifest.background_color);
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);

  const favicon = readOut("favicon.svg");
  assert.match(favicon, /<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/i);
});

test("every exported page has unique title, description, canonical, OG/Twitter, icons, and llms alternate link", () => {
  const titles = new Set();
  const descriptions = new Set();

  for (const route of ROUTES) {
    const html = readOut(route.file);
    const head = getHead(html);
    const canonical = `${SITE_URL}${route.path}`;

    const title = head.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
    assert.ok(title && title.length >= 15, `${route.path} needs a descriptive <title>`);
    assert.ok(!titles.has(title), `Duplicate <title> found: ${title}`);
    titles.add(title);

    const description = extractMeta(head, "name", "description");
    assert.ok(
      description && description.length >= 70 && description.length <= 180,
      `${route.path} needs a meta description between 70 and 180 chars (got ${description?.length ?? 0})`
    );
    assert.ok(!descriptions.has(description), `Duplicate meta description found on ${route.path}`);
    descriptions.add(description);

    assert.ok(
      head.includes(`<link rel="canonical" href="${canonical}"`),
      `${route.path} must declare canonical ${canonical}`
    );

    assert.equal(extractMeta(head, "property", "og:url"), canonical);
    assert.ok(extractMeta(head, "property", "og:title"), `${route.path} missing og:title`);
    assert.ok(extractMeta(head, "property", "og:description"), `${route.path} missing og:description`);
    assert.equal(extractMeta(head, "property", "og:site_name"), "Graphiti Research Technologies");
    assert.ok(extractMeta(head, "property", "og:image")?.startsWith(SITE_URL), `${route.path} og:image must use canonical origin`);

    assert.ok(extractMeta(head, "name", "twitter:card"), `${route.path} missing twitter:card`);
    assert.ok(extractMeta(head, "name", "twitter:title"), `${route.path} missing twitter:title`);
    assert.ok(extractMeta(head, "name", "twitter:description"), `${route.path} missing twitter:description`);
    assert.ok(extractMeta(head, "name", "twitter:image")?.startsWith(SITE_URL), `${route.path} twitter:image must use canonical origin`);

    assert.match(head, /<link[^>]+rel="icon"[^>]+href="\/favicon\.svg"/i, `${route.path} missing favicon link`);
    assert.match(head, /<link[^>]+rel="manifest"[^>]+href="\/manifest\.webmanifest"/i, `${route.path} missing manifest link`);
    assert.ok(
      head.includes(`${SITE_URL}/llms.txt`),
      `${route.path} should include an alternate link to ${SITE_URL}/llms.txt`
    );

    assert.doesNotMatch(head, /admin@graphitirt\.com/i, `${route.path} <head> must not expose private fallback email`);
  }
});

test("every exported page includes valid JSON-LD structured data matching page type", () => {
  for (const route of ROUTES) {
    const html = readOut(route.file);
    const objects = extractJsonLdObjects(html);
    assert.ok(objects.length > 0, `${route.path} must include JSON-LD structured data`);

    const types = new Set(objects.map((item) => item["@type"]));
    for (const expectedType of route.expectedTypes) {
      assert.ok(types.has(expectedType), `${route.path} JSON-LD missing @type "${expectedType}"`);
    }

    const serialized = JSON.stringify(objects);
    assert.doesNotMatch(serialized, /admin@graphitirt\.com/i, `${route.path} JSON-LD must not expose private email`);
    assert.ok(serialized.includes(SITE_URL), `${route.path} JSON-LD must reference ${SITE_URL}`);

    if (route.path === "/") {
      const faq = objects.find((item) => item["@type"] === "FAQPage");
      assert.ok(Array.isArray(faq.mainEntity) && faq.mainEntity.length === 5, "Home FAQPage must contain all 5 Q&As");
    }
  }
});
