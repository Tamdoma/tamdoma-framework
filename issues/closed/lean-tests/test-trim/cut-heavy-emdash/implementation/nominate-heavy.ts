// Nomination for cut-heavy-emdash, criterion 1/6.
// Usage: bun nominate-heavy.ts <worktree> [--validate <heavy-cases.json>]
//
// Reads the merge land log named below, parses per-case timings of the two
// emdash lanes, scans every owned test file plus its transitive import/spawn
// closure for build/boot/browser calls, and writes heavy-cases.json.
// --validate mode: JSON parses, every evidence line resolves inside its file,
// every listed path is tracked. Used again after the cut (criterion 6):
// post-cut output must list no build/boot/browser hit in owned files.

import { execSync } from "node:child_process";
import { readFileSync, existsSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";

const REPO_MAIN = "/home/ivan/Work/infra/tamdoma/framework";
const LAND_LOG = path.join(REPO_MAIN, "issues/open/lean-tests/test-trim/verify-area-lanes/implementation/check-verify-1796593982300-3904682.log");
const LAND_RUN = "fd76d3cc-4900-4114-becb-e047d0fa584f";
const LAND_SHA = "396c2a3b";
const RUNNER_LOG = path.join(import.meta.dir, "check-runner-timing-1796601510235-1474669.log");
const AREA = ".claude/skills/dev-build-emdash";
const LANES = ["test:emdash-conversion:serial", "test:emdash-conversion"];

// ---------- log parsing ----------

interface CaseRow {
  file: string;
  title: string;
  ms: number;
  lane: string;
  line: number;
}

function parseLog(logPath: string): { cases: CaseRow[]; doneIn: Record<string, number>; ranLines: Array<{ lane: string; tests: number; files: number; seconds: number; line: number }> } {
  const lines = readFileSync(logPath, "utf8").split("\n");
  const cases: CaseRow[] = [];
  const doneIn: Record<string, number> = {};
  const ranLines: Array<{ lane: string; tests: number; files: number; seconds: number; line: number }> = [];
  // per-lane current file header
  const currentFile = new Map<string, string>();
  const failureSummaries = new Set<string>();
  lines.forEach((raw, index) => {
    const segs = raw.split("|").map((s) => s.trim());
    const lane = segs.slice(0, -1).filter((s) => LANES.includes(s)).pop();
    const content = segs[segs.length - 1] ?? "";
    if (lane === undefined) return;
    const header = /^(\.claude\/skills\/dev-build-emdash\/test\/\S+\.test\.ts):$/.exec(content);
    if (header !== null) {
      currentFile.set(lane, header[1] as string);
      failureSummaries.delete(lane);
      return;
    }
    if (/^\d+ tests? failed:$/.test(content)) failureSummaries.add(lane);
    const row = /^\((pass|fail)\) (.+?)(?: \[(\d+(?:\.\d+)?)ms\])?$/.exec(content);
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
    const ran = /^Ran (\d+) tests across (\d+) files\. \[(\d+(?:\.\d+)?)s\]$/.exec(content);
    if (ran !== null) {
      ranLines.push({ lane, tests: Number(ran[1]), files: Number(ran[2]), seconds: Number(ran[3]), line: index + 1 });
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

// Primitive heavy calls: boots, builds, browsers.
const PRIMITIVES: Array<{ name: string; re: RegExp }> = [
  { name: "startLocalEmDash", re: /\bstartLocalEmDash\s*\(/ },
  { name: "buildLocalEmDash", re: /\bbuildLocalEmDash\s*\(/ },
  { name: "installLocalEmDash", re: /\binstallLocalEmDash\s*\(/ },
  { name: "playwright", re: /from ["']@playwright\/test["']|require\(["']playwright["']\)|@playwright\/test/ },
  { name: "browser-owner", re: /browser-owner\/index\.mjs|mintBrowserRuntime|launchIsolatedBrowser/ },
  { name: "astro-build", re: /astro[^\n]*build|astro\.mjs["',\s]+build/ },
  { name: "astro-dev", re: /["'`]dev["'`][^\n]*astro|astro[^\n]*["'`]dev["'`]/ },
  { name: "astro-preview", re: /astro[^\n]*preview/ },
  { name: "wrangler", re: /["'`]wrangler["'`]|wrangler\s+(dev|deploy|pages)/ },
  { name: "workerd", re: /["'`]workerd["'`]/ },
  { name: "miniflare", re: /\bMiniflare\b|["'`]miniflare["'`]/ },
  { name: "spine-runner", re: /scripts\/spine\.ts|SPINE\b/ },
  { name: "chromium-cdp", re: /chromium|chrome-remote-interface|--remote-debugging/ },
];


// ---------- post-cut false-positive table ----------
// review-B F4: the post-cut scan is reproducible only if its zero-hit result
// comes out of the generator itself. These entries are the four scan hits of
// the post-cut tree that the read shows are not boot/build/browser calls; each
// is keyed by file and pattern with a line-content snippet, so a hit counts as
// excluded only when the scanned line still carries the recorded text. Any
// scan hit not matching this table exactly is reported as a true hit.
const POSTCUT_FALSE_POSITIVES: Array<{ file: string; pattern: string; snippet: string; reason: string }> = [
  {
    file: AREA + "/test/launch-sequence.test.ts",
    pattern: "astro-build",
    snippet: 'gitStdout(["add", "--", "src/pages/about.astro"',
    reason: "a git-add argv that happens to carry the substrings astro and build across the dist/.build-origin.json path; no astro invocation",
  },
  {
    file: AREA + "/test/launch-sequence.test.ts",
    pattern: "wrangler",
    snippet: "wranglerShimPath",
    reason: "path of a #!/bin/sh exit-0 shim written into a fixture project; the real wrangler binary never runs",
  },
  {
    file: AREA + "/test/launch-sequence.test.ts",
    pattern: "wrangler",
    snippet: 'endsWith("wrangler")',
    reason: "Bun.spawn interception that answers wrangler argv in-process from recorded fixtures; the real wrangler binary never runs",
  },
  {
    file: AREA + "/test/route-cli.test.ts",
    pattern: "wrangler",
    snippet: "fakeWrangler",
    reason: "path of a #!/bin/sh shim capturing env for the placeholder deploy assertion; the real wrangler binary never runs",
  },
  {
    file: AREA + "/test/upgrade.test.ts",
    pattern: "playwright",
    snippet: 'devDependencies?.["@playwright/test"]',
    reason: "a string-key read asserting a package.json dependency version; no browser launch",
  },
];

function isFalsePositive(rel: string, hit: Hit, lineText: string): string | null {
  for (const fp of POSTCUT_FALSE_POSITIVES) {
    if (fp.file === rel && fp.pattern === hit.pattern && lineText.includes(fp.snippet)) return fp.reason;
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

// Resolve relative import specifiers inside a file to repo paths.
function importSpecifiers(absPath: string, worktree: string): string[] {
  if (!existsSync(absPath) || !statSync(absPath).isFile()) return [];
  const text = readFileSync(absPath, "utf8");
  const out: string[] = [];
  const dir = path.dirname(absPath);
  const re = /(?:import|export)[^\n]*?from\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const spec = m[1] ?? m[2];
    if (spec === undefined) continue;
    if (!spec.startsWith(".")) continue;
    const base = path.resolve(dir, spec);
    for (const cand of [base, base + ".ts", base + ".tsx", base + ".mjs", base + ".js", path.join(base, "index.ts"), path.join(base, "index.mjs")]) {
      if (existsSync(cand) && statSync(cand).isFile() && cand.startsWith(worktree) && !cand.includes("node_modules")) {
        out.push(cand);
        break;
      }
    }
  }
  return out;
}

// Spawned in-repo script paths: spawn argv or scriptPath("<name>.ts").
function spawnedScripts(absPath: string, worktree: string): string[] {
  if (!existsSync(absPath) || !statSync(absPath).isFile()) return [];
  const text = readFileSync(absPath, "utf8");
  const out: string[] = [];
  const re = /scriptPath\(\s*["']([^"']+\.ts)["']\s*\)|["']([^"']*(?:scripts|test)[/\\][\w./-]+\.ts)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const spec = m[1] ?? m[2];
    if (spec === undefined) continue;
    const dir = path.dirname(absPath);
    const cands = spec.startsWith(".")
      ? [path.resolve(dir, spec)]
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
  // returns map absPath -> repo-relative path for everything reachable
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
// A reads every owned file; these rows are the outcome of that read, one per
// file. kind: boot (server/browser boot or conversion pipeline), conversion
// (pipeline spawns without a server), fast (surviving, no heavy call).
// evidence: file:line of the call that does it, direct, through a helper or
// through a spawned script. Mixed files list keep_cases whose in-file calls
// are fast; their heavy cases carry the file-level evidence.
interface Verdict {
  kind: "boot" | "conversion" | "fast";
  evidence: string[];
  keep_cases?: string[];
  trim_heavy_cases?: string[];
}
const VERDICTS: Record<string, Verdict> = {
  [AREA + "/test/acceptance-labels.test.ts"]: {
    kind: "conversion",
    evidence: [AREA + "/test/acceptance-labels.test.ts:43-62 (runBuildSeed spawns scripts/build-seed.ts per case; conversion pipeline spawn)"],
  },
  [AREA + "/test/add-offer-publish.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/add-offer-publish.test.ts:90 (startPublishHub -> helpers/offer-hub.ts:81,89,95 conversion pipeline spawns + startProductionEmDash build/boot)"],
    keep_cases: ["routes without draft_entry and entry_id done is STEP_NOT_DONE", "publish without route_commit done is STEP_NOT_DONE", "the publish mode needs --approved-dist"],
  },
  [AREA + "/test/add-offer-sitemap.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/add-offer-sitemap.test.ts:8 (startPublishHub, same hub conversion+boot)"],
  },
  [AREA + "/test/add-offer.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/add-offer.test.ts:357 (startOfferHub -> conversion pipeline + production boot; :341,431,457,472 same helper)"],
    keep_cases: ["orders writes block types, then the collection, then fields", "hyphenated offer and role give the spring_sale_body_prose slug pair", "the planned offer collection carries seo revisions and drafts supports", "schema and routes modes read block-map.project.json from --composition-maps", "a non-string select option is refused before the first POST", "an image over 20 MB fails before any upload request", "HUB_CHECK_NOT_PASSED when hub-check.json is missing", "HUB_CHECK_NOT_PASSED when hub-check.json has pass false", "HUB_CHECK_NOT_PASSED when the join prep evidence names another offer", "RUNTIME_NOT_EMDASH when deploy.yaml worker.runtime is static", "HUB_CHECK_NOT_PASSED when the two files sit only in the evidence dir, not in the deploy dir"],
  },
  [AREA + "/test/build-seed.test.ts"]: {
    kind: "conversion",
    evidence: [AREA + "/test/build-seed.test.ts:78,136,157 (run(WRITE_PROFILE/...) spawns scripts/write-profile.ts and scripts/build-seed.ts per case)"],
  },
  [AREA + "/test/client-acceptance.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/client-acceptance.test.ts:155,260 (await import \"@playwright/test\"), :237 (startLocalEmDash boot)"],
  },
  [AREA + "/test/content-fix-flow.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/content-fix-flow.test.ts:30 (setupContentFixture -> helpers/content-fixture.ts: spawns write-profile/build-seed/fill-local + startLocalEmDash)"],
  },
  [AREA + "/test/content-update-lock.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/content-update-lock.test.ts:16 (setupContentFixture, same conversion+boot helper)"],
  },
  [AREA + "/test/content-update.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/content-update.test.ts:25 (setupContentFixture, same conversion+boot helper)"],
  },
  [AREA + "/test/crawl-compare.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/crawl-compare.test.ts:61 (spawnSync of write-profile/build-seed/fill-local/crawl-compare pipeline per case; crawl of the booted site)"],
  },
  [AREA + "/test/e2e.spec.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/e2e.spec.ts:1 (import @playwright/test), :192 (startLocalEmDash), :40-42 conversion pipeline spawns per test"],
  },
  [AREA + "/test/end-offer.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/end-offer.test.ts:196,359 (startEndHub -> offer-hub conversion pipeline + production boot)"],
    keep_cases: ["sources are the offer path plus one path per variant", "the disclaimer and privacy routes are kept and never sources", "on_site writes one 301 per source to the path in group offer-end-<slug>", "gone writes one 410 per source with no destination key", "off_site writes one worker table rule per source", "an on_site path that is one of the sources is a loop", "applyOfferEnd without the ads confirmation throws ADS_NOT_CONFIRMED and sends zero requests", "the CLI without --confirm-ads-stopped throws ADS_NOT_CONFIRMED and sends zero requests", "assertAdsConfirmed passes when confirmed", "a bad --target value throws END_TARGET_INVALID", "accepts the three forms", "an unchanged site matches its earlier capture when a different route gets the full script answer", "a changed route still fails the comparison", "a same-origin redirect to 200 reads as 200"],
  },
  [AREA + "/test/export.test.ts"]: {
    kind: "conversion",
    evidence: [AREA + "/test/export.test.ts:111 (run(WRITE_PROFILE) then build-seed/fill-local/export spawns per case)"],
  },
  [AREA + "/test/fill-local.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/fill-local.test.ts:111,171,230 (startLocalEmDash boots; write-profile/build-seed/fill-local spawns per case)"],
  },
  [AREA + "/test/first-boot.test.ts"]: {
    kind: "fast",
    evidence: [],
    trim_heavy_cases: ["lens widget present fails", "cache permanent HIT fails", "draft publication fails when the same URL keeps a cached 404", "sitemap that keeps listing a deleted slug fails", "acceptance draft publication fails when the same URL keeps a cached 404", "acceptance undoes menu and setting writes newest-first when the setting proof fails"],
  },
  [AREA + "/test/import.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/import.test.ts:43-45 (startTarget -> startLocalEmDash boot per case), :126 (startLocalEmDash source boot)"],
  },
  [AREA + "/test/json-ld-route-map.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/json-ld-route-map.test.ts:16 (setupContentFixture conversion+boot)"],
  },
  [AREA + "/test/launch-preflight.test.ts"]: {
    kind: "fast",
    evidence: [],
    // review-B F1/F4 correction: the spawnSync of scripts/write-profile.ts in
    // "conversion failing after a passing preflight leaves deploy.yaml
    // byte-identical" runs against an unfit fixture, so write-profile throws
    // CONVERT_UNFIT inside collectConvertFitFindings before any conversion
    // write — a fast scan-phase refusal, not a conversion. Evidence: the
    // file's 13 land-log cases sum to about 1.2 s with no case at 5 s or
    // more, and the deleted-then-restored AC3 case (21.35 ms in the land
    // log, log line 7090) never ran write-profile at all.
  },
  [AREA + "/test/removal-persistence.test.ts"]: {
    kind: "conversion",
    evidence: [AREA + "/test/removal-persistence.test.ts:62 (run(WRITE_PROFILE) pipeline rerun spawns)"],
  },
  [AREA + "/test/route-buckets.test.ts"]: {
    kind: "conversion",
    evidence: [AREA + "/test/route-buckets.test.ts:103,127,197,246 (run(WRITE_PROFILE/BUILD_SEED) spawns per case)"],
  },
  [AREA + "/test/route-fidelity.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/route-fidelity.test.ts:278 (startLocalEmDash boot)"],
  },
  [AREA + "/test/served-page-proof.test.ts"]: {
    kind: "fast",
    evidence: [],
    trim_heavy_cases: ["prove fails after 10s when the page never changes", "prove fails when new text shows only on a cache-busting query URL"],
  },
  [AREA + "/test/served-rest-routes.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/served-rest-routes.test.ts:47 (write-profile pipeline spawns), :62 (startLocalEmDash boot)"],
  },
  [AREA + "/test/simple-banner.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/simple-banner.test.ts:46 (mintBrowserRuntime browser launch; spine-style browser capture)"],
  },
  [AREA + "/test/spine.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/spine.test.ts:49 (runSpineCli spawns scripts/spine.ts: full conversion + boot + browser stages), :18 (mintBrowserRuntime)"],
  },
  [AREA + "/test/static-parity.test.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/static-parity.test.ts:166 (run(WRITE_PROFILE) conversion pipeline), :304 (startLocalEmDash boot)"],
    keep_cases: ["a static build mixing title forms stops at convert-fit naming the pages"],
  },
  [AREA + "/test/write-profile.test.ts"]: {
    kind: "conversion",
    evidence: [AREA + "/test/write-profile.test.ts:48 (spawnSync of scripts/write-profile.ts per case)"],
  },
  [AREA + "/test/live/cache-proof-live.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/live/cache-proof-live.ts:491 (fillLocal conversion), :492 (startLocalEmDash boot; live deploy runner)"],
  },
  [AREA + "/test/live/fresh-bringup-live.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/live/fresh-bringup-live.ts:443 (startLocalEmDash boot; producePackage conversion; live deploy runner)"],
  },
  [AREA + "/test/live/launch-recovery-live.ts"]: {
    kind: "boot",
    evidence: [AREA + "/test/live/launch-recovery-live.ts:471 (fillLocal conversion), :476 (startLocalEmDash boot; live deploy runner)"],
  },
  [AREA + "/test/route-cli.test.ts"]: {
    kind: "fast",
    evidence: [],
    // the slow first-boot CLI wrapper case is trimmed; the same evidence
    // shape and FIRST_BOOT_SIGNED_IN_LEAK finding run in-process in
    // first-boot.test.ts ("signed-in leak on bad passkey via real
    // openAdminSession").
    trim_heavy_cases: ["route-cli first-boot writes evidence and fails closed on bad credentials"],
  },
  [AREA + "/test/gates/script-execution-base-url.test.ts"]: {
    kind: "fast",
    evidence: [],
    trim_heavy_cases: ["converted gate judges the live loader when the HTML snapshot has no loader asset"],
  },
};
const FAST_NOTE = "no build, boot or browser call found on the read; surviving in-process cases only";


// ---------- plain bun-output parser ----------
// Parses a raw `bun run <lane>` capture (no lane columns): file headers are
// "<path>:" on their own line, case rows are "(pass) <title> [<ms>ms]".
function parseBunLog(logPath: string): { rows: CaseRow[]; headers: Set<string> } {
  const lines = readFileSync(logPath, "utf8").split("\n");
  const rows: CaseRow[] = [];
  const headers = new Set<string>();
  let file = "";
  let failureSummary = false;
  lines.forEach((raw, index) => {
    const text = raw.trim();
    const header = /^(\.claude\/skills\/dev-build-emdash\/test\/\S+\.test\.ts):$/.exec(text);
    if (header !== null) {
      file = header[1] as string;
      headers.add(file);
      failureSummary = false;
      return;
    }
    if (/^\d+ tests? failed:$/.test(text)) failureSummary = true;
    // bun omits the [ms] suffix on cases faster than its display threshold;
    // they count as cases with ms 0.
    const row = /^\((pass|fail)\) (.+?)(?: \[(\d+(?:\.\d+)?)ms\])?$/.exec(text);
    if (row !== null && !failureSummary) rows.push({ file, title: row[2] as string, ms: Number(row[3] ?? 0), lane: logPath, line: index + 1 });
  });
  return { rows, headers };
}

// ---------- counts mode ----------
// review-B F4 / brief criterion 8: derive the report numbers from the
// artifacts. Reads the pre/post nominations, the recorded Playwright timing,
// and plain bun-run captures covering every surviving file, then writes counts.json:
// deleted cases + summed ms, and per reduced file the before/after case
// counts and summed ms.
interface FileTimings { path: string; case_timings: CaseRow[] }
function counts(logPaths: string[]): void {
  const dir = path.dirname(new URL(import.meta.url).pathname);
  const artifact = JSON.parse(readFileSync(path.join(dir, "heavy-cases.json"), "utf8")) as { files: FileTimings[] };
  const postArtifact = JSON.parse(readFileSync(path.join(dir, "heavy-cases-postcut.json"), "utf8")) as { files: FileTimings[] };
  const parsed = logPaths.map((p) => parseBunLog(p));
  const postRows: CaseRow[] = parsed.flatMap((p) => p.rows);
  const postHeaders = new Set<string>(parsed.flatMap((p) => [...p.headers]));
  const runnerRows: CaseRow[] = readFileSync(RUNNER_LOG, "utf8").split("\n").flatMap((line: string, index: number): CaseRow[] => {
    const row: RegExpExecArray | null = /› (\.claude\/skills\/dev-build-emdash\/test\/\S+\.spec\.ts):\d+:\d+ › (.+?) \((\d+(?:\.\d+)?)s\)/.exec(line);
    return row === null ? [] : [{ file: row[1] as string, title: row[2] as string, ms: Number(row[3]) * 1000, lane: RUNNER_LOG, line: index + 1 }];
  });
  const before = new Map(artifact.files.map((f) => [f.path, [...f.case_timings, ...runnerRows.filter((row: CaseRow): boolean => row.file === f.path)]]));
  const postOwned = new Set(postArtifact.files.map((f) => f.path));
  const roundMs = (n: number): number => Math.round(n * 100) / 100;
  let deletedCases = 0;
  let deletedMs = 0;
  const deletedFiles: Array<{ path: string; cases: number; ms: number }> = [];
  const reducedFiles: Array<{ path: string; before_cases: number; before_ms: number; trimmed_cases: number; trimmed_ms: number; after_cases: number; after_ms: number; trimmed_titles: string[]; after_case_times: Array<{ title: string; ms: number; line: number }> }> = [];
  for (const [file, beforeRows] of before) {
    if (!postOwned.has(file)) {
      deletedFiles.push({ path: file, cases: beforeRows.length, ms: roundMs(beforeRows.reduce((sum, r) => sum + r.ms, 0)) });
      deletedCases += beforeRows.length;
      deletedMs += beforeRows.reduce((sum, r) => sum + r.ms, 0);
      continue;
    }
    const afterRows = postRows.filter((r) => r.file === file);
    if (!postHeaders.has(file)) {
      throw new Error(`missing current capture for surviving file: ${file}`);
    }
    const afterTitles = new Map<string, number>();
    for (const r of afterRows) {
      const title: string = r.title.split(" > ").at(-1) as string;
      afterTitles.set(title, (afterTitles.get(title) ?? 0) + 1);
    }
    const trimmed: CaseRow[] = [];
    for (const r of beforeRows) {
      const title: string = r.title.split(" > ").at(-1) as string;
      const left = afterTitles.get(title) ?? 0;
      if (left > 0) afterTitles.set(title, left - 1);
      else trimmed.push(r);
    }
    if (trimmed.length === 0) continue;
    reducedFiles.push({
      path: file,
      before_cases: beforeRows.length,
      before_ms: roundMs(beforeRows.reduce((sum, r) => sum + r.ms, 0)),
      trimmed_cases: trimmed.length,
      trimmed_ms: roundMs(trimmed.reduce((sum, r) => sum + r.ms, 0)),
      after_cases: afterRows.length,
      after_ms: roundMs(afterRows.reduce((sum, r) => sum + r.ms, 0)),
      trimmed_titles: [...new Set(trimmed.map((r) => r.title))],
      after_case_times: afterRows.map((r) => ({ title: r.title, ms: r.ms, line: r.line })),
    });
    deletedCases += trimmed.length;
    deletedMs += trimmed.reduce((sum, r) => sum + r.ms, 0);
  }
  const out = {
    deleted_cases: deletedCases,
    deleted_ms: roundMs(deletedMs),
    time_unit: "milliseconds",
    capture_logs: logPaths,
    supplemental_before_rows: runnerRows,
    note: "before rows are the land-log case_timings plus the separately recorded Playwright runner cases; after captures must cover every surviving file, on-demand files included; compare each file's test names without describe prefixes, which changed when booting suite wrappers were removed; a missing displayed duration contributes zero at the log's display precision",
    deleted_files: deletedFiles,
    reduced_files: reducedFiles,
    unwired_surviving_files: [],
  };
  const outPath = path.join(dir, "counts.json");
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(`wrote ${outPath}: ${String(deletedCases)} deleted cases summing ${String(out.deleted_ms)} ms across ${String(deletedFiles.length)} deleted files and ${String(reducedFiles.length)} reduced files`);
}

// ---------- main ----------

function main(): void {
  const args = process.argv.slice(2);
  if (args[0] === "--validate") {
    validate(args[1] as string, args[2] as string);
    return;
  }
  if (args[0] === "--counts") {
    counts(args.slice(1));
    return;
  }
  const worktree = path.resolve(args[0] ?? process.cwd());
  const modeIndex = args.indexOf("--mode");
  const mode = modeIndex === -1 ? "nominate" : args[modeIndex + 1];

  const log = parseLog(LAND_LOG);

  // per-file total ms per lane (dedupe: serial wins when both ran a file)
  const fileTimes = new Map<string, { ms: number; cases: number; lane: string; lines: string }>();
  const perFileRows = new Map<string, CaseRow[]>();
  for (const row of log.cases) {
    if (!row.file.startsWith(AREA)) continue;
    const arr = perFileRows.get(row.file) ?? [];
    arr.push(row);
    perFileRows.set(row.file, arr);
  }
  for (const [file, rows] of perFileRows) {
    const byLane = new Map<string, CaseRow[]>();
    for (const r of rows) {
      const arr = byLane.get(r.lane) ?? [];
      arr.push(r);
      byLane.set(r.lane, arr);
    }
    // Repeated titles in different suites or parameterized cases are separate executions.
    const picked = byLane.get("test:emdash-conversion:serial") ?? byLane.get("test:emdash-conversion") ?? [];
    let ms = 0;
    let count = 0;
    const lineRefs: number[] = [];
    for (const r of picked) {
      ms += r.ms;
      count += 1;
      lineRefs.push(r.line);
    }
    const lane = (byLane.has("test:emdash-conversion:serial") ? "test:emdash-conversion:serial" : "test:emdash-conversion");
    fileTimes.set(file, { ms, cases: count, lane, lines: lineRefs.join(",") });
  }

  // owned test files present in the worktree
  const owned: string[] = execSync(`git ls-files '${AREA}/test'`, { cwd: worktree, encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.(test\.ts|spec\.ts)$/.test(f) || /\/live\/[\w-]+\.ts$/.test(f));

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

  for (const rel of owned) {
    const abs = path.join(worktree, rel);
    const closure = closureOf(abs, worktree);
    const heavy: Array<{ evidence: string; kind: string }> = [];
    const inOwnedTestOrHelper = (p: string): boolean =>
      /\/test\/(helpers\/)?[\w./-]+$/.test(p) || /\/test\/gates\//.test(p) || /\/test\/unit\//.test(p) || /\/test\/live\//.test(p);
    for (const [closureAbs, closureRel] of closure) {
      // review-B F4: the post-cut scan reads the owned test files and their
      // test-only helpers. Product scripts inside the import closure are the
      // conversion machinery itself; a hit there is not a test booting
      // anything. The nominate mode records every hit for review either way.
      if (mode === "postcut" && !inOwnedTestOrHelper(closureRel) && !closureRel.endsWith(".test.ts") && !closureRel.endsWith(".spec.ts")) continue;
      for (const hit of scanFileHits(closureAbs)) {
        const fpReason = mode === "postcut" ? isFalsePositive(closureRel, hit, hit.text) : null;
        heavy.push({
          evidence: `${closureRel}:${String(hit.line)} (${hit.pattern}: ${hit.text.slice(0, 110)}${fpReason !== null ? " — excluded: " + fpReason : ""})`,
          kind: fpReason !== null ? "scan-excluded" : hit.pattern,
        });
      }
    }
    const times = fileTimes.get(rel);
    const caseTimings: CaseRow[] = perFileRows.get(rel) ?? [];
    const seconds = times === undefined ? null : times.ms / 1000;
    if (times === undefined) uncovered.push(rel);
    const verdict = mode === "postcut" ? { kind: "fast" as const, evidence: [] as string[] } : (VERDICTS[rel] ?? { kind: "fast" as const, evidence: [] });
    const reviewedHeavy = verdict.kind !== "fast";
    files.push({
      path: rel,
      seconds,
      lane_seconds_source:
        times === undefined
          ? "uncovered: no case rows in the land log first leg"
          : `${path.relative(REPO_MAIN, LAND_LOG)} lines ${times.lines} (lane ${times.lane}, ${String(times.cases)} cases)`,
      verdict: mode === "postcut"
        ? (heavy.filter((h) => h.kind !== "scan-excluded").length === 0 ? "fast-postcut" : "heavy-scan-hit")
        : verdict.kind,
      heavy: mode === "postcut"
        ? heavy.filter((h) => h.kind !== "scan-excluded")
        : reviewedHeavy
          ? verdict.evidence.map((e) => ({ evidence: e, kind: verdict.kind }))
          : (verdict.trim_heavy_cases ?? []).length > 0
            ? (verdict.trim_heavy_cases ?? []).map((t) => ({ evidence: `${rel} (case at 5 s or more in the land log: ${t})`, kind: "slow" }))
            : [],
      keep_cases: verdict.keep_cases ?? [],
      case_timings: caseTimings,
      slow_cases: caseTimings.filter((row: CaseRow): boolean => row.ms >= 5000),
      note: verdict.kind === "fast" && (verdict.trim_heavy_cases ?? []).length === 0 ? FAST_NOTE : undefined,
      scan_hits_unreviewed: heavy.filter((h) => h.kind !== "scan-excluded").length,
      scan_hits_excluded: mode === "postcut" ? heavy.filter((h) => h.kind === "scan-excluded") : undefined,
      fast_over_5s: !reviewedHeavy && caseTimings.some((row: CaseRow): boolean => row.ms >= 5000),
    });
  }

  const runnerTimes: Record<string, { seconds: number | null; source: string }> = {
    "test:emdash-conversion": {
      seconds: log.doneIn["test:emdash-conversion"] ?? null,
      source: log.doneIn["test:emdash-conversion"] !== undefined ? `${path.relative(REPO_MAIN, LAND_LOG)} "Done in ${String(log.doneIn["test:emdash-conversion"])}s"` : "no Done in line in the log",
    },
    "test:emdash-conversion:serial": {
      seconds: log.ranLines.find((r) => r.lane === "test:emdash-conversion:serial")?.seconds ?? null,
      source: `${path.relative(REPO_MAIN, LAND_LOG)} line ${String(log.ranLines.find((r) => r.lane === "test:emdash-conversion:serial")?.line ?? "?")} Ran-line bun wall time (the lane failed its first leg, so no Done in line exists)`,
    },
    "spine:emdash": { seconds: null, source: "timed live once through akrogon run-check (spine runs inside a bun case; no log line measures the runner itself) - see report.md" },
    "test:e2e:emdash-conversion": { seconds: null, source: "timed live once through akrogon run-check (the Playwright lane runs nothing in verify) - see report.md" },
  };

  const out = {
    land_log: {
      run: LAND_RUN,
      sha: LAND_SHA,
      log: path.relative(REPO_MAIN, LAND_LOG),
      note: "Latest scope:merge run before the leaf base with a full first-leg log (D1); 53 owned Bun test files have executions; paths without land timings are listed separately",
    },
    mode,
    runner_times: runnerTimes,
    files: files.sort((a, b) => a.path.localeCompare(b.path)),
    uncovered_for_time: uncovered.sort(),
  };
  const outName = mode === "postcut" ? "heavy-cases-postcut.json" : "heavy-cases.json";
  const outPath = path.join(path.dirname(new URL(import.meta.url).pathname), outName);
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(`wrote ${outPath}: ${String(files.length)} files, ${String(files.filter((f) => f.heavy.length > 0).length)} with heavy hits, ${String(uncovered.length)} uncovered for time`);
}

function validate(jsonPath: string, worktree: string): void {
  const wt = path.resolve(worktree);
  const doc = JSON.parse(readFileSync(jsonPath, "utf8")) as {
    files: Array<{ path: string; heavy: Array<{ evidence: string }> }>;
  };
  const tracked = new Set(execSync("git ls-files", { cwd: wt, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).split("\n"));
  const problems: string[] = [];
  for (const f of doc.files) {
    if (!tracked.has(f.path)) problems.push(`untracked path listed: ${f.path}`);
    // review-B F4: the excluded scan hits are evidence too; their file:line
    // citations must resolve in the tree the artifact nominates, or the
    // exclusion table drifted from the code it claims to describe.
    const evidenceEntries = [...f.heavy, ...((f as { scan_hits_excluded?: Array<{ evidence: string; kind: string }> }).scan_hits_excluded ?? [])];
    for (const h of evidenceEntries) {
      const kind = (h as { kind?: string }).kind ?? "boot";
      const m = /^([^:]+):(\d+)/.exec(h.evidence);
      if (m === null) {
        if (kind !== "slow") problems.push(`unparseable evidence in ${f.path}: ${h.evidence.slice(0, 80)}`);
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
