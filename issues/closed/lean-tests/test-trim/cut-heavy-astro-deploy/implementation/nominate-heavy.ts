// Nomination for cut-heavy-astro-deploy, brief criterion 1/6.
// Usage: bun nominate-heavy.ts <worktree> [--mode nominate|postcut]
//        bun nominate-heavy.ts --validate <heavy-cases.json> <worktree>
//
// Reads the merge land log named below, parses per-case timings of owned
// test files, scans every owned test file, runner and its transitive
// import/spawn closure for build/boot/browser calls, and writes
// heavy-cases.json (nominate) or heavy-cases-postcut.json (postcut).
// Post-cut output must list no build/boot/browser hit in owned files.

import { execSync } from "node:child_process";
import { readFileSync, existsSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";

const REPO_MAIN = "/home/ivan/Work/infra/tamdoma/framework";
const LAND_LOG = path.join(REPO_MAIN, "issues/open/lean-tests/test-trim/verify-area-lanes/implementation/check-verify-1796593982300-3904682.log");
const LAND_RUN = "fd76d3cc-4900-4114-becb-e047d0fa584f";
const LAND_SHA = "396c2a3b";
const AREAS = [".claude/skills/dev-build-astro/test", ".claude/skills/dev-cf-workers-deploy/test"];

// ---------- log parsing ----------

interface CaseRow {
  file: string;
  title: string;
  ms: number;
  lane: string;
  line: number;
}

function parseLog(logPath: string): { cases: CaseRow[]; doneIn: Record<string, number> } {
  const lines = readFileSync(logPath, "utf8").split("\n");
  const cases: CaseRow[] = [];
  const doneIn: Record<string, number> = {};
  // lane key = the joined lane prefix columns before the script column.
  const currentFile = new Map<string, string>();
  const failureSummaries = new Set<string>();
  lines.forEach((raw, index) => {
    const segs = raw.split("|").map((s) => s.trim());
    if (segs.length < 2) return;
    const content = segs[segs.length - 1] ?? "";
    const laneKey = segs.slice(0, -1).join("|");
    const header = /^(\.claude\/skills\/dev-(?:build-astro|cf-workers-deploy)\/test\/\S+\.(?:test\.(?:ts|js|mjs)|spec\.ts)):$/.exec(content);
    if (header !== null) {
      currentFile.set(laneKey, header[1] as string);
      failureSummaries.delete(laneKey);
      return;
    }
    if (/^\d+ tests? failed:$/.test(content)) failureSummaries.add(laneKey);
    const row = /^\((pass|fail)\) (.+?)(?: \[(\d+(?:\.\d+)?)ms\])?$/.exec(content);
    if (row !== null && !failureSummaries.has(laneKey)) {
      const file = currentFile.get(laneKey) ?? "(no-file-header)";
      cases.push({ file, title: row[2] as string, ms: Number(row[3] ?? 0), lane: laneKey, line: index + 1 });
      return;
    }
    const done = /^Done in (\d+(?:\.\d+)?)(m?s)$/.exec(content);
    if (done !== null) {
      // the script column is the last lane column that starts with test:
      const scripts = segs.slice(0, -1).filter((s) => s.startsWith("test:") || s === "spine:emdash");
      const script = scripts[scripts.length - 1];
      if (script !== undefined && doneIn[script] === undefined) {
        const unit = done[2];
        doneIn[script] = unit === "ms" ? Number(done[1]) / 1000 : Number(done[1]);
      }
    }
  });
  return { cases, doneIn };
}

// ---------- heavy scan ----------

interface Hit {
  pattern: string;
  line: number;
  text: string;
}

const PRIMITIVES: Array<{ name: string; re: RegExp }> = [
  { name: "startLocalEmDash", re: /\bstartLocalEmDash\s*\(/ },
  { name: "playwright", re: /from ["']@playwright\/test["']|require\(["']playwright["']\)|@playwright\/test|\bchromium\b/ },
  { name: "browser-owner", re: /browser-owner\/index\.mjs|mintBrowserRuntime|launchIsolatedBrowser/ },
  { name: "blepsis", re: /blepsis/ },
  { name: "astro-build", re: /astro[^\n]*\bbuild\b|\bbuild\b[^\n]*astro/ },
  { name: "astro-dev-preview", re: /astro[^\n]*(dev|preview)|["'`](dev|preview)["'`][^\n]*astro/ },
  { name: "wrangler", re: /["'`]wrangler["'`]|wrangler\s+(dev|deploy|pages)|wrangler\.toml|wrangler\.json/ },
  { name: "workerd", re: /["'`]workerd["'`]|\bworkerd\b/ },
  { name: "miniflare", re: /\bMiniflare\b|["'`]miniflare["'`]/ },
  { name: "lighthouse", re: /lighthouse/ },
  { name: "browser-boot", re: /chrome-remote-interface|--remote-debugging|launchChrome|bootBrowser/ },
  { name: "server-boot", re: /Bun\.serve|createServer\(|\.listen\(/ },
  { name: "spawn-heavy-cli", re: /spawnSync?\([^)]*(astro|wrangler|workerd|playwright|lighthouse|node_modules\/\.bin)/ },
];

function scanFileHits(absPath: string): Hit[] {
  if (!existsSync(absPath) || !statSync(absPath).isFile()) return [];
  const text = readFileSync(absPath, "utf8");
  const lines = text.split("\n");
  const hits: Hit[] = [];
  lines.forEach((line, i) => {
    for (const p of PRIMITIVES) {
      if (p.re.test(line)) {
        hits.push({ pattern: p.name, line: i + 1, text: line.trim().slice(0, 160) });
        break;
      }
    }
  });
  return hits;
}

function importSpecifiers(absPath: string, worktree: string): string[] {
  if (!existsSync(absPath) || !statSync(absPath).isFile()) return [];
  const text = readFileSync(absPath, "utf8");
  const out: string[] = [];
  const dir = path.dirname(absPath);
  const re = /(?:import|export)[^\n]*?from\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|require\(\s*["']([^"']+)["']\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const spec = m[1] ?? m[2] ?? m[3];
    if (spec === undefined) continue;
    if (!spec.startsWith(".")) continue;
    const base = path.resolve(dir, spec);
    for (const cand of [base, base + ".ts", base + ".tsx", base + ".mjs", base + ".js", base + ".cjs", path.join(base, "index.ts"), path.join(base, "index.mjs"), path.join(base, "index.js")]) {
      if (existsSync(cand) && statSync(cand).isFile() && cand.startsWith(worktree) && !cand.includes("node_modules")) {
        out.push(cand);
        break;
      }
    }
  }
  return out;
}

function spawnedScripts(absPath: string, worktree: string): string[] {
  if (!existsSync(absPath) || !statSync(absPath).isFile()) return [];
  const text = readFileSync(absPath, "utf8");
  const out: string[] = [];
  const re = /scriptPath\(\s*["']([^"']+\.ts)["']\s*\)|["']((?:\.{1,2}\/|\.claude\/)[^"']*(?:scripts|test)[/\\][\w./-]+\.(?:ts|js|mjs|cjs))["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const spec = m[1] ?? m[2];
    if (spec === undefined) continue;
    const dir = path.dirname(absPath);
    const cands = spec.startsWith(".")
      ? [path.resolve(dir, spec), path.resolve(worktree, spec)]
      : [path.resolve(dir, "..", "scripts", spec), path.resolve(dir, spec), path.resolve(worktree, spec)];
    for (const cand of cands) {
      if (existsSync(cand) && statSync(cand).isFile() && cand.startsWith(worktree) && !cand.includes("node_modules")) {
        out.push(cand);
        break;
      }
    }
  }
  return out;
}

function closureOf(entry: string, worktree: string): Map<string, string> {
  const seen = new Map<string, string>();
  const queue = [entry];
  while (queue.length > 0) {
    const cur = queue.pop() as string;
    if (seen.has(cur)) continue;
    seen.set(cur, path.relative(worktree, cur));
    for (const nxt of [...importSpecifiers(cur, worktree), ...spawnedScripts(cur, worktree)]) {
      if (!seen.has(nxt)) queue.push(nxt);
    }
  }
  return seen;
}

// ---------- reviewed verdicts ----------
// A reads every owned file; one row per file. kind: boot (server/browser
// boot or build pipeline), fast (surviving, no heavy call). Evidence is the
// file:line of the call that does it, direct, through a helper or through a
// spawned script. Filled in after the file audit; rows absent here default
// to "unread" and are reported, never silently fast.
interface Verdict {
  kind: "boot" | "fast" | "mixed";
  evidence: string[];
  note?: string;
}
const VERDICTS: Record<string, Verdict> = {};

function main(): void {
  const args = process.argv.slice(2);
  if (args[0] === "--validate") {
    validate(args[1] as string, args[2] as string);
    return;
  }
  const worktree = path.resolve(args[0] ?? process.cwd());
  const modeIndex = args.indexOf("--mode");
  const mode = modeIndex === -1 ? "nominate" : args[modeIndex + 1];

  const log = parseLog(LAND_LOG);

  const perFileRows = new Map<string, CaseRow[]>();
  for (const row of log.cases) {
    if (!AREAS.some((a) => row.file.startsWith(a))) continue;
    const arr = perFileRows.get(row.file) ?? [];
    arr.push(row);
    perFileRows.set(row.file, arr);
  }

  // owned test files, runners and configs present in the worktree
  const owned: string[] = execSync(`git ls-files '${AREAS[0]}' '${AREAS[1]}'`, { cwd: worktree, encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.(test|spec)\.(ts|js|mjs)$/.test(f) || /\/run\.js$/.test(f) || /run-fixtures\.ts$/.test(f) || /probe-ignore\.js$/.test(f) || /playwright\.config\.ts$/.test(f) || /\/live\/[\w-]+\.ts$/.test(f));

  interface FileReport {
    path: string;
    seconds: number | null;
    lane_seconds_source: string;
    verdict: string;
    heavy: Array<{ evidence: string; kind: string }>;
    case_timings: CaseRow[];
    slow_cases: CaseRow[];
    scan_hits: number;
  }
  const files: FileReport[] = [];
  const uncovered: string[] = [];

  for (const rel of owned) {
    const abs = path.join(worktree, rel);
    const closure = closureOf(abs, worktree);
    const hits: Array<{ evidence: string; kind: string }> = [];
    for (const [closureAbs, closureRel] of closure) {
      for (const hit of scanFileHits(closureAbs)) {
        hits.push({
          evidence: `${closureRel}:${String(hit.line)} (${hit.pattern}: ${hit.text.slice(0, 110)})`,
          kind: hit.pattern,
        });
      }
    }
    const rows = perFileRows.get(rel) ?? [];
    const ms = rows.reduce((sum, r) => sum + r.ms, 0);
    const seconds = rows.length === 0 ? null : ms / 1000;
    if (rows.length === 0) uncovered.push(rel);
    const verdict = VERDICTS[rel];
    files.push({
      path: rel,
      seconds,
      lane_seconds_source:
        rows.length === 0
          ? "uncovered: no case rows in the land log first leg"
          : `${path.relative(REPO_MAIN, LAND_LOG)} lines ${rows.map((r) => r.line).join(",")}`,
      verdict: verdict === undefined ? (mode === "postcut" ? "surviving" : "unread") : verdict.kind,
      heavy: verdict !== undefined && verdict.kind !== "fast"
        ? verdict.evidence.map((e) => ({ evidence: e, kind: verdict.kind }))
        : hits,
      case_timings: rows,
      slow_cases: rows.filter((row) => row.ms >= 5000),
      scan_hits: hits.length,
    });
  }

  // runner line seconds from the land log Done-in lines
  const runnerNames = [
    "test:variant-parity", "test:sb-hero-first-paint", "test:version-migration", "test:lighthouse-floor",
    "test:emdash-kit", "test:e2e:emdash-kit", "test:mpa-navigation", "test:sb-mpa-meta", "test:lead-trigger",
    "test:e2e:action-activation", "test:e2e:hero-small-h1", "test:thin-build", "test:motion-coverage",
    "test:consent-ad-signals", "test:cf-workers-deploy", "test:cf-workers-setup", "test:committed-site-env",
    "test:canonical-data-sources", "test:extract-template-family", "test:sitemap-shape", "test:nav-closure",
    "test:sb-footer-offices", "test:sb-scan-helpers", "test:sb-composition-page-map", "test:sb-arch-layer-imports",
    "test:sb-forms-declaration", "test:sb-offer-forms", "test:sb-offer-privacy", "test:sb-offer-reservation",
    "test:sb-offer-scoping", "test:sb-offer-reporting", "test:section-reader", "test:remote-image",
    "test:e2e:declared-surfaces", "test:e2e:ga4-click-binding", "test:site-url", "test:check-extracted-entries",
    "test:page-map", "test:image-prop-wiring", "test:n1-content-source",
  ];
  const runnerTimes: Record<string, { seconds: number | null; source: string }> = {};
  for (const name of runnerNames) {
    runnerTimes[name] = log.doneIn[name] !== undefined
      ? { seconds: log.doneIn[name] as number, source: `${path.relative(REPO_MAIN, LAND_LOG)} "Done in ${String(log.doneIn[name])}s"` }
      : { seconds: null, source: "no Done in line in the land log" };
  }

  const out = {
    land_log: {
      run: LAND_RUN,
      sha: LAND_SHA,
      log: path.relative(REPO_MAIN, LAND_LOG),
      note: "Latest scope:merge run before the leaf base whose full first-leg log ran the owned heavy files, before heavy-out unwired them (its own land cannot time them)",
    },
    mode,
    runner_times: runnerTimes,
    files: files.sort((a, b) => a.path.localeCompare(b.path)),
    uncovered_for_time: uncovered.sort(),
  };
  const outName = mode === "postcut" ? "heavy-cases-postcut.json" : "heavy-cases.json";
  const outPath = path.join(path.dirname(new URL(import.meta.url).pathname), outName);
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(`wrote ${outPath}: ${String(files.length)} files, ${String(files.filter((f) => f.heavy.length > 0).length)} with heavy hits, ${String(uncovered.length)} uncovered for time, ${String(files.filter((f) => f.verdict === "unread").length)} unread`);
}

function validate(jsonPath: string, worktree: string): void {
  const wt = path.resolve(worktree);
  const doc = JSON.parse(readFileSync(jsonPath, "utf8")) as {
    files: Array<{ path: string; heavy: Array<{ evidence: string; kind?: string }> }>;
  };
  const tracked = new Set(execSync("git ls-files", { cwd: wt, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).split("\n"));
  const problems: string[] = [];
  for (const f of doc.files) {
    if (!tracked.has(f.path)) problems.push(`untracked path listed: ${f.path}`);
    for (const h of f.heavy) {
      const m = /^([^:]+):(\d+)/.exec(h.evidence);
      if (m === null) {
        problems.push(`unparseable evidence in ${f.path}: ${h.evidence.slice(0, 80)}`);
        continue;
      }
      const rel = m[1] as string;
      const line = Number(m[2]);
      if (!tracked.has(rel)) {
        problems.push(`evidence path untracked: ${rel} (from ${f.path})`);
        continue;
      }
      const abs = path.join(wt, rel);
      if (!existsSync(abs)) {
        problems.push(`evidence file absent: ${rel}`);
        continue;
      }
      const count = readFileSync(abs, "utf8").split("\n").length;
      if (line > count) problems.push(`evidence line beyond end: ${rel}:${String(line)} of ${String(count)}`);
    }
  }
  if (problems.length > 0) {
    console.error("VALIDATION FAILED");
    for (const p of problems) console.error("- " + p);
    process.exit(1);
  }
  console.log(`validation ok: ${String(doc.files.length)} files, every evidence line resolves, every path tracked`);
}

main();
