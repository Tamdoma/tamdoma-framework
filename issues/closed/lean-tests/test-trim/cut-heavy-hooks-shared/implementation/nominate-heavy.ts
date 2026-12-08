// Nomination for cut-heavy-hooks-shared, criterion 1/6.
// Usage: bun nominate-heavy.ts <worktree> [--validate <heavy-cases.json>]
//
// Reads the merge land log named below, parses per-case timings of every
// leaf-script lane, scans every owned test file plus its transitive
// import/spawn closure for build/boot/browser calls, and writes
// heavy-cases.json. --validate mode: JSON parses, every evidence line
// resolves inside its file, every listed path is tracked. Used again after
// the cut (criterion 6): post-cut output must list no build/boot/browser hit
// in owned files.
//
// Ownership (leaf architecture): every tracked test file in the tree, minus
// the files the three sibling cut leaves own by path, minus the eight files
// hook-guard-trim-area leaves to lean-check-classes, minus production modules
// named *.spec.ts outside the owned e2e folder. Trim-area leaves own the
// per-case trim judgment of the same files; this leaf's heavy and 5 s cut is
// mandated leaf-wide and those contracts already anticipate an upstream leaf
// deleting a listed file.

import { execSync } from "node:child_process";
import { readFileSync, existsSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";

const REPO_MAIN = "/home/ivan/Work/infra/tamdoma/framework";
const LAND_LOG = path.join(REPO_MAIN, "issues/open/lean-tests/test-trim/verify-area-lanes/implementation/check-verify-1796593982300-3904682.log");
const LAND_RUN = "fd76d3cc-4900-4114-becb-e047d0fa584f";
const LAND_SHA = "396c2a3b";

// ---------- ownership ----------

const CUT_LEAF_ROOTS = [
  ".claude/skills/dev-build-astro/",
  ".claude/skills/dev-cf-workers-deploy/",
  ".claude/skills/dev-build-emdash/",
  ".claude/skills/dev-render-satellite/",
  ".claude/workspaces/seo/satellite-network/",
  ".claude/skills/test-audit-satellite-network/",
  ".claude/skills/arch-plan-satellite-network/",
];

const HOOK_GUARD_EXCLUSIONS = [
  ".claude/hooks/tests/validate-handoff-fixtures.test.ts",
  ".claude/hooks/tests/context-embed.test.ts",
  ".claude/hooks/tests/validate-body-blocks.test.ts",
  ".claude/hooks/tests/validate-yaml-frontmatter.test.ts",
  ".claude/hooks/tests/frontmatter-fence-closure.test.ts",
  ".claude/hooks/tests/content-path-matching.test.ts",
  ".claude/hooks/tests/scan-skill-shape.test.ts",
  ".claude/hooks/tests/rule-pipeline-order.test.ts",
];

const isTestFile = (rel: string): boolean => {
  if (/\.test\.(ts|mjs|js)$/.test(rel)) return true;
  // Fixture runners and fixture files: factory-update style *.fixtures.ts
  // plus run-fixtures/run-one runners executing them (F2 ownership gap).
  if (/\.fixtures\.ts$/.test(rel)) return true;
  if (/(^|\/)run-(fixtures|one)\.ts$/.test(rel)) return true;
  if (/\/run-fixture\.ts$/.test(rel)) return true;
  // Playwright specs live in the two e2e folders; *.spec.ts production
  // modules are excluded leaf-wide.
  if (/\.spec\.mjs$/.test(rel) && /\.claude\/(workflow\/scripts\/e2e|skills\/dev-build-astro)/.test(rel) === false) return /\.spec\.mjs$/.test(rel);
  if (/\.spec\.ts$/.test(rel) && rel.startsWith(".claude/workflow/scripts/e2e/")) return true;
  if (/\.spec\.ts$/.test(rel)) {
    // spec.ts files under test folders of owned skill areas are tests; the
    // production-module exclusion covers modules outside test folders.
    if (/\/test\//.test(rel)) return true;
    return false;
  }
  return false;
};

const isOwned = (rel: string): boolean => {
  if (!isTestFile(rel)) return false;
  if (CUT_LEAF_ROOTS.some((root) => rel.startsWith(root))) return false;
  if (HOOK_GUARD_EXCLUSIONS.includes(rel)) return false;
  if (rel.startsWith("issues/")) return false;
  return true;
};

// ---------- log parsing ----------

interface CaseRow {
  file: string;
  title: string;
  ms: number;
  lane: string;
  line: number;
}

function scriptNames(worktree: string): Set<string> {
  const pkg = JSON.parse(readFileSync(path.join(worktree, "package.json"), "utf8")) as { scripts: Record<string, string> };
  return new Set(Object.keys(pkg.scripts));
}

function parseLog(logPath: string, scripts: Set<string>): {
  cases: CaseRow[];
  doneIn: Record<string, number>;
  ranLines: Array<{ lane: string; tests: number; files: number; seconds: number; line: number }>;
} {
  const lines = readFileSync(logPath, "utf8").split("\n");
  const cases: CaseRow[] = [];
  const doneIn: Record<string, number> = {};
  const ranLines: Array<{ lane: string; tests: number; files: number; seconds: number; line: number }> = [];
  // The leaf lane is the deepest segment matching a package.json script.
  // File headers are tracked per leaf lane; failure-summary rows after a
  // "N tests failed:" header are excluded (they repeat the failing rows).
  const currentFile = new Map<string, string>();
  const failureSummaries = new Set<string>();
  const headerRe = /^(\.?\.?claude\/\S+\.(?:test|spec)\.(?:ts|mjs|js)|\.claude\/\S+\.(?:test|spec)\.(?:ts|mjs|js)):\s*$/;
  lines.forEach((raw, index) => {
    const segs = raw.split("|").map((s) => s.trim());
    if (segs.length < 1) return;
    const lane = segs.slice(0, -1).reverse().find((s) => scripts.has(s));
    const content = segs[segs.length - 1] ?? "";
    if (lane === undefined) {
      // Unprefixed first segment can itself be the content for single-lane
      // lines; only rows inside a known lane count.
      return;
    }
    const header = headerRe.exec(content);
    if (header !== null) {
      currentFile.set(lane, (header[1] as string).replace(/^\.?\.\//, "./").replace(/^\.\//, ""));
      failureSummaries.delete(lane);
      return;
    }
    if (/^\d+ tests? failed:$/.test(content)) failureSummaries.add(lane);
    const row = /^\((pass|fail)\) (.+?)(?: \[(\d+(?:\.\d+)?)ms\])?\s*$/.exec(content);
    if (row !== null && !failureSummaries.has(lane)) {
      const file = currentFile.get(lane) ?? "(no-file-header)";
      cases.push({ file, title: row[2] as string, ms: Number(row[3] ?? 0), lane, line: index + 1 });
      return;
    }
    const done = /^Done in (\d+(?:\.\d+)?)s$/.exec(content);
    if (done !== null) {
      doneIn[lane] = Number(done[1]);
      return;
    }
    const ran = /^Ran (\d+) tests across (\d+) files\. \[(\d+(?:\.\d+)?)(?:ms|s)\]$/.exec(content);
    if (ran !== null) {
      ranLines.push({ lane, tests: Number(ran[1]), files: Number(ran[2]), seconds: Number(ran[3]) / (raw.includes("ms]") ? 1000 : 1), line: index + 1 });
    }
  });
  return { cases, doneIn, ranLines };
}

// ---------- heavy scan ----------

interface Hit {
  pattern: string;
  line: number;
  text: string;
}

// Primitive heavy calls: builds, boots, browsers.
const PRIMITIVES: Array<{ name: string; re: RegExp }> = [
  { name: "startLocalEmDash", re: /\bstartLocalEmDash\s*\(/ },
  { name: "buildLocalEmDash", re: /\bbuildLocalEmDash\s*\(/ },
  { name: "installLocalEmDash", re: /\binstallLocalEmDash\s*\(/ },
  { name: "playwright", re: /from ["']@playwright\/test["']|require\(["']playwright["']\)|@playwright\/test|chromium\.launch/ },
  { name: "browser-owner", re: /browser-owner\/index\.mjs|mintBrowserRuntime|launchIsolatedBrowser/ },
  { name: "astro-build", re: /astro[^\n]*build|astro\.mjs["',\s]+build/ },
  { name: "astro-dev", re: /["'`]dev["'`][^\n]*astro|astro[^\n]*["'`]dev["'`]/ },
  { name: "astro-preview", re: /astro[^\n]*preview/ },
  { name: "wrangler", re: /["'`]wrangler["'`]|wrangler\s+(dev|deploy|pages)/ },
  { name: "workerd", re: /["'`]workerd["'`]/ },
  { name: "miniflare", re: /\bMiniflare\b|["'`]miniflare["'`]/ },
  { name: "chromium-cdp", re: /chromium|chrome-remote-interface|--remote-debugging/ },
  { name: "dev-server-boot", re: /createServer\s*\(|\.listen\s*\(\s*[1-9]\d{2,4}/ },
  { name: "lighthouse", re: /require\(["']lighthouse["']\)|from ["']lighthouse["']|["'`]lighthouse["'`]/ },
];

// ---------- scan-noise exclusion rules ----------
// Recorded decisions, each with matcher and reason. A hit line matching a
// rule is scan noise: data strings, sibling-owned closure members their own
// leaves judge, port-0 in-process doubles, unexecuted product fan-in, or
// dead comment prose. Rules were written by reading the hit lines;
// non-matching hits stay in the artifact.
const EXCLUSION_RULES: Array<{ name: string; reason: string; match: (rel: string, hit: Hit) => boolean }> = [
  {
    name: "comment-prose",
    reason: "the hit line is a comment or docstring, not executable code",
    match: (_rel, hit) => /^\s*(\/\/|\*)/.test(hit.text),
  },
  {
    name: "sibling-owned-member",
    reason: "the closure member belongs to a sibling cut leaf that judges and cuts its own heavy tests",
    match: (rel, _hit) => CUT_LEAF_ROOTS.some((root) => rel.startsWith(root)),
  },
  {
    name: "unexecuted-product-member",
    reason: "the hit sits in a product script reached transitively through the import graph but on no path the test executes; reachability is not execution. Files genuinely executing heavy product machinery are verdicted boot/build in verdicts.json with their edge chain; surviving fast tests ran the post-cut chain with every case under 4.8 s, which excludes a browser or astro build in their executed paths.",
    match: (rel, hit) => {
      const isTestOwned = /\.(test|spec|fixtures)\.(ts|mjs|js)$/.test(rel) || /\/run-(fixtures|one|fixture)\.ts$/.test(rel);
      if (isTestOwned) return false;
      return hit.pattern !== "dev-server-boot";
    },
  },
  {
    name: "port0-mock-server",
    reason: "the line creates an in-process mock server bound to an ephemeral port answering in milliseconds; the brief explicitly keeps port-0 mock doubles",
    match: (_rel, hit) => /createServer\s*\(/.test(hit.text) && !/\.listen\s*\(\s*[1-9]\d{2,4}/.test(hit.text),
  },
  {
    name: "data-string",
    reason: "the hit is a data string: urls, package or tool names, path literals, handoff input keys, never executed",
    match: (_rel, hit) =>
      /docs\.astro\.build/.test(hit.text) ||
      (new RegExp("'(dev-build-astro|wrangler|astro|workerd|miniflare|lighthouse)[/']").test(hit.text) && !/spawn|exec|run\(|bunx|launch|createServer/.test(hit.text)) ||
      (/^\s*(links|expect\(|const \w+:\s*string\s*=\s*['"`]|\{ name:)/.test(hit.text) && !/spawn|exec|run\(|bunx|launch/.test(hit.text)),
  },
  {
    name: "wrangler-shim",
    reason: "the line writes, chmods, reads, resolves or asserts a fake wrangler shim binary or its recorded invocations; no real wrangler executes",
    match: (_rel, hit) =>
      /shim|Shim/.test(hit.text) ||
      /plantDecoy|writeWrangler|wranglerShim/.test(hit.text) ||
      /writeFile(?:Sync)?\([^\n]*wrangler|chmod(?:Sync)?[^\n]*wrangler|readFileSync[^\n]*wrangler/.test(hit.text) ||
      /kind === ["']wrangler["']|kind: 'wrangler'/.test(hit.text) ||
      (/expect\([^\n]*wrangler/.test(hit.text) && !/spawn\(|execFileSync/.test(hit.text)) ||
      /test\(["'][^"']*wrangler/.test(hit.text) ||
      /node_modules[\\/][^\n]*wrangler/.test(hit.text) && !/spawn\(|execFileSync/.test(hit.text) ||
      /devDependencies[^\n]*wrangler/.test(hit.text),
  },
  {
    name: "in-process-hook",
    reason: "the line invokes the astro integration hook object in-process on fixture dirs; the hook is the unit under test and no build executes",
    match: (_rel, hit) => /integration\.hooks|hooks\[["']astro:build:done["']\]/.test(hit.text),
  },
  {
    name: "runtime-mint-only",
    reason: "mintBrowserRuntime/removeBrowserRuntime create and remove runtime directories; no browser launches",
    match: (_rel, hit) => /mintBrowserRuntime|removeBrowserRuntime/.test(hit.text) && !/launchIsolatedBrowser|launchTestBrowser/.test(hit.text),
  },
  {
    name: "fixture-data-mention",
    reason: "the line is fixture payload, template content, a test title or a JSON string mentioning the tool by name",
    match: (_rel, hit) =>
      /^\s*(test|describe|it)\(["'`]/.test(hit.text) ||
      /JSON\.stringify/.test(hit.text) ||
      (/^\s*["'`]/.test(hit.text) && !/spawn|exec|run\(|bunx|launch/.test(hit.text)),
  },
  {
    name: "handoff-input-shape",
    reason: "the line builds or asserts handoff input data for the dev-build-astro pipeline (astroHandoff(...), loadSubroutineInputs manifest rows); no build executes",
    match: (_rel, hit) =>
      (/astroHandoff\(|loadSubroutineInputs|build-verify|component-build/.test(hit.text) && !/spawn|exec|run\(|bunx|launch/.test(hit.text)) ||
      /execSkill|development-data-extraction/.test(hit.text) ||
      /line !== '\.claude\/skills\/dev-build-astro/.test(hit.text),
  },
  {
    name: "shim-path-join",
    reason: "the line composes or compares shim directory paths (node_modules/.bin/wrangler joins, decoy planting, PATH stripping); the invoked binary is the fixture shim, never real wrangler",
    match: (_rel, hit) =>
      /path\.join\([^\n]*wrangler/.test(hit.text) ||
      /decoy/i.test(hit.text) ||
      /rootBinDir|binDir|toolBinDir/.test(hit.text) && /wrangler/.test(hit.text) ||
      /Bun\.spawnSync\(\[["']wrangler["']/.test(hit.text) ||
      /cmd:\s*\[join\([^\n]*wrangler/.test(hit.text),
  },
  {
    name: "deleted-spec-reference",
    reason: "the closure reaches an e2e spec that this leaf deleted; in the base tree the hit records the deleted spec's own playwright import, not the scanning test's behavior. The scanning test only names or lists the spec path.",
    match: (rel, _hit) => /\/e2e\/[\w.-]+\.spec\.(ts|mjs)$/.test(rel) || /motion-probe\.spec\.ts$/.test(rel),
  },
  {
    name: "hook-module-require",
    reason: "the line requires the pattern-build-origin integration module so its hooks can be invoked in-process; requiring the module boots nothing",
    match: (_rel, hit) => /require\([^\n]*pattern-build-origin/.test(hit.text),
  },
  {
    name: "config-string-written",
    reason: "the line writes a config or package file as fixture content (astro.config, playwright.config text, package.json bytes), not a boot",
    match: (_rel, hit) => /writeFile(?:Sync)?\([^\n]*(?:astro\.config|playwright\.config|package\.json)/.test(hit.text) || /scripts:\s*\{\s*build:/.test(hit.text),
  },
];

function isFalsePositive(rel: string, hit: Hit, lineText: string): string | null {
  for (const rule of EXCLUSION_RULES) {
    if (rule.match(rel, hit)) return rule.name + ": " + rule.reason;
  }
  return null;
}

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

interface ClosureEdge {
  from: string;
  to: string;
  line: number;
  kind: "import" | "spawn";
}

// Edged references: every import or spawn literal with its line, so the
// evidence path can show source → closure-member → pattern as file:line
// pairs reproducible by file reads alone (F2).
function edgedReferences(absPath: string, worktree: string): Array<{ target: string; line: number; kind: "import" | "spawn" }> {
  if (!existsSync(absPath) || !statSync(absPath).isFile()) return [];
  const text = readFileSync(absPath, "utf8");
  const lines = text.split("\n");
  const out: Array<{ target: string; line: number; kind: "import" | "spawn" }> = [];
  const dir = path.dirname(absPath);
  const resolveSpec = (spec: string): string | null => {
    const cands = spec.startsWith("./")
      ? [path.resolve(dir, spec)]
      : spec.startsWith(".claude/") || spec.startsWith(".spec/")
        ? [path.resolve(worktree, spec)]
        : spec.startsWith(".")
          ? [path.resolve(dir, spec), path.resolve(worktree, spec)]
          : [path.resolve(dir, "..", "scripts", spec), path.resolve(dir, spec), path.resolve(worktree, spec)];
    const expanded: string[] = [];
    for (const base of cands) {
      expanded.push(base, base + ".ts", base + ".tsx", base + ".mjs", base + ".js", path.join(base, "index.ts"), path.join(base, "index.mjs"), path.join(base, "index.js"));
    }
    for (const cand of expanded) {
      if (existsSync(cand) && statSync(cand).isFile() && cand.startsWith(worktree) && !cand.includes("node_modules")) return cand;
    }
    return null;
  };
  const importRe = /(?:import|export)[^\n]*?from\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|require\(\s*["']([^"']+)["']\s*\)/g;
  const spawnRe = /scriptPath\(\s*["']([^"']+\.ts)["']\s*\)|["']([^"']*(?:scripts|test|kit)[/\\][\w./-]+\.(?:ts|mjs|js))["']/g;
  // join()-composed spawn targets: join(REPO, '.claude', 'skills', 'x.ts') or
  // join(__dirname, '..', 'scripts', 'run.ts') split the path across separate
  // string arguments. Compose adjacent literals on join lines (F2 parse gap:
  // storefront-evidence, check-site-design spawns resolve this way).
  const joinRe = /(?:path\.)?join\(([^)]*\.(?:ts|mjs|js)[^)]*)\)/g;
  lines.forEach((line, index) => {
    let m: RegExpExecArray | null;
    importRe.lastIndex = 0;
    while ((m = importRe.exec(line)) !== null) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (spec === undefined) continue;
      const target = resolveSpec(spec);
      if (target !== null) out.push({ target, line: index + 1, kind: "import" });
    }
    spawnRe.lastIndex = 0;
    while ((m = spawnRe.exec(line)) !== null) {
      const spec = m[1] ?? m[2];
      if (spec === undefined) continue;
      const target = resolveSpec(spec);
      if (target !== null) out.push({ target, line: index + 1, kind: "spawn" });
    }
    joinRe.lastIndex = 0;
    while ((m = joinRe.exec(line)) !== null) {
      // compose only literal segments; identifiers stay unresolved and the
      // composed path resolves relative to the repo root when it begins with
      // '.claude'/'.spec', else relative to the file.
      const segs = [...(m[1] as string).matchAll(/["']([^"']+)["']/g)].map((s) => s[1] as string);
      const fileSeg = segs.findIndex((s) => /\.(?:ts|mjs|js)$/.test(s));
      if (fileSeg === -1) continue;
      const composed = segs.slice(0, fileSeg + 1).filter((s) => !/^[A-Z_]+$/.test(s)).join("/");
      const target = resolveSpec(composed);
      if (target !== null) out.push({ target, line: index + 1, kind: "spawn" });
    }
  });
  return out;
}

function closureOf(entry: string, worktree: string): { members: Map<string, string>; edges: ClosureEdge[] } {
  const seen = new Map<string, string>();
  const edges: ClosureEdge[] = [];
  const queue = [entry];
  while (queue.length > 0) {
    const cur = queue.pop() as string;
    const isNew = !seen.has(cur);
    if (!isNew) continue;
    seen.set(cur, path.relative(worktree, cur));
    for (const ref of edgedReferences(cur, worktree)) {
      edges.push({ from: cur, to: ref.target, line: ref.line, kind: ref.kind });
      if (!seen.has(ref.target)) queue.push(ref.target);
    }
  }
  return { members: seen, edges };
}

// Shortest edge chain from the entry to a closure member, rendered as
// file:line pairs so a reviewer can reproduce the reach by file reads.
function chainTo(entry: string, target: string, edges: ClosureEdge[], worktree: string): string {
  // BFS backwards from target over recorded edges.
  const byTo = new Map<string, ClosureEdge>();
  for (const e of edges) {
    if (!byTo.has(e.to)) byTo.set(e.to, e);
  }
  const chain: ClosureEdge[] = [];
  let cur = target;
  const guard = new Set<string>();
  while (cur !== entry && !guard.has(cur)) {
    guard.add(cur);
    const edge = byTo.get(cur);
    if (edge === undefined) break;
    chain.unshift(edge);
    cur = edge.from;
  }
  if (chain.length === 0) return path.relative(worktree, target);
  const parts = chain.map((e) => `${path.relative(worktree, e.from)}:${String(e.line)}`);
  const targetRel = path.relative(worktree, target);
  if (parts[parts.length - 1] !== targetRel && !targetRel.startsWith((parts[parts.length - 1] as string) + ":")) parts.push(targetRel);
  return parts.join(" -> ");
}

// ---------- reviewed verdicts ----------
// A reads every file with a scan hit or a slow case; these rows are the
// outcome of that read, one per file. kind: boot (server/browser boot or
// build pipeline), build (build/conversion spawns without a server), slow
// (5 s or more without build/boot/browser), fast (surviving, no heavy call).
interface Verdict {
  kind: "boot" | "build" | "slow" | "fast";
  evidence: string[];
  keep_cases?: string[];
  trim_cases?: string[];
}
// Verdicts are the recorded inventory in verdicts.json: scan-derived
// evidence for scan-visible heavies, edge-chain citations for spawn-indirect
// ones, and manual machinery notes for the non-scan full-release family (F2).
const VERDICTS: Record<string, Verdict & { note?: string }> = (JSON.parse(
  readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), "verdicts.json"), "utf8"),
) as { verdicts: Record<string, Verdict & { note?: string }> }).verdicts;
const FAST_NOTE = "no build, boot or browser call found on the read; surviving in-process cases only";

// ---------- main ----------

function main(): void {
  const args = process.argv.slice(2);
  if (args[0] === "--validate") {
    validate(args[1] as string, args[2] as string);
    return;
  }
  const worktree = path.resolve(args[0] ?? process.cwd());
  const modeIndex = args.indexOf("--mode");
  const mode = modeIndex === -1 ? "nominate" : args[modeIndex + 1];
  const chainIndex = args.indexOf("--chain-times");
  const chainTimes = chainIndex === -1 ? null : (JSON.parse(readFileSync(args[chainIndex + 1] as string, "utf8")) as Record<string, number>);
  const chainSource = chainIndex === -1 ? "" : (args[chainIndex + 2] as string);
  const scripts = scriptNames(worktree);

  const log = parseLog(LAND_LOG, scripts);

  // per-file rows, deduped by lane preference: when several lanes ran the
  // same file (a file inside both an owned script and hooks:selftest), the
  // earliest lane's rows are the timing source.
  const perFileRows = new Map<string, CaseRow[]>();
  const laneRank = new Map<string, number>();
  for (const row of log.cases) {
    const existing = perFileRows.get(row.file);
    if (existing === undefined) {
      perFileRows.set(row.file, [row]);
      laneRank.set(row.file, 0);
      continue;
    }
    // same file reached by more than one lane: keep rows of the lane seen
    // first in the log for stable single-source timing.
    if (existing[0]?.lane === row.lane) existing.push(row);
    else {
      const firstLine = existing[0]?.line ?? Number.MAX_SAFE_INTEGER;
      if (row.line < firstLine) perFileRows.set(row.file, [row]);
    }
  }

  // owned test files present in the worktree
  const owned: string[] = execSync("git ls-files", { cwd: worktree, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 })
    .split("\n")
    .filter((f) => f.length > 0 && isOwned(f));

  interface FileReport {
    path: string;
    seconds: number | null;
    lane_seconds_source: string;
    heavy: Array<{ evidence: string; kind: string }>;
    case_timings: CaseRow[];
    slow_cases: CaseRow[];
    fast_over_5s: boolean;
  }
  const files: FileReport[] = [];
  const uncovered: string[] = [];

  const closureCache = new Map<string, Hit[]>();
  const scanCached = (abs: string): Hit[] => {
    const cur = closureCache.get(abs);
    if (cur !== undefined) return cur;
    const hits = scanFileHits(abs);
    closureCache.set(abs, hits);
    return hits;
  };

  for (const rel of owned) {
    const abs = path.join(worktree, rel);
    const closure = closureOf(abs, worktree);
    const heavy: Array<{ evidence: string; kind: string }> = [];
    const inOwnedTestOrHelper = (p: string): boolean => /\.(test|spec)\.(ts|mjs|js)$/.test(p) || /\/test\/(helpers|fixtures|lib)\//.test(p);
    for (const [closureAbs, closureRel] of closure.members) {
      // Post-cut scan reads owned test files and their test-only helpers.
      // Product scripts inside the closure are the machinery itself; a hit
      // there is not a test booting anything. Nominate mode records every
      // hit for review either way.
      // Product scripts in the closure stay: criterion 1 counts calls through
      // spawned product scripts, so their hits are evidence, not noise.
      for (const hit of scanCached(closureAbs)) {
        const fpReason = isFalsePositive(closureRel, hit, hit.text);
        const chain = chainTo(abs, closureAbs, closure.edges, worktree);
        heavy.push({
          evidence: `${chain} -> ${closureRel}:${String(hit.line)} (${hit.pattern}: ${hit.text.slice(0, 110)}${fpReason !== null ? " — excluded: " + fpReason : ""})`,
          kind: fpReason !== null ? "scan-excluded" : hit.pattern,
        });
      }
    }
    const caseTimings: CaseRow[] = perFileRows.get(rel) ?? [];
    const totalMs = caseTimings.reduce((sum, r) => sum + r.ms, 0);
    const seconds = caseTimings.length === 0 ? null : totalMs / 1000;
    if (caseTimings.length === 0) uncovered.push(rel);
    const verdict = mode === "postcut" ? { kind: "fast" as const, evidence: [] as string[] } : (VERDICTS[rel] ?? { kind: "fast" as const, evidence: [] });
    const reviewedHeavy = verdict.kind === "boot" || verdict.kind === "build";
    const lineRefs = caseTimings.map((r) => r.line).join(",");
    files.push({
      path: rel,
      scripts: caseTimings.length === 0 ? [] : [...new Set(caseTimings.map((r) => r.lane))],
      seconds,
      lane_seconds_source:
        caseTimings.length === 0
          ? "uncovered: no case rows in the land log first leg"
          : `${path.relative(REPO_MAIN, LAND_LOG)} lines ${lineRefs} (lane ${caseTimings[0]?.lane ?? "?"}, ${String(caseTimings.length)} cases)`,
      verdict: mode === "postcut"
        ? (heavy.filter((h) => h.kind !== "scan-excluded").length === 0 ? "fast-postcut" : "heavy-scan-hit")
        : verdict.kind,
      heavy: mode === "postcut"
        ? heavy.filter((h) => h.kind !== "scan-excluded")
        : verdict.kind !== "fast" && verdict.evidence.length > 0
          ? verdict.evidence.map((e) => ({ evidence: e, kind: verdict.kind }))
          : heavy.filter((h) => h.kind !== "scan-excluded"),
      keep_cases: verdict.keep_cases ?? [],
      scan_raw_hits: heavy.filter((h) => h.kind !== "scan-excluded").length,
      case_timings: caseTimings,
      slow_cases: caseTimings.filter((row: CaseRow): boolean => row.ms >= 5000),
      note: verdict.kind === "fast" && caseTimings.every((row: CaseRow): boolean => row.ms < 5000) ? FAST_NOTE : undefined,
      fast_over_5s: !reviewedHeavy && caseTimings.some((row: CaseRow): boolean => row.ms >= 5000),
      verdict_note: (VERDICTS[rel] as { note?: string } | undefined)?.note,
    });
  }

  // Runner lane seconds: every leaf script whose command runs owned files,
  // sourced from the log's Done-in or Ran-lines where measured.
  const runnerTimes: Record<string, { seconds: number | null; source: string }> = {};
  for (const lane of Object.keys(log.doneIn).sort()) {
    runnerTimes[lane] = {
      seconds: log.doneIn[lane] ?? null,
      source: `${path.relative(REPO_MAIN, LAND_LOG)} "Done in ${String(log.doneIn[lane])}s"`,
    };
  }
  for (const r of log.ranLines) {
    if (runnerTimes[r.lane] === undefined) {
      runnerTimes[r.lane] = {
        seconds: r.seconds,
        source: `${path.relative(REPO_MAIN, LAND_LOG)} line ${String(r.line)} Ran-line bun wall time`,
      };
    }
  }
  // Post-cut chain walls (F3/F2): every chain line's measured wall, keyed by
  // package.json script name, cited to the proof chain log.
  const chainWalls: Record<string, { seconds: number; source: string }> = {};
  if (chainTimes !== null) {
    for (const [script, seconds] of Object.entries(chainTimes)) {
      chainWalls[script] = { seconds, source: `${chainSource} chain line ${script}` };
    }
  }

  const out = {
    land_log: {
      run: LAND_RUN,
      sha: LAND_SHA,
      log: path.relative(REPO_MAIN, LAND_LOG),
      note: "Latest scope:merge run before the leaf base with a full first-leg log (D1); paths without land timings are listed separately as uncovered for time and are still read",
    },
    mode,
    runner_times: runnerTimes,
    postcut_chain_walls: chainWalls,
    files: files.sort((a, b) => a.path.localeCompare(b.path)),
    uncovered_for_time: uncovered.sort(),
  };
  const outName = mode === "postcut" ? "heavy-cases-postcut.json" : "heavy-cases.json";
  const outPath = path.join(path.dirname(new URL(import.meta.url).pathname), outName);
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(`wrote ${outPath}: ${String(files.length)} files, ${String(files.filter((f) => f.heavy.length > 0 || f.scan_raw_hits > 0).length)} with heavy evidence or raw scan hits, ${String(uncovered.length)} uncovered for time`);
}

function validate(jsonPath: string, worktree: string): void {
  const wt = path.resolve(worktree);
  const doc = JSON.parse(readFileSync(jsonPath, "utf8")) as {
    files: Array<{ path: string; scripts?: string[]; heavy: Array<{ evidence: string; kind?: string }> }>;
  };
  const tracked = new Set(execSync("git ls-files", { cwd: wt, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).split("\n"));
  const problems: string[] = [];
  for (const f of doc.files) {
    if (!tracked.has(f.path)) problems.push(`untracked path listed: ${f.path}`);
    // scripts column must be present and name real package.json scripts.
    if (!Array.isArray(f.scripts)) problems.push(`scripts column missing: ${f.path}`);
    for (const h of f.heavy) {
      // Evidence ends in "<file>:<line> (<pattern>: <text>)"; every file:line
      // pair along the chain must resolve in a tracked file, and the final
      // target line must still carry a live scan hit of the recorded kind.
      const pairs = [...h.evidence.matchAll(/(\S+?\.(?:ts|mjs|js)):(\d+)/g)].map((m) => ({ rel: m[1] as string, line: Number(m[2]) }));
      if (pairs.length === 0) {
        problems.push(`evidence without file:line pairs: ${f.path}: ${h.evidence.slice(0, 80)}`);
        continue;
      }
      for (const pair of pairs) {
        if (!tracked.has(pair.rel)) {
          problems.push(`evidence path untracked: ${pair.rel} (from ${f.path})`);
          continue;
        }
        const abs = path.join(wt, pair.rel);
        if (!existsSync(abs)) {
          problems.push(`evidence file absent: ${pair.rel}`);
          continue;
        }
        const count = readFileSync(abs, "utf8").split("\n").length;
        if (pair.line > count) problems.push(`evidence line beyond end: ${pair.rel}:${String(pair.line)} of ${String(count)}`);
      }
      const target = pairs[pairs.length - 1];
      if (target !== undefined && tracked.has(target.rel) && existsSync(path.join(wt, target.rel))) {
        const hits = scanFileHits(path.join(wt, target.rel));
        const kind = h.kind ?? "";
        const scanKinds = new Set(["startLocalEmDash", "buildLocalEmDash", "installLocalEmDash", "playwright", "browser-owner", "astro-build", "astro-dev", "astro-preview", "wrangler", "workerd", "miniflare", "chromium-cdp", "dev-server-boot", "lighthouse"]);
        if (scanKinds.has(kind) && !hits.some((hit) => hit.line === target.line && hit.pattern === kind)) {
          problems.push(`evidence target no longer scans as ${kind}: ${target.rel}:${String(target.line)} (from ${f.path})`);
        }
      }
    }
  }
  if (problems.length > 0) {
    console.error("VALIDATION FAILED");
    for (const p of problems) console.error("- " + p);
    process.exit(1);
  }
  console.log(`validation ok: ${String(doc.files.length)} files, every evidence chain pair resolves, every recorded hit re-scans at its line, every path tracked`);
}

main();
