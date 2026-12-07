/**
 * caller-table.ts - cut-heavy-astro-deploy door-order step 1 scan.
 *
 * Builds the caller table for every deletion candidate in the owned areas
 * (dev-build-astro/test, dev-cf-workers-deploy/test) plus the three
 * cross-area strip-mode files named by the door order.
 *
 * Candidate sources:
 *  - paths of the owned areas listed in .claude/hooks/tests/verify-on-demand.txt
 *  - heavy-out heavy-list.json `removed` entries inside the owned areas
 *  - files in the owned areas carrying build/boot/browser/wrangler/workerd
 *    primitives (evidence scan, same detector set as nominate-heavy.ts)
 *
 * Exclusions (door addendum + heavy-list kept_wired):
 *  - kept spines/exempt runners still on verify-on-demand.txt
 *    (schema-spine, csp-spine, composition-spine, media-intake-spine)
 *  - every kept_wired entry in heavy-list.json
 *
 * Reader classification, per candidate, over `git grep` hits:
 *  - product:    scripts/, kit/, workflow/, hooks/scripts, integrations/ -
 *    a product caller forces strip-mode instead of delete
 *  - pkgjson:    package.json script lines (fixed to true / trimmed)
 *  - ondemand:   verify-on-demand.txt line (removed with the file)
 *  - hooktest:   .claude/hooks/tests readers (fixed or reduced)
 *  - areatest:   other test files inside the two owned areas
 *  - othertest:  test files elsewhere in the repo
 *  - docs:       SKILL.md / *.md / learnings / issues references
 *
 * Usage: bun caller-table.ts <worktree> > caller-table.json
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const AREAS = [
  ".claude/skills/dev-build-astro/test/",
  ".claude/skills/dev-cf-workers-deploy/test/",
];

const STRIP_MODE_FILES = [
  ".claude/skills/dev-build-astro/scripts/verify-variant-parity.ts",
  ".claude/skills/dev-render-satellite/test/record-expectations.ts",
  ".claude/workspaces/seo/satellite-network/test/run-fixture-network.ts",
];

const SPINE_KEEPS = new Set([
  ".claude/hooks/tests/schema-spine.test.ts",
  ".claude/hooks/tests/csp-spine.test.ts",
  ".claude/hooks/tests/composition-spine.test.ts",
  ".claude/hooks/tests/media-intake-spine.test.ts",
]);

const HEAVY_PATTERNS: Array<[RegExp, string]> = [
  [/startLocalEmDash/, "startLocalEmDash"],
  [/playwright|chromium/i, "playwright/chromium"],
  [/browser-owner|mintBrowserRuntime|launchTestBrowser/, "browser-owner"],
  [/blepsis/i, "blepsis"],
  [/astro\.mjs\s+(build|dev|preview)|\bastro\s+(build|dev|preview)\b/, "astro build/dev/preview"],
  [/createWebServiceTestFixture|serviceFamilyFixture/i, "service-family fixture build"],
  [/\bwrangler\b/, "wrangler"],
  [/workerd|Miniflare/, "workerd/miniflare"],
  [/lighthouse/i, "lighthouse"],
  [/captureSite\b/, "captureSite"],
  [/spawnSync\(["'`][^"'`]*node["'`][^\n]*run\.js/, "spawned test runner"],
  [/--self-test/, "self-test mode"],
];

function git(root: string, args: string[]): string {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    const e = error as { stdout?: string; status?: number };
    if (e.status === 1) return e.stdout ?? "";
    throw error;
  }
}

function grepFiles(root: string, pattern: string): string[] {
  const out = git(root, ["grep", "-l", "-F", pattern, "--", ".claude", "package.json", "bunfig.toml", "learnings"]);
  return out.split("\n").map((l) => l.trim()).filter((l) => l !== "");
}

function classifyReader(file: string): string {
  if (file === "package.json" || file === "bunfig.toml") return "pkgjson";
  if (file === ".claude/hooks/tests/verify-on-demand.txt") return "ondemand";
  if (file.startsWith(".claude/hooks/tests/")) return "hooktest";
  if (AREAS.some((a) => file.startsWith(a))) return "areatest";
  if (/\.(test|spec)\.(ts|mjs|js)$/.test(file) || /\/test\//.test(file) || /\/tests\//.test(file)) return "othertest";
  if (/\.md$/.test(file) || file.startsWith("learnings/") || file.startsWith("issues/")) return "docs";
  if (/^\.claude\/(skills|workspaces|workflow|hooks)\//.test(file)) return "product";
  return "other";
}

function main(): void {
  const root = process.argv[2];
  if (!root) throw new Error("usage: bun caller-table.ts <worktree>");
  const heavyList = JSON.parse(fs.readFileSync(
    "/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/heavy-list.json",
    "utf8",
  )) as { removed: Array<{ path: string }>; kept_wired: Array<{ path: string }> };
  const keptWired = new Set(heavyList.kept_wired.map((e) => e.path));

  const onDemand = fs.readFileSync(path.join(root, ".claude/hooks/tests/verify-on-demand.txt"), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"));

  const candidates = new Map<string, { sources: Set<string> }>();
  const add = (p: string, source: string): void => {
    if (!candidates.has(p)) candidates.set(p, { sources: new Set() });
    candidates.get(p)!.sources.add(source);
  };

  for (const line of onDemand) {
    if (AREAS.some((a) => line.startsWith(a)) || STRIP_MODE_FILES.includes(line)) add(line, "on-demand");
  }
  for (const e of heavyList.removed) {
    if (AREAS.some((a) => e.path.startsWith(a)) || STRIP_MODE_FILES.includes(e.path)) add(e.path, "heavy-list-removed");
  }

  // Primitive scan over every file in the owned areas (test/spec/runner/config
  // and helpers): any heavy primitive makes the file a candidate.
  const areaFiles = git(root, ["ls-files", ...AREAS]).split("\n").filter((l) => l !== "");
  const primitiveHits: Record<string, string[]> = {};
  for (const rel of areaFiles) {
    const abs = path.join(root, rel);
    let text: string;
    try {
      text = fs.readFileSync(abs, "utf8");
    } catch {
      continue;
    }
    if (text.length > 2_000_000) continue;
    const hits: string[] = [];
    for (const [re, name] of HEAVY_PATTERNS) {
      if (re.test(text)) hits.push(name);
    }
    if (hits.length > 0) {
      primitiveHits[rel] = hits;
      if (/\.(test|spec)\.(ts|mjs|js)$/.test(rel) || /(^|\/)run[-.]?(meta)?\.(js|mjs|ts)$/.test(rel) || /playwright\.config/.test(rel)) {
        add(rel, "primitive-scan");
      }
    }
  }

  const table: Record<string, unknown> = {};
  const rows: unknown[] = [];
  for (const [candidate, info] of [...candidates.entries()].sort()) {
    if (SPINE_KEEPS.has(candidate)) continue;
    const exists = fs.existsSync(path.join(root, candidate));
    // Reference forms: full repo-relative path, path without leading .claude/,
    // and the suffix starting at test/ or scripts/.
    const forms = new Set<string>([candidate]);
    forms.add(candidate.replace(/^\.claude\//, ""));
    const suffix = candidate.replace(/^\.claude\/(skills|workspaces)\/[^/]+\/[^/]+\//, "");
    if (suffix !== candidate && suffix.length > 12) forms.add(suffix);
    const readers: Record<string, string[]> = {};
    for (const form of forms) {
      for (const hit of grepFiles(root, form)) {
        if (hit === candidate) continue;
        const cls = classifyReader(hit);
        if (!readers[cls]) readers[cls] = [];
        if (!readers[cls].includes(hit)) readers[cls].push(hit);
      }
    }
    const inKeptWired = keptWired.has(candidate);
    const stripListed = STRIP_MODE_FILES.includes(candidate);
    const productReaders = readers.product ?? [];
    let verdict: string;
    if (inKeptWired) verdict = "kept-wired-trim";
    else if (stripListed) verdict = "strip-heavy-mode";
    else if (productReaders.length > 0) verdict = "strip-heavy-mode";
    else verdict = "delete";
    rows.push({
      path: candidate,
      exists,
      sources: [...info.sources].sort(),
      verdict,
      product_readers: productReaders.sort(),
      pkgjson: (readers.pkgjson ?? []).sort(),
      ondemand: (readers.ondemand ?? []).length > 0,
      hooktest_readers: (readers.hooktest ?? []).sort(),
      areatest_readers: (readers.areatest ?? []).sort(),
      othertest_readers: (readers.othertest ?? []).sort(),
      doc_readers: (readers.docs ?? []).sort(),
      other_readers: (readers.other ?? []).sort(),
    });
  }
  table.rows = rows;
  table.kept_wired_in_areas = [...keptWired].filter((p) => AREAS.some((a) => p.startsWith(a))).sort();
  table.primitive_hits_noncandidate = Object.fromEntries(
    Object.entries(primitiveHits).filter(([rel]) => !candidates.has(rel)),
  );
  console.log(JSON.stringify(table, null, 1));
}

main();
