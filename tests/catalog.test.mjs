import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

test("all catalog slugs have tool implementations", () => {
  const catalog = fs.readFileSync(path.join(root, "src/data/catalog.ts"), "utf8");
  const slugs = [...catalog.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(slugs.length >= 60, `Expected >= 60 tools, found ${slugs.length}`);
  assert.equal(slugs.length, new Set(slugs).size, "Duplicate tool slugs found");

  const toolCode = fs
    .readdirSync(path.join(root, "src/components/tools"))
    .map((f) => fs.readFileSync(path.join(root, "src/components/tools", f), "utf8"))
    .join("\n");

  for (const slug of slugs) {
    assert.ok(
      toolCode.includes(`case "${slug}"`) ||
        toolCode.includes(`"${slug}":`) ||
        toolCode.includes(`=== "${slug}"`),
      `Missing renderer case for slug: ${slug}`
    );
  }
});

test("all 12 categories have at least 3 tools", () => {
  const catalog = fs.readFileSync(path.join(root, "src/data/catalog.ts"), "utf8");
  const catIds = [...catalog.matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.equal(catIds.length, 12, "Expected 12 categories");

  for (const id of catIds) {
    const matches = [...catalog.matchAll(new RegExp(`category:\\s*"${id}"`, "g"))];
    assert.ok(matches.length >= 3, `Category ${id} has too few tools (${matches.length})`);
  }
});

test("PWA and SEO public assets exist", () => {
  const required = [
    "public/icon.svg",
    "public/icon-192.png",
    "public/icon-512.png",
    "public/manifest.webmanifest",
    "public/robots.txt",
    "public/sw.js",
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(root, rel)), `Missing ${rel}`);
  }
});
