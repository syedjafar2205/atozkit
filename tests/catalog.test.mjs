import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { TOOLS, CATEGORIES } from "../src/data/catalog.ts";

const root = path.resolve(import.meta.dirname, "..");

test("all catalog slugs have tool implementations", () => {
  const slugs = TOOLS.map((t) => t.slug);
  assert.ok(slugs.length >= 500, `Expected >= 500 tools, found ${slugs.length}`);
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
  assert.equal(CATEGORIES.length, 12, "Expected 12 categories");

  for (const cat of CATEGORIES) {
    const count = TOOLS.filter(
      (t) => t.category === cat.id || t.secondaryCategories?.includes(cat.id)
    ).length;
    assert.ok(count >= 3, `Category ${cat.id} has too few tools (${count})`);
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
