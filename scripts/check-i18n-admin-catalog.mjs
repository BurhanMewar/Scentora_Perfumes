#!/usr/bin/env node
/**
 * Checks the admin key catalogue (i18n/catalog/admin.json) against the code.
 *
 * Every `t("key", "English")` / `msg("key", "English")` under app/admin and components/admin must have
 * an entry with non-empty `en` and `ar`; the key must be lowercase dotted; `en` must equal the code's
 * English fallback; `{placeholders}` must be the same in en and ar.
 * Dynamic keys (`t(\`status.${x}\`)`, `nav.task.<code>`) can't be found in code; they are listed in the
 * catalogue directly and reported as "not referenced literally" only with --unused.
 *
 *   node scripts/check-i18n-admin-catalog.mjs                       # check (exit 1 on problems)
 *   node scripts/check-i18n-admin-catalog.mjs --missing             # print missing keys as { key: { en } } JSON
 *   node scripts/check-i18n-admin-catalog.mjs --unused              # also list catalogue keys not found in code
 *   --catalog <file>   use this catalogue instead (repeatable: merged in order)
 *   --only <path>      scan only files under this path (repeatable)
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const values = (name) => args.flatMap((a, i) => (a === name && args[i + 1] ? [args[i + 1]] : []));

const catalogFiles = values("--catalog").length ? values("--catalog").map((f) => resolve(f)) : [join(root, "i18n/catalog/admin.json")];
const scanRoots = values("--only").length ? values("--only").map((p) => resolve(p)) : [join(root, "app/admin"), join(root, "components/admin")];

const KEY = /^[a-z0-9_]+(\.[a-z0-9_]+)*$/;
// t("key") | t("key", "fallback") | msg("key", "fallback") — string or template literal without ${}.
const CALL = /\b(?:t|msg)\(\s*(["'`])([^"'`$\n]+?)\1\s*(?:,\s*(?:(["'`])((?:\\.|(?!\3)[^\\])*?)\3)?)?/g;

function walk(path, out) {
  const stat = statSync(path);
  if (stat.isDirectory()) {
    for (const name of readdirSync(path)) if (name !== "node_modules" && !name.startsWith(".")) walk(join(path, name), out);
  } else if (/\.(tsx?|mjs|js)$/.test(path)) out.push(path);
  return out;
}

const unescape = (s) => s.replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");
const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

const catalog = {};
for (const file of catalogFiles) Object.assign(catalog, JSON.parse(readFileSync(file, "utf8")));

const used = new Map(); // key -> { fallback, where }
const problems = [];
for (const dir of scanRoots) {
  for (const file of walk(dir, [])) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(CALL)) {
      const key = m[2];
      if (!key.includes(".") && !KEY.test(key)) continue; // not an i18n call (e.g. some other t("x"))
      const line = text.slice(0, m.index).split("\n").length;
      const where = `${relative(root, file)}:${line}`;
      const fallback = m[4] === undefined ? undefined : unescape(m[4]);
      if (!KEY.test(key)) problems.push(`${where}  bad key "${key}"`);
      const seen = used.get(key);
      if (seen && fallback !== undefined && seen.fallback !== undefined && seen.fallback !== fallback) {
        problems.push(`${where}  "${key}" has a different English fallback than ${seen.where}: "${fallback}" vs "${seen.fallback}"`);
      }
      if (!seen || (seen.fallback === undefined && fallback !== undefined)) used.set(key, { fallback, where });
    }
  }
}

const missing = {};
for (const [key, { fallback, where }] of used) {
  const entry = catalog[key];
  if (!entry) {
    missing[key] = { en: fallback ?? "" };
    problems.push(`${where}  "${key}" is not in the catalogue`);
    continue;
  }
  if (!entry.en?.trim()) problems.push(`${where}  "${key}" has no English`);
  if (!entry.ar?.trim()) problems.push(`${where}  "${key}" has no Arabic`);
  if (fallback !== undefined && entry.en !== fallback) problems.push(`${where}  "${key}" catalogue English differs from code: "${entry.en}" vs "${fallback}"`);
}
for (const [key, entry] of Object.entries(catalog)) {
  if (!KEY.test(key)) problems.push(`catalogue  bad key "${key}"`);
  if (entry.en && entry.ar && placeholders(entry.en) !== placeholders(entry.ar)) problems.push(`catalogue  "${key}" placeholders differ: en {${placeholders(entry.en)}} ar {${placeholders(entry.ar)}}`);
}
const keys = Object.keys(catalog);
const sorted = [...keys].sort();
if (catalogFiles.length === 1 && keys.join("\n") !== sorted.join("\n")) problems.push("catalogue  keys are not sorted");

if (flag("--missing")) {
  process.stdout.write(`${JSON.stringify(missing, null, 2)}\n`);
  process.exit(0);
}
if (flag("--unused")) {
  const unused = keys.filter((k) => !used.has(k));
  console.log(`${unused.length} catalogue keys not referenced literally (dynamic keys such as status.* / nav.task.* are expected here):`);
  for (const k of unused) console.log(`  ${k}`);
}
if (problems.length) {
  console.error(`✗ admin i18n catalogue: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`✓ admin i18n catalogue OK — ${used.size} keys used in code, ${keys.length} in the catalogue`);
