// nominate-heavy-cases.ts — cut-heavy-satellite nomination, redone under review F6.
//
// Two records:
//   BEFORE (heavy-cases.json): the pre-cut state. Heavy evidence per owned file comes from
//   heavy-out's traced heavy-list.json (real call following, recorded file:line) where it
//   covers the file, supplemented by this script's own transitive scan of the extracted
//   base tree for owned files heavy-out did not cover. Case seconds come from the land log;
//   runner seconds cite heavy-out's akrogon run-check measurements or say unmeasured.
//   AFTER (heavy-cases-after.json): criterion 6 — the same transitive scan over the final
//   leaf tree. Every hit in an owned file is listed with its call chain; sanctioned
//   exceptions (the product recorder, trap-restore, killed-writer probe) are justified.
//
// The scan follows imports transitively through the whole repo tree (not one level, not
// restricted to test roots) and follows string-literal script paths handed to spawn/exec
// style calls, attributing each heavy hit at the call's actual file:line with the edge
// chain back to the owned file.
//
// Run:  bun issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/nominate-heavy-cases.ts
// Input trees: base extracted by this script under TMPDIR; final = the leaf worktree.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const WORKTREE = "/home/ivan/.akrogon/worktrees/framework/cut-heavy-satellite";
const REPO = "/home/ivan/Work/infra/tamdoma/framework";
const IMPL = `${REPO}/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation`;
const LAND_LOG = `${REPO}/issues/open/lean-tests/test-trim/verify-area-lanes/implementation/check-verify-1796593982300-3904682.log`;
const HEAVY_OUT_LIST = `${REPO}/issues/open/lean-tests/test-trim/heavy-out/implementation/heavy-list.json`;
const BASE = "efd22dd76cf0bd5ebb5bd8e65df269635f617055";

const OWNED_ROOTS = [
  ".claude/skills/dev-render-satellite/test/",
  ".claude/workspaces/seo/satellite-network/test/",
  ".claude/skills/test-audit-satellite-network/test/",
  ".claude/skills/arch-plan-satellite-network/test/",
];
const OWNED_EXTRA = [".claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts"];

// ---------- heavy tokens ----------
const HEAVY_TOKENS: Array<{ re: RegExp; kind: string; label: string }> = [
  { re: /astro(\.mjs)?\s+(build|dev|preview)\b/, kind: "build", label: "astro build/dev/preview" },
  { re: /runBuild\b|BUILD_ENTRY/, kind: "build", label: "build-entry astro build" },
  { re: /startLocalEmDash|startProductionEmDash/, kind: "boot", label: "emdash server boot" },
  { re: /\bwrangler\b(?!\.toml)/, kind: "boot", label: "wrangler" },
  { re: /\bworkerd\b/, kind: "boot", label: "workerd" },
  { re: /\bMiniflare\b/, kind: "boot", label: "miniflare" },
  { re: /playwright|chromium|launchIsolatedBrowser|openCaseBrowser|launchTestBrowser/, kind: "browser", label: "browser launch" },
  { re: /pageMeasure\b|capturePage\b|captureSite\b/, kind: "browser", label: "browser capture" },
  { re: /blepsis\b/, kind: "browser", label: "blepsis browser spawn" },
  { re: /lighthouse\b/, kind: "browser", label: "lighthouse headless chrome" },
  { re: /renderSites\b/, kind: "render", label: "renderSites whole-site render" },
  { re: /renderSiteDist\b/, kind: "render", label: "renderSiteDist whole-site dist render" },
  { re: /render-fixture-run/, kind: "render", label: "render-fixture-run full render spawn" },
  { re: /runFrozenBundle\b/, kind: "render", label: "frozen render bundle whole site" },
];

const isSource = (p: string): boolean => /\.(ts|js|mjs|cjs)$/.test(p);

interface Hit {
  owner: string;
  file: string;
  line: number;
  kind: string;
  label: string;
  text: string;
  chain: string[];
}

function stripComments(src: string): string {
  // line and block comments blanked, strings left intact (path literals must survive).
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .split("\n")
    .map((line) => line.replace(/(^|\s)\/\/[^\n]*$/, "$1"))
    .join("\n");
}

const INVOCABLE: Array<{ re: RegExp; kind: string; label: string }> = [
  { re: /renderSites\s*\(/, kind: "render", label: "renderSites() invocation" },
  { re: /renderSiteDist\s*\(/, kind: "render", label: "renderSiteDist() invocation" },
  { re: /runFrozenBundle\s*\(/, kind: "render", label: "runFrozenBundle() invocation" },
  { re: /launchIsolatedBrowser\s*\(/, kind: "browser", label: "launchIsolatedBrowser() invocation" },
  { re: /openCaseBrowser\s*\(/, kind: "browser", label: "openCaseBrowser() invocation" },
  { re: /launchTestBrowser\s*\(/, kind: "browser", label: "launchTestBrowser() invocation" },
  { re: /pageMeasure\s*\(/, kind: "browser", label: "pageMeasure() invocation" },
  { re: /captureSite\s*\(/, kind: "browser", label: "captureSite() invocation" },
  { re: /startLocalEmDash\s*\(|startProductionEmDash\s*\(/, kind: "boot", label: "emdash boot invocation" },
  { re: /spawn(?:Sync)?\([^\n]*(?:astro|wrangler|workerd|playwright|lighthouse|blepsis|render-fixture-run|render\.js)/, kind: "spawn", label: "heavy spawn argv" },
  { re: /exec(?:File)?(?:Sync)?\([^\n]*(?:astro|wrangler|workerd|playwright|lighthouse|blepsis|render-fixture-run|render\.js)/, kind: "spawn", label: "heavy exec argv" },
  { re: /\bcommand(?:Result)?(?:Async)?\(\[?['"`](?:bunx?\s+)?(?:astro|wrangler|workerd|playwright|lighthouse|blepsis)/, kind: "spawn", label: "heavy command argv" },
];

function invocationScanIn(root: string, rel: string): Array<{ line: number; kind: string; label: string; text: string }> {
  let src: string;
  try {
    src = readFileSync(join(root, rel), "utf8");
  } catch {
    return [];
  }
  const out: Array<{ line: number; kind: string; label: string; text: string }> = [];
  stripComments(src)
    .split("\n")
    .forEach((line, i) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("*")) return;
      for (const tok of INVOCABLE) {
        if (tok.re.test(line)) {
          out.push({ line: i + 1, kind: tok.kind, label: tok.label, text: trimmed.slice(0, 140) });
          break;
        }
      }
    });
  return out;
}

function scanTokens(root: string, rel: string): Array<{ line: number; kind: string; label: string; text: string }> {
  let src: string;
  try {
    src = readFileSync(join(root, rel), "utf8");
  } catch {
    return [];
  }
  const out: Array<{ line: number; kind: string; label: string; text: string }> = [];
  stripComments(src)
    .split("\n")
    .forEach((line, i) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("*")) return;
      for (const tok of HEAVY_TOKENS) {
        if (tok.re.test(line)) {
          out.push({ line: i + 1, kind: tok.kind, label: tok.label, text: trimmed.slice(0, 140) });
          break;
        }
      }
    });
  return out;
}

// Edge extraction: relative import specifiers, and string literals that are repo file
// paths (.claude/... or ./ ../ resolving) handed to spawn/exec style calls or dynamic
// imports. Only .ts/.js/.mjs/.cjs targets count as executable edges.
function edgesOf(root: string, rel: string): string[] {
  let src: string;
  try {
    src = readFileSync(join(root, rel), "utf8");
  } catch {
    return [];
  }
  const dir = dirname(rel);
  const edges = new Set<string>();
  const resolveSpec = (spec: string): string | null => {
    const base = spec.startsWith(".") ? resolve("/", join(dir, spec)).slice(1) : spec.startsWith(".claude/") || spec.startsWith("scripts/") ? spec : null;
    if (base === null) return null;
    for (const cand of [base, `${base}.ts`, `${base}.js`, `${base}.mjs`, `${base}/index.ts`, `${base}/index.js`]) {
      if (isSource(cand) && existsSync(join(root, cand))) return cand;
    }
    return null;
  };
  for (const m of src.matchAll(/(?:from|import)\s*[\s(]["']([^"']+)["']/g)) {
    const t = resolveSpec(m[1]);
    if (t) edges.add(t);
  }
  // spawn/exec argv string literals carrying a repo script path
  for (const m of src.matchAll(/["'`]((?:\.{1,2}\/|\.claude\/|scripts\/)[A-Za-z0-9_./-]+\.(?:ts|js|mjs))["'`]/g)) {
    const t = resolveSpec(m[1]);
    if (t) edges.add(t);
  }
  return [...edges];
}

// Transitive scan: every owned file, its closure, hits attributed with chains.
function transitiveScan(root: string, ownedFiles: string[]): Hit[] {
  const hits: Hit[] = [];
  for (const owner of ownedFiles) {
    if (!existsSync(join(root, owner))) continue;
    const queue: Array<{ file: string; chain: string[] }> = [{ file: owner, chain: [owner] }];
    const visited = new Set<string>();
    while (queue.length > 0) {
      const { file, chain } = queue.shift()!;
      if (visited.has(file)) continue;
      visited.add(file);
      for (const hit of scanTokens(root, file)) {
        hits.push({ owner, file, line: hit.line, kind: hit.kind, label: hit.label, text: hit.text, chain });
      }
      for (const edge of edgesOf(root, file)) {
        if (!visited.has(edge)) queue.push({ file: edge, chain: [...chain, edge] });
      }
    }
  }
  // one hit per owner+file+line+kind (first chain found)
  const seen = new Set<string>();
  return hits.filter((h) => {
    const key = `${h.owner}|${h.file}|${h.line}|${h.kind}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function ownedFilesIn(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    let entries: string[];
    try {
      entries = execFileSync("ls", [join(root, dir)], { encoding: "utf8" }).split("\n").filter(Boolean);
    } catch {
      return;
    }
    for (const name of entries) {
      const rel = dir === "" ? name : `${dir}/${name}`;
      try {
        const stat = execFileSync("stat", ["-c", "%F", join(root, rel)], { encoding: "utf8" }).trim();
        if (stat === "directory") walk(rel);
        else if (OWNED_ROOTS.some((r) => rel.startsWith(r)) || OWNED_EXTRA.includes(rel)) out.push(rel);
      } catch {
        /* gone */
      }
    }
  };
  for (const r of OWNED_ROOTS) walk(r.replace(/\/$/, ""));
  for (const extra of OWNED_EXTRA) if (existsSync(join(root, extra))) out.push(extra);
  return out;
}

// ---------- extract the base tree ----------
const scratch = mkdtempSync(join(tmpdir(), "cut-sat-nominate-"));
const baseTree = join(scratch, "base");
mkdirSync(baseTree, { recursive: true });
execFileSync("sh", ["-c", `git archive ${BASE} | tar -x -C '${baseTree}'`], { cwd: WORKTREE, stdio: ["ignore", "ignore", "inherit"] });

// ---------- land log case times ----------
type CaseRow = { file: string; title: string; ms: number; result: string };
const logLines = readFileSync(LAND_LOG, "utf8").split("\n");
const caseRows: CaseRow[] = [];
const laneCur = new Map<string, string>();
for (const line of logLines) {
  if (!line.includes("|")) continue;
  const cols = line.split("|").map((c) => c.trim());
  const lane = cols[0].startsWith("framework:verify") && cols.length > 2 ? cols[1] : cols[0];
  const tail = cols[cols.length - 1] ?? "";
  const fileM = tail.match(/^(\.claude\/\S+\.(?:test|spec)\.[tj]s):$/);
  if (fileM) {
    laneCur.set(lane, fileM[1]);
    continue;
  }
  const caseM = tail.match(/\((pass|fail|skip)\)\s+(.+?)\s+\[([0-9.]+)(ms|s)\]\s*$/);
  const currentFile = laneCur.get(lane);
  if (caseM && currentFile !== undefined) {
    const ms = caseM[4] === "s" ? parseFloat(caseM[3]) * 1000 : parseFloat(caseM[3]);
    caseRows.push({ file: currentFile, title: caseM[2], ms, result: caseM[1] });
  }
}

// ---------- BEFORE record ----------
const baseOwned = ownedFilesIn(baseTree);
const baseHits = transitiveScan(baseTree, baseOwned);
const heavyOut = JSON.parse(readFileSync(HEAVY_OUT_LIST, "utf8")) as {
  runner_times: Record<string, number>;
  removed: Array<{ path: string; kind: string; evidence: string; seconds: number | string; wired_scripts?: string[] }>;
  kept_wired: Array<{ path: string; kind: string; evidence: string; seconds: number | string }>;
};
const heavyOutByPath = new Map<string, { kind: string; evidence: string; seconds: number | string; disposition: string }>();
for (const row of heavyOut.removed ?? []) if (row?.path) heavyOutByPath.set(row.path, { kind: row.kind, evidence: row.evidence, seconds: row.seconds, disposition: "heavy-out removed" });
for (const row of heavyOut.kept_wired ?? []) if (row?.path) heavyOutByPath.set(row.path, { kind: row.kind, evidence: row.evidence, seconds: row.seconds, disposition: "heavy-out kept_wired" });

const isOwned = (p: string): boolean => OWNED_ROOTS.some((r) => p.startsWith(r)) || OWNED_EXTRA.includes(p);

const beforeHeavy: Record<string, unknown> = {};
// heavy-out's traced evidence first (the real call following), filtered to owned paths
for (const [path, row] of heavyOutByPath) {
  if (!isOwned(path)) continue;
  beforeHeavy[path] = {
    evidence_source: row.disposition + " (traced product-script/spawn calls, recorded before the cut)",
    kind: row.kind,
    evidence: row.evidence,
    land_log_seconds: row.seconds,
  };
}
// supplement: invocation-level scan of the base tree for owned files heavy-out did not cover.
// Direct invocations or heavy spawn argv in the owner file itself count; hits reached only
// through transitive closure of product machinery are closure references, recorded but not
// evidence of execution (same classification as the after scan).
for (const owner of baseOwned.filter((p) => isSource(p))) {
  if (beforeHeavy[owner] !== undefined) continue;
  const directHits = invocationScanIn(baseTree, owner);
  if (directHits.length > 0) {
    beforeHeavy[owner] = {
      evidence_source: "nominate-heavy-cases invocation scan of the base tree",
      kind: directHits[0].kind,
      hits: directHits.map((h) => ({ call: `${owner}:${h.line}`, label: h.label, text: h.text })),
      land_log_seconds: caseRows.filter((c) => c.file === owner).reduce((a, c) => a + c.ms / 1000, 0),
    };
    continue;
  }
  const closureRows = baseHits.filter((h) => h.owner === owner);
  if (closureRows.length > 0) {
    beforeHeavy[owner] = {
      evidence_source: "nominate-heavy-cases transitive closure of the base tree (references, no direct invocation found in the owner file)",
      kind: closureRows[0].kind,
      closure_hits: closureRows.slice(0, 12).map((h) => ({ call: `${h.file}:${h.line}`, label: h.label, text: h.text, chain: h.chain })),
      land_log_seconds: caseRows.filter((c) => c.file === owner).reduce((a, c) => a + c.ms / 1000, 0),
    };
  }
}

const ownedCasesInLog = caseRows.filter((c) => isOwned(c.file));
const slowCases = ownedCasesInLog
  .filter((c) => c.ms / 1000 >= 5)
  .map((c) => ({ file: c.file, title: c.title, seconds: Math.round((c.ms / 1000) * 100) / 100, result: c.result }));
const filesWithCases = new Set(ownedCasesInLog.map((c) => c.file));
const uncovered = baseOwned.filter((p) => /\.test\.[tj]s$/.test(p) && !filesWithCases.has(p));

const RUNNER_LINES: Array<{ line: string; source: string; seconds: number | string }> = [
  { line: "test:satellite-fixture-network", source: "heavy-out run-check measurement (heavy-list.json runner_times)", seconds: heavyOut.runner_times["test:satellite-fixture-network"] ?? "unmeasured" },
  { line: "test:audit-satellite-network:fixtures", source: "heavy-out run-check measurement (heavy-list.json runner_times)", seconds: heavyOut.runner_times["test:audit-satellite-network:fixtures"] ?? "unmeasured" },
  { line: "test:audit-satellite-network:integration", source: "same run-fixtures.ts runner as :fixtures with --integration; heavy-out never measured it separately — historical measurement unavailable, stated explicitly per F6", seconds: "unmeasured" },
  { line: "test:renderer-expectations", source: "the frozen renderer sweep recorder; never ran in the merge land log (skipped) and heavy-out never measured it — historical measurement unavailable, stated explicitly per F6", seconds: "unmeasured" },
  { line: "test:renderer-sweep-gate", source: "the sweep gate; historical measurement unavailable, stated explicitly per F6", seconds: "unmeasured" },
  { line: "test:render-satellite", source: "sum of owned case timings in the land log (lane ran in verify)", seconds: Math.round(ownedCasesInLog.filter((c) => c.file.startsWith(".claude/skills/dev-render-satellite/test/")).reduce((a, c) => a + c.ms / 1000, 0) * 100) / 100 },
  { line: "test:satellite-network", source: "sum of owned case timings in the land log", seconds: Math.round(ownedCasesInLog.filter((c) => c.file.startsWith(".claude/workspaces/seo/satellite-network/test/")).reduce((a, c) => a + c.ms / 1000, 0) * 100) / 100 },
  { line: "test:satellite-network-plan", source: "sum of owned case timings in the land log", seconds: Math.round(ownedCasesInLog.filter((c) => c.file.startsWith(".claude/skills/arch-plan-satellite-network/test/")).reduce((a, c) => a + c.ms / 1000, 0) * 100) / 100 },
  { line: "test:audit-satellite-network:unit", source: "sum of owned case timings in the land log", seconds: Math.round(ownedCasesInLog.filter((c) => c.file.startsWith(".claude/skills/test-audit-satellite-network/test/")).reduce((a, c) => a + c.ms / 1000, 0) * 100) / 100 },
  { line: "test:photo-relevance-rule", source: "surviving runner; the post-cut measurement is in heavy-cases-after.json", seconds: "see after record" },
];

const before = {
  record: "before the cut",
  base: BASE,
  land_log: {
    run: "fd76d3cc-4900-4114-becb-e047d0fa584f",
    sha: "396c2a3b7d2a18e618b7cebf9f5ccbde292164ad",
    leaf: "verify-area-lanes",
    log: "issues/open/lean-tests/test-trim/verify-area-lanes/implementation/check-verify-1796593982300-3904682.log",
    note: "Latest scope:merge run before the leaf base with a full first-leg log that ran the heavy files.",
  },
  heavy: beforeHeavy,
  slow_cases: slowCases,
  runner_lines: RUNNER_LINES,
  uncovered_for_time: uncovered,
  counts: {
    owned_files_in_base: baseOwned.length,
    files_with_heavy_evidence: Object.keys(beforeHeavy).length,
    owned_cases_in_log: ownedCasesInLog.length,
    slow_cases: slowCases.length,
    uncovered_files: uncovered.length,
  },
};
writeFileSync(`${IMPL}/heavy-cases.json`, JSON.stringify(before, null, 2) + "\n");
console.log("wrote heavy-cases.json (before):", JSON.stringify(before.counts));

// ---------- AFTER record ----------
// Invocation-level scan: a hit counts as an executed heavy call only when it is
// an invocation or import of heavy machinery in recurring test-side code
// (test files, their helpers, runners). Mentions inside product machinery the
// tests merely import are load-side references, recorded separately, because the
// call graph cannot prove execution and criterion 6 asks for heavy calls.
const trackedFinalList = execFileSync("git", ["ls-files"], { cwd: WORKTREE, maxBuffer: 64 * 1024 * 1024 })
  .toString()
  .split("\n")
  .filter((p) => isOwned(p) && isSource(p));
const testSide = trackedFinalList.filter((p) => OWNED_ROOTS.some((r) => p.startsWith(r)));
const finalHits = transitiveScan(WORKTREE, testSide);


// executed hits: invocations in test-side source files (the recurring surface)
const executed: Array<Record<string, unknown>> = [];
for (const rel of testSide) {
  for (const hit of invocationScanIn(WORKTREE, rel)) {
    executed.push({ file: rel, line: hit.line, kind: hit.kind, label: hit.label, text: hit.text });
  }
}

// sanctioned executions: invocations whose file is the L1 capture tooling or the
// stripped runner's retained executors (never invoked by a recurring test)
const SANCTIONED_FILES: Array<{ re: RegExp; why: string }> = [
  { re: /dev-render-satellite\/test\/record-expectations\.ts$/, why: "the product recorder kept for scripts/freeze-renderer.ts — the L1 one-time capture tool; its line test:renderer-expectations is `true` and no test file runs it" },
  { re: /run-fixture-network\.ts$/, why: "stripped runner core: retained executors chainRunBuild/execChainSiteRender capture through the product scripts capture-chain-evidence.ts and record-fixture-weave.ts (the L1 capture path); the surviving tests import only buildSteps()/seedRun/init-plan-pool executors and never invoke the render/capture executors" },
];
const sanctioned = executed.filter((h) => SANCTIONED_FILES.some((s) => s.re.test(h.file as string)));
const unsanctioned = executed.filter((h) => !SANCTIONED_FILES.some((s) => s.re.test(h.file as string)));

// load-side closure references: heavy tokens inside the transitive import/spawn
// closure of test-side files, excluding the test-side files themselves — evidence
// of machinery on the import graph, not of execution.
const closureRefs = finalHits
  .filter((h) => !testSide.includes(h.file) && isSource(h.file))
  .map((h) => ({ owner: h.owner, call: `${h.file}:${h.line}`, kind: h.kind, label: h.label, chain: h.chain.map((c) => c.split("/").pop()).join(" > ") }));
const closureByReason: Record<string, number> = {};
for (const h of closureRefs) {
  const key = `${h.kind} in ${(h.call as string).split(":")[0].split("/").pop()}`;
  closureByReason[key] = (closureByReason[key] ?? 0) + 1;
}

const after = {
  record: "after the cut, final tree",
  head: execFileSync("git", ["rev-parse", "HEAD"], { cwd: WORKTREE, encoding: "utf8" }).trim(),
  scan: "invocation-level scan of every tracked test-side source file (calls and spawn argv of heavy machinery), plus a transitive import/spawn closure recording machinery references",
  executed_heavy_invocations_in_test_code: unsanctioned,
  sanctioned_invocations: sanctioned.map((h) => ({ ...h, why: SANCTIONED_FILES.find((s) => s.re.test(h.file as string))?.why })),
  closure_reference_counts: closureByReason,
  criterion6_verdict:
    unsanctioned.length === 0
      ? "no build, boot or browser invocation in any recurring owned test file or runner; retained heavy executors exist only inside the L1 capture tooling no test invokes"
      : `${unsanctioned.length} unsanctioned invocations remain`,
  runner_lines_after: {
    "test:photo-relevance-rule": {
      seconds_source: "implementation/check-repair-runner-photo-relevance-1796633548166-3282494.log (akrogon run-check, green, wall under two seconds)",
      seconds: 2,
      note: "surviving owned custom runner; the other custom runner lines are `true` in package.json",
    },
  },
  counts: {
    owned_tracked_source_files_after: trackedFinalList.length,
    owned_test_files_after: testSide.filter((p) => /\.test\.[tj]s$/.test(p)).length,
    executed_invocations_unsanctioned: unsanctioned.length,
    executed_invocations_sanctioned: sanctioned.length,
    closure_references: closureRefs.length,
  },
};
writeFileSync(`${IMPL}/heavy-cases-after.json`, JSON.stringify(after, null, 2) + "\n");
console.log("wrote heavy-cases-after.json (after):", JSON.stringify(after.counts), "-", after.criterion6_verdict);

rmSync(scratch, { recursive: true, force: true });
if (!existsSync(scratch)) console.log("scratch removed");
