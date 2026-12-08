# Recovered deterministic build capture procedures

Recovered from A's implementation session 2026-12-07, not a retroactive run-check receipt.
The schema symlink and CSP publication-record copy include A's subsequent corrections.
Replay changes only the checkout-root argument and prints build output; no stage is skipped.
The original builds used input code unchanged between base 7823fe226283014ab4005c83e64c4ffd63bda8f0 and reviewed head 58c03a89e2cc19800298c440ffe8e2767b8693b5.

## schema

Command: bun capture-schema.ts <scratch-checkout-root>

```typescript
// One-time capture of schema-spine's stage-8 build output.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
const ROOT = process.argv[2];
const FIXTURES = path.join(ROOT, ".claude/hooks/tests/fixtures/schema-spine");
const REC = path.join(FIXTURES, "recordings");
const SITE = path.join(FIXTURES, "fixture-site");
const PLAN_MD = path.join(REC, "producer-local", "output", "schema-recommendations.md");
const INJECTOR = path.join(ROOT, ".claude/skills/_shared/scripts/inject-schema-facts.ts");
const scratch = mkdtempSync(path.join(tmpdir(), "schema-capture-"));
const project = path.join(scratch, "site");
cpSync(SITE, project, { recursive: true });
const { symlinkSync } = require('node:fs');
symlinkSync(path.join(ROOT, 'node_modules'), path.join(scratch, 'node_modules'));
const inj = spawnSync("bun", [INJECTOR, PLAN_MD, path.join(FIXTURES, "family", "facts.json")], { cwd: ROOT, encoding: "utf8" });
if (inj.status !== 0) throw new Error("injector failed: " + inj.stderr);
const factsPath = path.join(project, "src/data/shared/schema-facts.json");
mkdirSync(path.dirname(factsPath), { recursive: true });
writeFileSync(factsPath, JSON.stringify(JSON.parse(inj.stdout)) + "\n");
cpSync(path.join(REC, "worker", "output", "site", "src", "pages"), path.join(project, "src", "pages"), { recursive: true });
const build = spawnSync("bunx", ["astro", "build"], { cwd: project, encoding: "utf8", timeout: 300000 });
process.stdout.write(build.stdout); process.stderr.write(build.stderr);
if (build.status !== 0) throw new Error("astro build failed: " + build.stdout + build.stderr);
const out = path.join(ROOT, ".claude/hooks/tests/fixtures/schema-spine/recorded-build");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(path.join(project, "dist"), path.join(out, "dist"), { recursive: true });
cpSync(path.join(project, ".build-published.json"), path.join(out, ".build-published.json"));
cpSync(factsPath, path.join(out, "schema-facts.json"));
console.log("captured to", out);
rmSync(scratch, { recursive: true, force: true });
```

## status404

Command: bun capture-status404.ts <scratch-checkout-root>

```typescript
// One-time capture of schema-spine's status-404 build output (stage 11).
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
const ROOT = process.argv[2];
const FIXTURES = path.join(ROOT, ".claude/hooks/tests/fixtures/schema-spine");
const SITE = path.join(FIXTURES, "fixture-site");
const GENERATOR = path.join(ROOT, ".claude/skills/dev-build-astro/scripts/generate-status-pages.mjs");
const STATUS_PLAN = path.join(FIXTURES, "status-404", "schema-recommendations.md");
const INJECTOR = path.join(ROOT, ".claude/skills/_shared/scripts/inject-schema-facts.ts");
const scratch = mkdtempSync(path.join(tmpdir(), "status404-capture-"));
const { symlinkSync, copyFileSync } = require("node:fs");
symlinkSync(path.join(ROOT, "node_modules"), path.join(scratch, "node_modules"));
const project = path.join(scratch, "site");
cpSync(SITE, project, { recursive: true });
writeFileSync(path.join(project, "src/components/StatusPanel.astro"), "---\nconst { data } = Astro.props;\n---\n<section>{data.hero.title}</section>\n");
const forms = path.join(scratch, "forms.json");
writeFileSync(forms, "[]\n");
const factsOut = spawnSync("bun", [INJECTOR, STATUS_PLAN, path.join(FIXTURES, "status-404", "facts.json")], { cwd: ROOT, encoding: "utf8" });
if (factsOut.status !== 0) throw new Error("injector failed: " + factsOut.stderr);
const factsFile = path.join(scratch, "facts-out.json");
writeFileSync(factsFile, factsOut.stdout);
const gen = spawnSync(process.execPath, [GENERATOR, "--project", project, "--forms", forms, "--schema-facts", factsFile], { cwd: project, encoding: "utf8" });
if (gen.status !== 0) throw new Error("generator failed: " + gen.stderr);
const build = spawnSync("bunx", ["astro", "build"], { cwd: project, encoding: "utf8", timeout: 300000 });
process.stdout.write(build.stdout); process.stderr.write(build.stderr);
if (build.status !== 0) throw new Error("astro build failed: " + build.stdout + build.stderr);
const out = path.join(ROOT, ".claude/hooks/tests/fixtures/schema-spine/recorded-build-404");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(path.join(project, "dist"), path.join(out, "dist"), { recursive: true });
if (require("node:fs").existsSync(path.join(project, ".build-published.json"))) copyFileSync(path.join(project, ".build-published.json"), path.join(out, "build-published.recorded.json"));
copyFileSync(factsFile, path.join(out, "schema-facts.json"));
console.log("captured", out);
rmSync(scratch, { recursive: true, force: true });
```

## csp

Command: bun capture-csp.ts <scratch-checkout-root>

```typescript
// One-time capture of csp-spine stage-4 fixture-site build output.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
const ROOT = process.argv[2];
const SOURCE = path.join(ROOT, ".claude/hooks/tests/fixtures/csp-spine");
const SITE_SRC = path.join(SOURCE, "site");
const INPUTS = path.join(SOURCE, "inputs");
const WRITE_POLICY = path.join(ROOT, ".claude/skills/_shared/libraries/csp/scripts/write-policy.ts");
const scratch = mkdtempSync(path.join(tmpdir(), "csp-capture-"));
const site = path.join(scratch, "site");
cpSync(SITE_SRC, site, { recursive: true });
// writeEmbedNotes
const embedNotes = JSON.parse(readFileSync(path.join(INPUTS, "embeds.json"), "utf8")) as unknown[];
embedNotes.forEach((note, index) => {
  writeFileSync(path.join(site, "csp-embed-" + index + ".json"), JSON.stringify(note) + "\n");
});
copyFileSync(path.join(INPUTS, "font-delivery.json"), path.join(site, "font-delivery.json"));
const run = spawnSync("bun", [WRITE_POLICY, "--project", site, "--analytics", path.join(INPUTS, "analytics-config-on.yaml"), "--forms", path.join(INPUTS, "forms.yaml")], { cwd: ROOT, encoding: "utf8" });
if (run.status !== 0) throw new Error("write-policy failed: " + run.stderr + run.stdout);
rmSync(path.join(site, ".astro"), { recursive: true, force: true });
// fixture has its own bun.lock — install deps like createFixtureRoot does
const install = spawnSync("bun", ["install", "--frozen-lockfile"], { cwd: site, encoding: "utf8" });
console.log("install rc", install.status, (install.stderr ?? "").slice(-200));
const build = spawnSync("bun", ["run", "build"], { cwd: site, env: { ...process.env, SITE: "http://localhost" }, encoding: "utf8", timeout: 300000 });
process.stdout.write(build.stdout); process.stderr.write(build.stderr);
if (build.status !== 0) throw new Error("astro build failed: " + build.stdout + build.stderr);
const out = path.join(SOURCE, "recorded-build");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(path.join(site, "dist"), path.join(out, "dist"), { recursive: true });
copyFileSync(path.join(site, "csp-policy.json"), path.join(out, "csp-policy.json"));
copyFileSync(path.join(site, "public", "_headers"), path.join(out, "public-headers"));
if (existsSync(path.join(site, ".build-published.json"))) copyFileSync(path.join(site, ".build-published.json"), path.join(out, "build-published.recorded.json"));
console.log("captured", out);
rmSync(scratch, { recursive: true, force: true });
```

## composition

Command: bun capture-composition.ts <scratch-checkout-root/.claude>

```typescript
// One-time capture of composition-spine's stage-11 build output.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, renameSync, copyFileSync, symlinkSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
const ROOT = process.argv[2];
const REPO = path.resolve(ROOT, "..");
const FIXTURES = path.join(ROOT, "hooks/tests/fixtures/composition-spine");
const STAGE10 = path.join(FIXTURES, "recordings/stage-10");
const STAGE11_SCAFFOLD = path.join(FIXTURES, "stage11-site");
const PAGE_MAP_WRITER = path.join(ROOT, "skills/dev-build-astro/kit/pattern-page-map-writer.cjs");
const NODE_MODULES = path.join(REPO, "node_modules");
const ASTRO_MJS = path.join(NODE_MODULES, "astro/bin/astro.mjs");
const tmp = mkdtempSync(path.join(tmpdir(), "composition-capture-"));
cpSync(STAGE11_SCAFFOLD, tmp, { recursive: true });
const readerDir = path.join(tmp, "src", "utils");
const reader = path.join(readerDir, "section-content.ts");
const trace = path.join(tmp, "normalized-pages.log");
writeFileSync(trace, "");
renameSync(reader, path.join(readerDir, "section-content-original.ts"));
writeFileSync(reader, `
import { appendFileSync } from 'node:fs';
import { normalizePage as normalize, type Normalized } from './section-content-original';
export * from './section-content-original';
export function normalizePage<T extends object>(page: T): Normalized<T> {
  const normalized: Normalized<T> = normalize(page);
  appendFileSync(${JSON.stringify(trace)}, (page as T & { slug: string }).slug + '\\n');
  return normalized;
}
`);
mkdirSync(path.join(tmp, "src", "data", "services"), { recursive: true });
for (const slug of ["plumbing", "drain-cleaning"]) {
  copyFileSync(path.join(STAGE10, "inputs", "page-data", "services", slug + ".json"), path.join(tmp, "src", "data", "services", slug + ".json"));
}
mkdirSync(path.dirname(path.join(tmp, "src", "pages", "[...service].astro")), { recursive: true });
copyFileSync(path.join(STAGE10, "output", "site", "src", "pages", "[...service].astro"), path.join(tmp, "src", "pages", "[...service].astro"));
symlinkSync(NODE_MODULES, path.join(tmp, "node_modules"));
const writer = spawnSync(process.execPath, [PAGE_MAP_WRITER, tmp], { encoding: "utf8" });
if (writer.status !== 0) throw new Error("page-map-writer failed: " + writer.stderr);
const build = spawnSync("bun", [ASTRO_MJS, "build", "--root", tmp], { cwd: tmp, encoding: "utf8", timeout: 300000 });
process.stdout.write(build.stdout); process.stderr.write(build.stderr);
if (build.status !== 0) throw new Error("astro build failed: " + build.stderr + build.stdout);
const mapsDir = path.join(tmp, "composition-maps", "templates");
mkdirSync(mapsDir, { recursive: true });
copyFileSync(path.join(STAGE10, "inputs", "composition.json"), path.join(mapsDir, "service.json"));
const buildRecord = {
  site: "https://example.com", base: "/", format: "file", trailing_slash: "never",
  built_root: "dist", build_id: "composition-spine-stage-11", built_at: new Date().toISOString(),
  routes: ["/services/plumbing/", "/services/drain-cleaning/"],
};
writeFileSync(path.join(tmp, ".build-published.json"), JSON.stringify(buildRecord, null, 2) + "\n");
writeFileSync(path.join(tmp, "dist", ".build-origin.json"), JSON.stringify(buildRecord, null, 2) + "\n");
const out = path.join(FIXTURES, "recorded-build");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
// copy everything except the node_modules symlink and .astro cache
const skip = new Set(["node_modules", ".astro"]);
for (const entry of require("node:fs").readdirSync(tmp, { withFileTypes: true })) {
  if (skip.has(entry.name)) continue;
  cpSync(path.join(tmp, entry.name), path.join(out, entry.name), { recursive: true, verbatimSymlinks: false });
}
console.log("captured", out);
rmSync(tmp, { recursive: true, force: true });
```

