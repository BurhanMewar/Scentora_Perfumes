#!/usr/bin/env node
/**
 * Verifies the storefront key catalogue (i18n/catalog/storefront.json) against the code:
 *  - every literal key used as t("area.key", "English") / ts("area.key", …) in the storefront code exists
 *    in the catalogue with a non-empty `en` and `ar`;
 *  - the English fallback written in code equals the catalogue's `en` (so the two never drift);
 *  - `{placeholders}` match between the code fallback, `en` and `ar`;
 *  - keys match ^[a-z0-9_]+(\.[a-z0-9_]+)+$ and the catalogue is sorted.
 * Page Builder label lookups (usePageTexts: keys without a dot) are not storefront keys and are ignored.
 * Catalogue keys not found literally in code are listed as a warning (they may be used dynamically).
 *
 *   node scripts/check-i18n-catalog.mjs [--catalog path] [--files a.tsx b.tsx …] [--quiet]
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const catalogPath = resolve(root, option("--catalog") ?? "i18n/catalog/storefront.json");
const filesIndex = args.indexOf("--files");
const quiet = args.includes("--quiet");

/** Storefront code: everything except the admin panel and the API routes. */
const SCAN_DIRS = ["app", "components", "utils", "constants", "slice"];
const SKIP = [/^app[\\/]admin([\\/]|$)/, /^app[\\/]api([\\/]|$)/, /^components[\\/]admin([\\/]|$)/];
const KEY = /^[a-z0-9_]+(\.[a-z0-9_]+)+$/;

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(root, full);
    if (SKIP.some((re) => re.test(rel))) continue;
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx?|mjs|js)$/.test(name) && !name.endsWith(".d.ts")) out.push(full);
  }
  return out;
}

const files =
  filesIndex >= 0
    ? args.slice(filesIndex + 1).filter((a) => !a.startsWith("--")).map((f) => resolve(root, f))
    : SCAN_DIRS.flatMap((d) => {
        try {
          return walk(join(root, d), []);
        } catch {
          return [];
        }
      });

// t("key"), t("key", "fallback"), ts('key', `fallback`) — the call name must be exactly t or ts.
const CALL = /(?<![\w$.])(?:t|ts)\(\s*(["'`])([a-z0-9_]+(?:\.[a-z0-9_]+)+)\1\s*(?:,\s*(["'`])((?:\\.|(?!\3)[^\\])*)\3)?/g;
const unescape = (s) => s.replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");
const placeholders = (s) => [...new Set([...(s ?? "").matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(",");

const used = new Map(); // key -> [{ file, line, fallback }]
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(CALL)) {
    const [, , key, , fallback] = match;
    const line = text.slice(0, match.index).split("\n").length;
    const list = used.get(key) ?? [];
    list.push({ file: relative(root, file), line, fallback: fallback === undefined ? undefined : unescape(fallback) });
    used.set(key, list);
  }
}

let catalog;
try {
  catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
} catch (error) {
  console.error(`✗ Cannot read ${relative(root, catalogPath)}: ${error.message}`);
  process.exit(1);
}

const errors = [];
const where = (u) => `${u.file}:${u.line}`;
const keys = Object.keys(catalog);

for (const key of keys) {
  if (!KEY.test(key)) errors.push(`bad key format in catalogue: ${key}`);
  const entry = catalog[key];
  if (!entry || typeof entry.en !== "string" || !entry.en.trim()) errors.push(`${key}: missing en`);
  if (!entry || typeof entry.ar !== "string" || !entry.ar.trim()) errors.push(`${key}: missing ar`);
  if (entry && placeholders(entry.en) !== placeholders(entry.ar)) errors.push(`${key}: placeholders differ between en {${placeholders(entry.en)}} and ar {${placeholders(entry.ar)}}`);
}
const sorted = [...keys].sort();
if (sorted.join("\n") !== keys.join("\n")) errors.push("catalogue keys are not sorted (run with --fix-order? sort them alphabetically)");

for (const [key, uses] of used) {
  const entry = catalog[key];
  if (!entry) {
    errors.push(`${key}: used at ${uses.map(where).join(", ")} but missing from the catalogue`);
    continue;
  }
  for (const u of uses) {
    if (u.fallback === undefined) continue;
    if (u.fallback !== entry.en) errors.push(`${key}: code fallback at ${where(u)} "${u.fallback}" ≠ catalogue en "${entry.en}"`);
    if (placeholders(u.fallback) !== placeholders(entry.en)) errors.push(`${key}: placeholders in code at ${where(u)} differ from the catalogue`);
  }
}

const unused = filesIndex >= 0 ? [] : keys.filter((k) => !used.has(k));
if (!quiet && unused.length) console.warn(`⚠ ${unused.length} catalogue key(s) not used literally in code (dynamic use?): ${unused.join(", ")}`);

if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}
console.log(`✓ ${used.size} keys used in ${files.length} files; catalogue has ${keys.length} keys (en + ar).`);
