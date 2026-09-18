#!/usr/bin/env bun
// Composed end-to-end + old-chain replay fixtures (brief 4).
// Every git mutation happens in os.tmpdir() repos via setupPair; never the live worktree.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { WORKTREE_ROOT, blueprintMd, cleanupPair, diffTrees, dormantFm, git, gitTry, haltOf, mergeHeadOf, outcomeOf, reportOf, runRunner, schemaYaml, setupPair, skillMd, snapshotTree, stateMd, writeFile } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error("FAIL: " + message); }
  passed += 1;
};

const NL = String.fromCharCode(10);
const OLD_SKILL = "dev-old-skill";
const NEW_SKILL = "dev-new-skill";
const OLD_PATH = ".claude/skills/" + OLD_SKILL + "/SKILL.md";
const NEW_PATH = ".claude/skills/" + NEW_SKILL + "/SKILL.md";
const BLUEPRINT = ".claude/workspaces/testpkg/blueprints/test-bp.md";
const PROTECTED_ROOTS: readonly string[] = ["package.json", "bun.lock", "tsconfig.hooks.json", "tsconfig.skills.json", "tsconfig.tests.json"];
const LOG_REL = ".spec/administration/logs/admin-factory-update";

const parentsOfHead = (dir: string): string[] => git(dir, ["rev-list", "--parents", "-n", "1", "HEAD"]).split(" ");
const countRange = (dir: string, pre: string): number => Number(git(dir, ["rev-list", "--count", "--first-parent", pre + "..HEAD"]).trim());
const specSnapshot = (dir: string): Record<string, string> => snapshotTree(path.join(dir, ".spec"));
const listLogMd = (dir: string): string[] => {
  const abs = path.join(dir, LOG_REL);
  if (!existsSync(abs)) return [];
  return readdirSync(abs).filter((n) => n.endsWith(".md")).sort();
};
const readLive = (rel: string): string => readFileSync(path.join(WORKTREE_ROOT, rel), "utf8");

// --- Minimal old (pre-consolidation) tree, fixture-authored (N3). Never read from git history.
const oldSkillMd = (name: string): string => ["---", "name: " + name, "description: Old pre-consolidation stub for replay testing.", "lane: script", "argument-kind: positional", "---", "", "# " + name + " (old)", "", "Old chain stub body.", ""].join(NL);
const oldScriptStub = (name: string): string => "#!/usr/bin/env bun" + NL + "// Old " + name + " stub pre-consolidation." + NL + "console.log(\"old stub\");" + NL;
const OLD_ONLY_FILES: Record<string, string> = {
  ".claude/skills/admin-pre-update-check/SKILL.md": oldSkillMd("admin-pre-update-check"),
  ".claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts": oldScriptStub("run-risk-scan"),
  ".claude/skills/admin-fetchmerge/SKILL.md": oldSkillMd("admin-fetchmerge"),
  ".claude/skills/admin-schema-sync/scripts/run-version-check.ts": oldScriptStub("run-version-check"),
  ".claude/skills/admin-schema-sync/scripts/run-producer-gate.ts": oldScriptStub("run-producer-gate"),
  ".claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts": oldScriptStub("analyze-schema-versions"),
  ".claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts": oldScriptStub("run-reconcile"),
};
const OVERLAPPING_OLD: Record<string, string> = {
  ".claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts": oldScriptStub("run-root-artifact-merge"),
  ".claude/skills/admin-schema-sync/SKILL.md": oldSkillMd("admin-schema-sync"),
  ".claude/skills/admin-apply-framework-update/SKILL.md": oldSkillMd("admin-apply-framework-update"),
  ".claude/skills/admin-factory-update/SKILL.md": oldSkillMd("admin-factory-update"),
  ".claude/skills/admin-factory-update/scripts/run-delta-scan.ts": oldScriptStub("run-delta-scan"),
};
const OVERLAPPING_RELS = Object.keys(OVERLAPPING_OLD);

// Framework overlays for replay: base holds the old tree, update restores the new tree.
const oldTreeBase = (): Record<string, string> => ({ ...OLD_ONLY_FILES, ...OVERLAPPING_OLD });
const oldTreeUpdate = (): Record<string, string | null> => {
  const out: Record<string, string | null> = {};
  for (const rel of Object.keys(OLD_ONLY_FILES)) out[rel] = null;
  for (const rel of OVERLAPPING_RELS) out[rel] = readLive(rel);
  return out;
};

// --- 1+2. Clean update + already-current repeat ---
const withUpstreamDescription = (): string => JSON.stringify({ name: "fixture-framework", private: true, description: "upstream description", dependencies: { "js-yaml": "4.1.1", typescript: "5.9.3", ajv: "8.20.0" } }, null, 2) + NL;
{
  const p = setupPair({
    frameworkBase: {
      [OLD_PATH]: skillMd(OLD_SKILL),
      [BLUEPRINT]: blueprintMd([{ name: "discovery", skill: OLD_SKILL }, { name: "build", skill: "dev-other" }]),
    },
    frameworkUpdate: {
      [OLD_PATH]: null,
      [NEW_PATH]: skillMd(NEW_SKILL),
      [BLUEPRINT]: blueprintMd([{ name: "discovery", skill: NEW_SKILL }, { name: "build", skill: "dev-other" }]),
      ["package.json"]: withUpstreamDescription(),
    },
    consumerWorkspaces: [{
      name: "website",
      content: stateMd(dormantFm({}), "## Progress" + NL + NL + "Owner: " + OLD_SKILL + " drove discovery." + NL + NL + "## Remaining Phases" + NL + NL + "| Phase | Notes |" + NL + "|-------|-------|" + NL + "| build |  |" + NL),
    }],
  });
  const r = runRunner(p.consumerDir, []);
  assert(r.exitCode === 0, "clean composed run exits 0, got " + r.exitCode + ": " + r.stderr.slice(0, 400));
  assert(outcomeOf(r) === "done", "clean composed run completes");
  const parents = parentsOfHead(p.consumerDir);
  assert(parents[1] === p.pre && parents[2] === (p.releaseSha as string).toLowerCase(), "clean merge parents are pre and upstream");
  assert(countRange(p.consumerDir, p.pre) === 1, "clean update creates exactly one merge commit");
  const rep = reportOf(r);
  const reportRel = String(rep["report_path"]);
  const pre12 = p.pre.slice(0, 12).toLowerCase();
  const up12 = (p.releaseSha as string).slice(0, 12).toLowerCase();
  const datePart = reportRel.split("/").pop()!.slice(0, 10);
  assert(reportRel === "/.spec/administration/logs/admin-factory-update/" + datePart + "-" + pre12 + "-" + up12 + ".md", "report lands at the canonical identity path");
  assert(existsSync(path.join(p.consumerDir, reportRel)), "report file exists");
  assert(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(datePart), "report date is YYYY-MM-DD");
  const logs = listLogMd(p.consumerDir);
  const reconcileLogs = logs.filter((n) => n.includes("-reconcile-"));
  const mainReports = logs.filter((n) => !n.includes("-reconcile-"));
  assert(mainReports.length === 1, "exactly one main report, got " + logs.join(","));
  assert(reconcileLogs.length === 1, "exactly one -reconcile- log, got " + logs.join(","));
  assert(reconcileLogs[0].includes(pre12) && reconcileLogs[0].includes(up12), "reconcile log carries the pre/upstream identity");
  const logPath = String(rep["log_path"]);
  assert(logPath.includes("-reconcile-"), "report JSON names the reconcile log");
  assert(existsSync(path.join(p.consumerDir, logPath)), "reconcile log file exists");
  const manifest = JSON.parse(readFileSync(path.join(p.consumerDir, "package.json"), "utf8")) as Record<string, unknown>;
  assert(manifest["name"] === "fixture-consumer", "protected package.json preserves the consumer name");
  assert(manifest["description"] === "upstream description", "protected package.json takes the upstream addition");
  assert((manifest["dependencies"] as Record<string, string>)["js-yaml"] === "4.1.1", "protected dependencies stay upstream");
  assert(existsSync(path.join(p.consumerDir, "bun.lock")), "bun.lock exists after regen");
  assert(readFileSync(path.join(p.consumerDir, "bun.lock"), "utf8").includes("js-yaml"), "regenerated bun.lock resolves deps");
  assert(existsSync(path.join(p.consumerDir, NEW_PATH)), "merged tree carries the renamed skill");
  assert(!existsSync(path.join(p.consumerDir, OLD_PATH)), "merged tree drops the old skill path");
  // Already-current repeat: noop, no new commit, no new report.
  const headAfterFirst = git(p.consumerDir, ["rev-parse", "HEAD"]);
  const logsAfterFirst = listLogMd(p.consumerDir);
  const r2 = runRunner(p.consumerDir, []);
  assert(r2.exitCode === 0, "repeat run exits 0");
  assert(outcomeOf(r2) === "noop", "second run is a noop");
  assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === headAfterFirst, "noop commits nothing");
  assert(JSON.stringify(listLogMd(p.consumerDir)) === JSON.stringify(logsAfterFirst), "noop writes no new report");
  cleanupPair(p);
}

// --- 3. Inherited issues/ tree stays byte-identical; upstream issues/ never lands ---
{
  const p = setupPair({
    frameworkBase: { ["issues/inherited-from-main.md"]: "# Inherited" + NL + NL + "From an earlier main merge." + NL },
    frameworkUpdate: { ["issues/upstream-new.md"]: "# Upstream issue." + NL },
  });
  const before = snapshotTree(path.join(p.consumerDir, "issues"));
  assert(Object.keys(before).length === 3, "consumer starts with three tracked issues files");
  const r = runRunner(p.consumerDir, []);
  assert(r.exitCode === 0, "inherited-issues run exits 0, got " + r.exitCode + ": " + r.stderr.slice(0, 300));
  assert(outcomeOf(r) === "done", "inherited-issues run completes");
  const after = snapshotTree(path.join(p.consumerDir, "issues"));
  assert(diffTrees(before, after).length === 0, "issues tree is byte-identical: " + diffTrees(before, after).join(","));
  assert(!existsSync(path.join(p.consumerDir, "issues/upstream-new.md")), "upstream issues addition never lands");
  cleanupPair(p);
}

// --- 4. Schema decline: unbumped halt, declined rerun still halts, abort restores ---
{
  const WIDGET = ".claude/schemas/widget.yaml";
  const p = setupPair({
    frameworkBase: {
      [WIDGET]: schemaYaml("1.0.0", "original"),
      [OLD_PATH]: skillMd(OLD_SKILL),
      [BLUEPRINT]: blueprintMd([{ name: "discovery", skill: OLD_SKILL }, { name: "build", skill: "dev-other" }]),
    },
    frameworkUpdate: {
      [WIDGET]: schemaYaml("1.0.0", "changed"),
      [OLD_PATH]: null,
      [NEW_PATH]: skillMd(NEW_SKILL),
    },
    consumerWorkspaces: [{
      name: "website",
      content: stateMd(dormantFm({}), "## Progress" + NL + NL + "Owner: " + OLD_SKILL + " drove discovery." + NL),
    }],
  });
  const specBefore = specSnapshot(p.consumerDir);
  const r = runRunner(p.consumerDir, []);
  assert(r.exitCode === 2, "unbumped run exits 2");
  assert(haltOf(r).key === "unbumped-schema", "first halt is unbumped-schema");
  assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === p.pre, "decline path commits nothing");
  assert(mergeHeadOf(p.consumerDir) === (p.releaseSha as string).toLowerCase(), "decline path leaves a paused merge");
  assert(diffTrees(specBefore, specSnapshot(p.consumerDir)).length === 0, "unbumped halt writes no runtime state");
  // Decline: rerun without the flag still halts (paused-merge binding asks for flags or abort).
  const specBefore2 = specSnapshot(p.consumerDir);
  const r2 = runRunner(p.consumerDir, []);
  assert(r2.exitCode === 2, "declined rerun still exits 2");
  const h2 = haltOf(r2);
  assert(h2.key === "paused-merge", "declined rerun halts paused-merge for binding");
  assert(h2.recovery.includes("git merge --abort"), "paused-merge recovery prints git merge --abort");
  assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === p.pre, "declined rerun commits nothing");
  assert(mergeHeadOf(p.consumerDir) === (p.releaseSha as string).toLowerCase(), "declined rerun keeps the paused merge");
  assert(diffTrees(specBefore2, specSnapshot(p.consumerDir)).length === 0, "declined rerun writes no runtime state");
  git(p.consumerDir, ["merge", "--abort"]);
  assert(mergeHeadOf(p.consumerDir) === null, "abort clears the paused merge");
  assert(git(p.consumerDir, ["status", "--porcelain"]) === "", "abort leaves a clean tree");
  assert(diffTrees(specBefore, specSnapshot(p.consumerDir)).length === 0, "abort keeps spec bytes identical");
  cleanupPair(p);
}

// --- 5. Live workspace + stale ref: reconcile-blocked, no write, spec bytes identical ---
{
  const p = setupPair({
    frameworkBase: {
      [OLD_PATH]: skillMd(OLD_SKILL),
      [BLUEPRINT]: blueprintMd([{ name: "discovery", skill: OLD_SKILL }, { name: "build", skill: "dev-other" }]),
    },
    frameworkUpdate: { [OLD_PATH]: null, [NEW_PATH]: skillMd(NEW_SKILL) },
    consumerWorkspaces: [{
      name: "website",
      content: stateMd(dormantFm({ workflow_state: "phase_active" }), "## Progress" + NL + NL + "Owner: " + OLD_SKILL + " is mid-flight." + NL),
    }],
  });
  const specBefore = specSnapshot(p.consumerDir);
  const r = runRunner(p.consumerDir, []);
  assert(r.exitCode === 2, "live run exits 2");
  const h = haltOf(r);
  assert(h.key === "reconcile-blocked", "live + stale halts reconcile-blocked");
  assert(h.recovery.includes("git merge --abort"), "reconcile-blocked recovery prints git merge --abort");
  assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === p.pre, "blocked run commits nothing");
  assert(mergeHeadOf(p.consumerDir) === (p.releaseSha as string).toLowerCase(), "blocked run leaves a paused merge");
  assert(diffTrees(specBefore, specSnapshot(p.consumerDir)).length === 0, "blocked run leaves spec bytes identical");
  cleanupPair(p);
}

// --- Old-chain replay helpers (commands embedded verbatim per N3) ---
type ForwardRun = { exitCode: number; stdout: string; stderr: string; json: unknown };
const runForward = (consumerDir: string, pre: string, upstream: string): ForwardRun => {
  // Old fetchmerge step 2.6 verbatim:
  //   bun .claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts "$pre_merge_sha" "$upstream_sha"
  const result = spawnSync("bun", [".claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts", pre, upstream], { cwd: consumerDir, encoding: "utf8", timeout: 120000 });
  if (result.error !== undefined) throw new Error("forward spawn failed: " + result.error.message);
  let json: unknown = null;
  try { json = JSON.parse(String(result.stdout).trim()) as unknown; } catch { json = null; }
  return { exitCode: result.status === null ? 1 : result.status, stdout: String(result.stdout ?? ""), stderr: String(result.stderr ?? ""), json };
};
const runDeltaScan = (consumerDir: string, pre: string, post: string): { exitCode: number; stdout: string } => {
  // Old factory-update step 4 verbatim (runs AFTER the old commit):
  //   bun .claude/skills/admin-factory-update/scripts/run-delta-scan.ts "$pre_merge_sha" "$post_merge_sha"
  const result = spawnSync("bun", [".claude/skills/admin-factory-update/scripts/run-delta-scan.ts", pre, post], { cwd: consumerDir, encoding: "utf8", timeout: 120000 });
  if (result.error !== undefined) throw new Error("delta-scan spawn failed: " + result.error.message);
  return { exitCode: result.status === null ? 1 : result.status, stdout: String(result.stdout ?? "") };
};
// Old fetchmerge steps 2.1-2.7 verbatim up to the forward (ancestor + recheck + merge + partition).
const replayMergeToForward = (consumerDir: string): { pre: string; upstream: string; resolved: string[] } => {
  //   pre_merge_sha=$(git rev-parse HEAD)
  const pre = git(consumerDir, ["rev-parse", "HEAD"]);
  //   git fetch tamdomasource
  git(consumerDir, ["fetch", "tamdomasource"]);
  //   upstream_sha=$(git rev-parse tamdomasource/release)
  const upstream = git(consumerDir, ["rev-parse", "tamdomasource/release"]);
  //   If upstream_sha is already an ancestor of HEAD, report "already up to date"
  const ancestor = gitTry(consumerDir, ["merge-base", "--is-ancestor", upstream, "HEAD"]);
  if (ancestor.ok) throw new Error("replay expected a behind consumer, got already-up-to-date");
  //   current_sha=$(git rev-parse HEAD) and halt if it differs from pre_merge_sha
  const current = git(consumerDir, ["rev-parse", "HEAD"]);
  if (current !== pre) throw new Error("replay current_sha differs from pre_merge_sha");
  //   git merge "$upstream_sha" --allow-unrelated-histories -X theirs --no-commit --no-ff
  const merged = gitTry(consumerDir, ["merge", upstream, "--allow-unrelated-histories", "-X", "theirs", "--no-commit", "--no-ff"]);
  const mergeHead = mergeHeadOf(consumerDir);
  if (mergeHead === null) throw new Error("replay merge started no paused merge: " + merged.stderr.slice(0, 500));
  //   Partition every path from git diff --name-only --diff-filter=U
  const unmerged = git(consumerDir, ["diff", "--name-only", "--diff-filter=U"]).split(NL).map((l) => l.trim()).filter((l) => l.length > 0);
  const resolved: string[] = [];
  for (const rel of unmerged) {
    if (rel.startsWith(".spec/") || rel.startsWith("issues/")) {
      //   .spec/** and issues/**: git checkout --ours -- <path>
      git(consumerDir, ["checkout", "--ours", "--", rel]);
      resolved.push(rel);
    } else if ((PROTECTED_ROOTS as readonly string[]).includes(rel)) {
      //   package.json, bun.lock, tsconfig.*: do not check out either side; the connector owns these paths.
      continue;
    } else {
      //   every other conflicted path: git checkout --theirs -- <path>
      git(consumerDir, ["checkout", "--theirs", "--", rel]);
      resolved.push(rel);
    }
  }
  //   Stage only the resolved non-protected conflicts at this point.
  if (resolved.length > 0) git(consumerDir, ["add", "--", ...resolved]);
  return { pre, upstream, resolved };
};
const replayStageAndCommit = (consumerDir: string, resolved: string[]): void => {
  //   Stage all resolved conflicts and all five protected paths.
  const toAdd = [...resolved];
  for (const root of PROTECTED_ROOTS) {
    if (existsSync(path.join(consumerDir, root))) toAdd.push(root);
  }
  if (toAdd.length > 0) git(consumerDir, ["add", "--", ...[...new Set(toAdd)].sort()]);
  //   Verify git diff --name-only --diff-filter=U is empty, then create exactly one merge commit with git commit --no-edit.
  const remaining = git(consumerDir, ["diff", "--name-only", "--diff-filter=U"]).trim();
  if (remaining.length !== 0) throw new Error("replay left unmerged paths: " + remaining.slice(0, 300));
  git(consumerDir, ["commit", "--no-edit"]);
};
const assertForwardContract = (consumerDir: string, rel: string): void => {
  const body = readFileSync(path.join(consumerDir, rel), "utf8");
  const fmEnd = body.indexOf("---", 3);
  const frontmatter = body.slice(0, fmEnd);
  assert(frontmatter.includes("forward_to: admin-factory-update"), rel + " frontmatter carries forward_to");
  assert(body.includes("already ran inside the merge step") && body.includes("exit 0"), rel + " step is a no-op print");
};

// --- 6. Replay A (happy path): old chain completes with one commit + one report ---
{
  const p = setupPair({ frameworkBase: oldTreeBase(), frameworkUpdate: oldTreeUpdate() });
  assert(existsSync(path.join(p.consumerDir, ".claude/skills/admin-pre-update-check/SKILL.md")), "replay consumer holds the old skill tree");
  assert(existsSync(path.join(p.consumerDir, ".claude/skills/admin-fetchmerge/SKILL.md")), "replay consumer holds old fetchmerge");
  // Old factory-update step 1 verbatim: pre_merge_sha=$(git rev-parse HEAD) (covered inside the fetchmerge replay below).
  const { pre, upstream, resolved } = replayMergeToForward(p.consumerDir);
  const fwd = runForward(p.consumerDir, pre, upstream);
  assert(fwd.exitCode === 0, "happy-path forward exits 0, got " + fwd.exitCode + ": " + (fwd.stderr + fwd.stdout).slice(0, 500));
  replayStageAndCommit(p.consumerDir, resolved);
  // Old factory-update step 3 verbatim: post_merge_sha=$(git rev-parse HEAD)
  const post = git(p.consumerDir, ["rev-parse", "HEAD"]);
  const scan = runDeltaScan(p.consumerDir, pre, post);
  assert(scan.exitCode === 0, "post-commit delta-scan forward exits 0");
  assert((JSON.parse(scan.stdout) as { structural?: boolean }).structural === true, "post-commit delta scan reports the structural consolidation");
  // Old schema-sync + apply invocations: the merged SKILL.md forwards (assert the forward contract).
  assertForwardContract(p.consumerDir, ".claude/skills/admin-schema-sync/SKILL.md");
  assertForwardContract(p.consumerDir, ".claude/skills/admin-apply-framework-update/SKILL.md");
  const parents = parentsOfHead(p.consumerDir);
  assert(parents[1] === pre.toLowerCase() && parents[2] === upstream.toLowerCase(), "replay merge parents are pre and upstream");
  assert(countRange(p.consumerDir, pre) === 1, "replay creates exactly one commit");
  const logs = listLogMd(p.consumerDir);
  assert(logs.filter((n) => !n.includes("-reconcile-")).length === 1, "replay writes one report");
  assert(logs.filter((n) => n.includes("-reconcile-")).length === 1, "replay writes one reconcile log");
  assert(!existsSync(path.join(p.consumerDir, ".claude/skills/admin-pre-update-check/SKILL.md")), "replay drops the old pre-update-check skill");
  assert(!existsSync(path.join(p.consumerDir, ".claude/skills/admin-fetchmerge/SKILL.md")), "replay drops the old fetchmerge skill");
  assert(existsSync(path.join(p.consumerDir, ".claude/skills/admin-factory-update/scripts/run-factory-update.ts")), "replay lands the new identity");
  cleanupPair(p);
}

// --- 7. Replay B (schema decline): forward halts before the old commit ---
{
  const WIDGET = ".claude/schemas/widget.yaml";
  const base = { ...oldTreeBase(), [WIDGET]: schemaYaml("1.0.0", "original") };
  const update = { ...oldTreeUpdate(), [WIDGET]: schemaYaml("1.0.0", "changed") };
  const p = setupPair({ frameworkBase: base, frameworkUpdate: update });
  const specBefore = specSnapshot(p.consumerDir);
  const { pre, upstream } = replayMergeToForward(p.consumerDir);
  const fwd = runForward(p.consumerDir, pre, upstream);
  assert(fwd.exitCode === 2, "schema-decline forward exits 2, got " + fwd.exitCode);
  assert((fwd.json as { halt?: { key?: string } } | null)?.halt?.key === "unbumped-schema", "schema-decline forward halts unbumped-schema");
  assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === pre, "schema-decline replay commits nothing");
  assert(mergeHeadOf(p.consumerDir) === upstream.toLowerCase(), "schema-decline replay leaves the merge paused");
  assert(diffTrees(specBefore, specSnapshot(p.consumerDir)).length === 0, "schema-decline replay writes no runtime state");
  assert(listLogMd(p.consumerDir).length === 0, "halting replay leaves no report or log");
  cleanupPair(p);
}

// --- 8. Replay C (live workspace): forward halts before the old commit ---
{
  const base = { ...oldTreeBase(), [OLD_PATH]: skillMd(OLD_SKILL), [BLUEPRINT]: blueprintMd([{ name: "discovery", skill: OLD_SKILL }, { name: "build", skill: "dev-other" }]) };
  const update = { ...oldTreeUpdate(), [OLD_PATH]: null, [NEW_PATH]: skillMd(NEW_SKILL) };
  const p = setupPair({
    frameworkBase: base,
    frameworkUpdate: update,
    consumerWorkspaces: [{
      name: "website",
      content: stateMd(dormantFm({ workflow_state: "phase_active" }), "## Progress" + NL + NL + "Owner: " + OLD_SKILL + " is mid-flight." + NL),
    }],
  });
  const specBefore = specSnapshot(p.consumerDir);
  const { pre, upstream } = replayMergeToForward(p.consumerDir);
  const fwd = runForward(p.consumerDir, pre, upstream);
  assert(fwd.exitCode === 2, "live-workspace forward exits 2, got " + fwd.exitCode);
  assert((fwd.json as { halt?: { key?: string } } | null)?.halt?.key === "reconcile-blocked", "live-workspace forward halts reconcile-blocked");
  assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === pre, "live replay commits nothing");
  assert(mergeHeadOf(p.consumerDir) === upstream.toLowerCase(), "live replay leaves the merge paused");
  assert(diffTrees(specBefore, specSnapshot(p.consumerDir)).length === 0, "live replay writes no runtime state");
  assert(listLogMd(p.consumerDir).length === 0, "halting replay leaves no report or log");
  cleanupPair(p);
}

// --- 9. committed-report-failed rerun writes only the missing report ---
{
  const p = setupPair({});
  const logDir = path.join(p.consumerDir, LOG_REL);
  mkdirSync(path.dirname(logDir), { recursive: true });
  writeFile(p.consumerDir, LOG_REL, "not a directory" + NL);
  const r = runRunner(p.consumerDir, []);
  assert(r.exitCode === 3, "report failure exits 3, got " + r.exitCode + ": " + r.stderr.slice(0, 300));
  assert(outcomeOf(r) === "committed-report-failed", "post-commit failure reports committed-report-failed");
  const mergedHead = git(p.consumerDir, ["rev-parse", "HEAD"]);
  assert(mergedHead !== p.pre, "report failure happens after the commit");
  assert(countRange(p.consumerDir, p.pre) === 1, "failed-report path holds exactly one merge commit");
  const parents = parentsOfHead(p.consumerDir);
  assert(parents[1] === p.pre && parents[2] === (p.releaseSha as string).toLowerCase(), "failed-report commit is the pre/upstream merge");
  assert(mergeHeadOf(p.consumerDir) === null, "committed merge clears MERGE_HEAD");
  rmSync(logDir);
  mkdirSync(logDir, { recursive: true });
  const r2 = runRunner(p.consumerDir, []);
  assert(r2.exitCode === 0, "report-only rerun exits 0, got " + r2.exitCode + ": " + r2.stderr.slice(0, 400));
  assert(outcomeOf(r2) === "done", "report-only rerun completes");
  assert(reportOf(r2)["mode"] === "report-only", "rerun reports report-only mode");
  assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === mergedHead, "report-only rerun adds no second commit");
  assert(countRange(p.consumerDir, p.pre) === 1, "rerun still holds exactly one merge commit");
  assert(existsSync(path.join(p.consumerDir, String(reportOf(r2)["report_path"]))), "rerun writes the missing report");
  cleanupPair(p);
}

console.log("admin-factory-update composed fixtures: " + passed + " assertions passed");
