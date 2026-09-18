#!/usr/bin/env bun
// Single entry for framework updates. One program with typed halts.
// Stages 1-7 implement the design entry contract. All git uses explicit cwd.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runRiskScan, type RiskScanResult } from "./risk-scan";
import { runRootArtifactMerge } from "./root-artifact-merge";
import { classifyDelta } from "./delta-scan";
import { formatKnownError, isKnownGateError, runVersionCheck } from "./schema-version-check";
import type { SchemaChange } from "./analyze-schema-versions";
import { applyReconciliationPlan, finalizeReconcileLog, planLegacyMigration, planReconciliation, type LegacyMigrationPlan, type ReconcileBuckets, type ReconcileHandoff, type ReconcilePlan } from "./reconcile";
type Outcome = "done" | "noop" | "halt" | "committed-report-failed";
type HaltKind = "answerable" | "blocked" | "failed" | "resume";
type Halt = { kind: HaltKind; key: string; evidence: Record<string, unknown>; recovery: string };
type Result = { stage: string; outcome: Outcome; halt?: Halt; report?: Record<string, unknown> };
type Args = {
  check: boolean;
  resumePausedMerge: boolean;
  confirmAtRisk: string | null;
  confirmUnbumped: string | null;
  confirmMinor: string | null;
  majorDecisions: string | null;
  origin: string | null;
  noOrigin: boolean;
};
const PROTECTED_ROOTS: readonly string[] = [
  "package.json",
  "bun.lock",
  "tsconfig.hooks.json",
  "tsconfig.skills.json",
  "tsconfig.tests.json",
];
const CANONICAL_HTTPS = "https://github.com/Tamdoma/tamdoma-framework";
const CANONICAL_SSH = "git@github.com:Tamdoma/tamdoma-framework";
const CANONICAL_ADD_URL = "https://github.com/Tamdoma/tamdoma-framework.git";
const PUSH_BLOCK = "no_push://tamdomasource";
const NL = String.fromCharCode(10);
class RunnerError extends Error {
  constructor(readonly detail: Record<string, unknown>) {
    super("factory-update error");
    this.name = "RunnerError";
  }
}
class HaltSignal extends Error {
  constructor(readonly result: Result) {
    super("halt");
    this.name = "HaltSignal";
  }
}
type GitFailure = Error & { status?: number | null; stdout?: string | Uint8Array | null; stderr?: string | Uint8Array | null };
const git = (args: readonly string[]): string => {
  try {
    return execFileSync("git", [...args], { cwd: process.cwd(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    const failure = error as GitFailure;
    throw new RunnerError({
      error: "GitCommandError",
      argv: [...args],
      status: failure.status ?? null,
      stdout: failure.stdout?.toString() ?? "",
      stderr: failure.stderr?.toString() ?? "",
    });
  }
};
const tryGit = (args: readonly string[]): { ok: boolean; stdout: string; stderr: string; status: number | null } => {
  try {
    const stdout = execFileSync("git", [...args], { cwd: process.cwd(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { ok: true, stdout, stderr: "", status: 0 };
  } catch (error) {
    const failure = error as GitFailure;
    return { ok: false, stdout: failure.stdout?.toString() ?? "", stderr: failure.stderr?.toString() ?? "", status: failure.status ?? null };
  }
};
const parseArgs = (argv: readonly string[]): Args => {
  const args: Args = { check: false, resumePausedMerge: false, confirmAtRisk: null, confirmUnbumped: null, confirmMinor: null, majorDecisions: null, origin: null, noOrigin: false };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--check") args.check = true;
    else if (token === "--resume-paused-merge") args.resumePausedMerge = true;
    else if (token === "--no-origin") args.noOrigin = true;
    else if (token === "--confirm-at-risk") {
      const value = argv[i + 1];
      if (value === undefined) throw new RunnerError({ error: "UsageError", message: "--confirm-at-risk requires pair" });
      args.confirmAtRisk = value;
      i++;
    } else if (token === "--confirm-unbumped") {
      const value = argv[i + 1];
      if (value === undefined) throw new RunnerError({ error: "UsageError", message: "--confirm-unbumped requires pair" });
      args.confirmUnbumped = value;
      i++;
    } else if (token === "--confirm-minor") {
      const value = argv[i + 1];
      if (value === undefined) throw new RunnerError({ error: "UsageError", message: "--confirm-minor requires pair" });
      args.confirmMinor = value;
      i++;
    } else if (token === "--major-decisions") {
      const value = argv[i + 1];
      if (value === undefined) throw new RunnerError({ error: "UsageError", message: "--major-decisions requires path" });
      args.majorDecisions = value;
      i++;
    } else if (token === "--origin") {
      const value = argv[i + 1];
      if (value === undefined) throw new RunnerError({ error: "UsageError", message: "--origin requires url" });
      args.origin = value;
      i++;
    } else {
      throw new RunnerError({ error: "UsageError", message: `unknown argument: ${token}` });
    }
  }
  if (args.origin !== null && args.noOrigin) throw new RunnerError({ error: "UsageError", message: "--origin and --no-origin are exclusive" });
  if (args.check && args.resumePausedMerge) throw new RunnerError({ error: "UsageError", message: "--check and --resume-paused-merge are exclusive" });
  return args;
};
const normalizeUrl = (url: string): string => {
  let value = url.trim();
  while (value.endsWith("/")) value = value.slice(0, -1);
  if (value.endsWith(".git")) value = value.slice(0, -4);
  while (value.endsWith("/")) value = value.slice(0, -1);
  return value;
};
const isCanonical = (url: string): boolean => {
  const normalized = normalizeUrl(url);
  return normalized === CANONICAL_HTTPS || normalized === CANONICAL_SSH;
};
const flagList = (args: Args): string[] => {
  const flags: string[] = [];
  if (args.confirmAtRisk !== null) flags.push(`--confirm-at-risk ${args.confirmAtRisk}`);
  if (args.confirmUnbumped !== null) flags.push(`--confirm-unbumped ${args.confirmUnbumped}`);
  if (args.confirmMinor !== null) flags.push(`--confirm-minor ${args.confirmMinor}`);
  if (args.majorDecisions !== null) flags.push(`--major-decisions ${args.majorDecisions}`);
  if (args.origin !== null) flags.push(`--origin ${args.origin}`);
  if (args.noOrigin) flags.push("--no-origin");
  return flags;
};
const rerunCommand = (args: Args, extra: string | null): string => {
  const script = process.argv[1] ?? ".claude/skills/admin-factory-update/scripts/run-factory-update.ts";
  const parts = [`bun ${script}`, ...flagList(args)];
  if (extra !== null && extra.length > 0) parts.push(extra);
  return parts.join(" ");
};
const doHalt = (stage: string, kind: HaltKind, key: string, evidence: Record<string, unknown>, recovery: string): never => {
  const result: Result = { stage, outcome: "halt", halt: { kind, key, evidence, recovery } };
  throw new HaltSignal(result);
};
const sha12 = (sha: string): string => sha.toLowerCase().slice(0, 12);
const today = (): string => new Date().toISOString().slice(0, 10);
const reportDir = (): string => path.join(process.cwd(), ".spec", "administration", "logs", "admin-factory-update");
const legacyDir = (): string => path.join(process.cwd(), ".spec", "admin", "logs", "admin-factory-update");
const listMarkdown = (dir: string): string[] => {
  if (!existsSync(dir)) return [];
  try {
    if (!statSync(dir).isDirectory()) return [];
  } catch { return []; }
  return readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile() && entry.name.endsWith(".md")).map((entry) => entry.name);
};
const findReport = (pre12: string, upstream12: string): string | null => {
  const dir = reportDir();
  const pattern = new RegExp(`^[0-9]{4}-[0-9]{2}-[0-9]{2}-${pre12}-${upstream12}[.]md$`);
  for (const name of listMarkdown(dir)) {
    if (pattern.test(name)) return path.join(dir, name);
  }
  return null;
};
const findReconcileLog = (pre12: string, upstream12: string): string | null => {
  const dir = reportDir();
  for (const name of listMarkdown(dir)) {
    if (name.includes(`-reconcile-${pre12}-${upstream12}`)) return path.join(dir, name);
  }
  return null;
};
const mergeHeadSha = (): string | null => {
  const direct = path.join(process.cwd(), ".git", "MERGE_HEAD");
  if (existsSync(direct)) {
    try {
      const value = readFileSync(direct, "utf8").trim();
      if (/^[0-9a-fA-F]{40}$/.test(value)) return value.toLowerCase();
    } catch { /* fall through */ }
  }
  const resolved = tryGit(["rev-parse", "--verify", "MERGE_HEAD"]);
  if (!resolved.ok) return null;
  const value = resolved.stdout.trim();
  return /^[0-9a-fA-F]{40}$/.test(value) ? value.toLowerCase() : null;
};
const headSha = (): string => git(["rev-parse", "HEAD"]).trim().toLowerCase();
const currentBranch = (): string | null => {
  const out = tryGit(["rev-parse", "--abbrev-ref", "HEAD"]);
  if (!out.ok) return null;
  const branch = out.stdout.trim();
  return branch === "HEAD" || branch.length === 0 ? null : branch;
};
const remoteNames = (): string[] => {
  const out = tryGit(["remote"]);
  if (!out.ok) return [];
  return out.stdout.split(NL).map((line) => line.trim()).filter((line) => line.length > 0);
};
const remoteFetchUrl = (name: string): string | null => {
  const out = tryGit(["remote", "get-url", name]);
  if (!out.ok) return null;
  return out.stdout.trim();
};
const pairMatches = (flag: string | null, pre: string, upstream: string): boolean => {
  if (flag === null) return false;
  return flag.toLowerCase() === `${pre.toLowerCase()}:${upstream.toLowerCase()}`;
};
const splitLines = (text: string): string[] => text.split(NL).map((line) => line.trim()).filter((line) => line.length > 0);
type VersionTier = "patch" | "minor" | "major";
const parseVersion = (version: string): [number, number, number] | null => {
  const match = /^([0-9]+)[.]([0-9]+)[.]([0-9]+)$/.exec(version);
  if (match === null) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
};
const tierOf = (pre: string, post: string): VersionTier | null => {
  const left = parseVersion(pre);
  const right = parseVersion(post);
  if (left === null || right === null) return null;
  if (left[0] !== right[0]) return "major";
  if (left[1] !== right[1]) return "minor";
  if (left[2] !== right[2]) return "patch";
  return null;
};
type SchemaTiers = { minor: SchemaChange[]; major: SchemaChange[] };
const collectTiers = (evidence: readonly SchemaChange[]): SchemaTiers => {
  const minor: SchemaChange[] = [];
  const major: SchemaChange[] = [];
  for (const change of evidence) {
    if (change.kind !== "modified" && change.kind !== "renamed") continue;
    if (change.preVersion === change.postVersion) continue;
    const tier = tierOf(change.preVersion, change.postVersion);
    if (tier === "minor") minor.push(change);
    else if (tier === "major") major.push(change);
  }
  return { minor, major };
};
const schemaPathOf = (change: SchemaChange): string => change.kind === "renamed" ? change.postPath : change.path;
const captureDiff = (pre: string, post: string, paths: readonly string[]): string => {
  if (paths.length === 0) return "";
  const out = tryGit(["diff", pre, post, "--", ...paths]);
  return out.ok ? out.stdout : out.stderr;
};
const stageRemotes = (args: Args): void => {
  const announce = (message: string): void => { process.stderr.write(`${message}${NL}`); };
  let names = new Set(remoteNames());
  const originUrl = names.has("origin") ? remoteFetchUrl("origin") : null;
  const hasSource = names.has("tamdomasource");
  if (originUrl !== null && isCanonical(originUrl) && !hasSource) {
    announce("Repair: origin points at the framework repo and tamdomasource is absent; renaming origin to tamdomasource.");
    git(["remote", "rename", "origin", "tamdomasource"]);
    names = new Set(remoteNames());
  } else if (originUrl !== null && isCanonical(originUrl) && hasSource) {
    announce("Repair: origin points at the framework repo and tamdomasource exists; removing origin.");
    git(["remote", "remove", "origin"]);
    names = new Set(remoteNames());
  }
  if (!names.has("tamdomasource")) {
    announce("Repair: tamdomasource is missing; adding the canonical framework remote.");
    git(["remote", "add", "tamdomasource", CANONICAL_ADD_URL]);
    names = new Set(remoteNames());
  }
  git(["remote", "set-url", "--push", "tamdomasource", PUSH_BLOCK]);
  const sourceUrl = remoteFetchUrl("tamdomasource");
  if (sourceUrl === null || !isCanonical(sourceUrl)) {
    doHalt("remotes", "blocked", "tamdomasource-mismatch", { fetch_url: sourceUrl, expected: [CANONICAL_HTTPS, CANONICAL_SSH], rerun: rerunCommand(args, null) }, `tamdomasource fetch URL does not match the canonical framework identity; fix it to ${CANONICAL_ADD_URL} then rerun: ${rerunCommand(args, null)}`);
  }
  const originNow = names.has("origin") ? remoteFetchUrl("origin") : null;
  if (originNow === null) {
    if (args.origin !== null) {
      if (isCanonical(args.origin)) {
        doHalt("remotes", "answerable", "origin", { rejected_url: args.origin, reason: "the framework repo is never a project origin", rerun: rerunCommand({ ...args, origin: null }, "--origin <your-project-url>") }, `Rejected --origin ${args.origin}: the framework repo is never a project origin. Rerun with your project URL or --no-origin: ${rerunCommand({ ...args, origin: null }, "--origin <your-project-url>")}`);
      }
      announce(`Setting project origin to ${args.origin}.`);
      git(["remote", "add", "origin", args.origin]);
    } else if (args.noOrigin) {
      announce("No origin configured; continuing without a project origin.");
      return;
    } else {
      doHalt("remotes", "answerable", "origin", { reason: "origin is absent", rerun: rerunCommand(args, "--origin <your-project-url>") }, `Origin is absent. Rerun with your project URL or skip: ${rerunCommand(args, "--origin <your-project-url>")}`);
    }
  } else if (args.origin !== null && normalizeUrl(originNow) !== normalizeUrl(args.origin)) {
    if (isCanonical(args.origin)) {
      doHalt("remotes", "answerable", "origin", { rejected_url: args.origin, reason: "the framework repo is never a project origin", rerun: rerunCommand(args, null) }, `Rejected --origin ${args.origin}: the framework repo is never a project origin.`);
    }
    announce(`Updating project origin to ${args.origin}.`);
    git(["remote", "set-url", "origin", args.origin]);
  }
  const branch = currentBranch();
  if (branch !== null) {
    git(["config", `branch.${branch}.remote`, "origin"]);
    git(["config", `branch.${branch}.merge`, `refs/heads/${branch}`]);
  }
};
const resolveRelease = (): string | null => {
  const out = tryGit(["rev-parse", "--verify", "tamdomasource/release^{commit}"]);
  if (!out.ok) return null;
  const sha = out.stdout.trim().toLowerCase();
  return /^[0-9a-f]{40}$/.test(sha) ? sha : null;
};
const isAncestor = (maybeAncestor: string, head: string): boolean => {
  const out = tryGit(["merge-base", "--is-ancestor", maybeAncestor, head]);
  return out.ok;
};
const mergeParents = (): { head: string; first: string | null; second: string | null } => {
  const head = headSha();
  const out = tryGit(["rev-list", "--parents", "-n", "1", "HEAD"]);
  if (!out.ok) return { head, first: null, second: null };
  const parts = out.stdout.trim().split(" ");
  return { head, first: parts[1]?.toLowerCase() ?? null, second: parts[2]?.toLowerCase() ?? null };
};
const runCheck = (): Result => {
  const cwd = process.cwd();
  const headOut = tryGit(["rev-parse", "HEAD"]);
  if (!headOut.ok) throw new RunnerError({ error: "GitCommandError", message: "Cannot resolve HEAD", stderr: headOut.stderr });
  const head = headOut.stdout.trim().toLowerCase();
  const upstreamOut = tryGit(["rev-parse", "--verify", "refs/remotes/tamdomasource/release^{commit}"]);
  if (!upstreamOut.ok) {
    return { stage: "check", outcome: "done", report: { verdict: "NOT_DETERMINED", local_sha: head, upstream_sha: "refs/remotes/tamdomasource/release", merge_base: null, at_risk_paths: [], indeterminate_reason: "refs/remotes/tamdomasource/release is absent" } };
  }
  const upstream = upstreamOut.stdout.trim().toLowerCase();
  const scan = runRiskScan(cwd, head, upstream);
  return {
    stage: "check",
    outcome: "done",
    report: {
      verdict: scan.verdict,
      local_sha: scan.local_sha,
      upstream_sha: scan.upstream_sha,
      merge_base: scan.merge_base,
      committed_at_risk_paths: [...scan.committed_at_risk_paths],
      staged_at_risk_paths: [...scan.staged_at_risk_paths],
      unstaged_at_risk_paths: [...scan.unstaged_at_risk_paths],
      untracked_at_risk_paths: [...scan.untracked_at_risk_paths],
      at_risk_paths: [...scan.at_risk_paths],
      local_only_paths: [...scan.local_only_paths],
      confirmation_required: scan.confirmation_required,
      indeterminate_reason: scan.indeterminate_reason,
    },
  };
};
const dirtyPaths = (): { staged: string[]; unstaged: string[]; dirty: string[] } => {
  const staged = splitLines(tryGit(["diff", "--name-only", "--cached"]).stdout);
  const unstaged = splitLines(tryGit(["diff", "--name-only"]).stdout);
  const relevant = (value: string): boolean => value.startsWith(".claude/") || (PROTECTED_ROOTS as readonly string[]).includes(value) || value.startsWith("issues/");
  const dirty = [...staged, ...unstaged].filter(relevant);
  return { staged: staged.filter(relevant), unstaged: unstaged.filter(relevant), dirty: [...new Set(dirty)].sort() };
};
const stagePreflight = (args: Args, pre: string, upstream: string): RiskScanResult => {
  const dirty = dirtyPaths();
  if (dirty.dirty.length > 0) {
    doHalt("preflight", "blocked", "dirty", { dirty_paths: dirty.dirty, staged: dirty.staged, unstaged: dirty.unstaged, rerun: rerunCommand(args, null) }, `Working tree has staged or unstaged changes under protected paths. Commit, stash, or discard ${dirty.dirty.join(", ")} then rerun: ${rerunCommand(args, null)}`);
  }
  const cwd = process.cwd();
  const scan = runRiskScan(cwd, pre, upstream);
  if (scan.verdict === "NOT_DETERMINED") {
    doHalt("preflight", "blocked", "not-determined", { local_sha: scan.local_sha, upstream_sha: scan.upstream_sha, indeterminate_reason: scan.indeterminate_reason, rerun: rerunCommand(args, null) }, `Risk scan is NOT_DETERMINED (${scan.indeterminate_reason ?? "no merge base"}). Inspect the refs then rerun: ${rerunCommand(args, null)}`);
  }
  const mutable = [...scan.staged_at_risk_paths, ...scan.unstaged_at_risk_paths, ...scan.untracked_at_risk_paths];
  if (mutable.length > 0) {
    doHalt("preflight", "blocked", "mutable-overlap", { staged_at_risk_paths: [...scan.staged_at_risk_paths], unstaged_at_risk_paths: [...scan.unstaged_at_risk_paths], untracked_at_risk_paths: [...scan.untracked_at_risk_paths], rerun: rerunCommand(args, null) }, `Mutable at-risk overlap on ${mutable.join(", ")}. Commit, stash, or move those changes, then rerun: ${rerunCommand(args, null)}`);
  }
  if (scan.verdict === "AT_RISK") {
    if (!pairMatches(args.confirmAtRisk, pre, upstream)) {
      const need = `${pre}:${upstream}`;
      doHalt("preflight", "answerable", "at-risk", { committed_at_risk_paths: [...scan.committed_at_risk_paths], at_risk_paths: [...scan.at_risk_paths], pre, upstream, rerun: rerunCommand(args, `--confirm-at-risk ${need}`) }, `Committed-only AT_RISK on ${[...scan.committed_at_risk_paths].join(", ")}. Rerun with the exact pair: ${rerunCommand(args, `--confirm-at-risk ${need}`)}`);
    }
  }
  return scan;
};
const partitionUnmerged = (): string[] => {
  const unmerged = splitLines(tryGit(["diff", "--name-only", "--diff-filter=U"]).stdout);
  const resolved: string[] = [];
  for (const filePath of unmerged) {
    if (filePath.startsWith(".spec/") || filePath.startsWith("issues/")) {
      git(["checkout", "--ours", "--", filePath]);
      resolved.push(filePath);
    } else if ((PROTECTED_ROOTS as readonly string[]).includes(filePath)) {
      continue;
    } else {
      git(["checkout", "--theirs", "--", filePath]);
      resolved.push(filePath);
    }
  }
  if (resolved.length > 0) git(["add", "--", ...resolved]);
  return resolved;
};
const ignoredCollisionPaths = (upstream: string): string[] => {
  // `git merge --no-overwrite-ignore` silently overwrites ignored files, so the
  // collision must be detected before the merge starts: intersect incoming
  // tracked paths with locally ignored untracked files.
  const incoming = new Set(splitLines(tryGit(["diff", "--name-only", "--diff-filter=ACMR", "HEAD", upstream]).stdout));
  if (incoming.size === 0) return [];
  const ignored = splitLines(tryGit(["ls-files", "--others", "--ignored", "--exclude-standard"]).stdout);
  return ignored.filter((filePath) => incoming.has(filePath)).sort();
};
const stageMerge = (upstream: string): string[] => {
  const collisions = ignoredCollisionPaths(upstream);
  if (collisions.length > 0) {
    throw new HaltSignal({ stage: "merge", outcome: "halt", halt: { kind: "blocked", key: "ignored-collision", evidence: { lines: collisions }, recovery: `Incoming tracked paths collide with ignored local files: ${collisions.join(", ")}. Move or remove the listed ignored files, then rerun.` } });
  }
  const merged = tryGit(["merge", upstream, "--allow-unrelated-histories", "--no-overwrite-ignore", "-X", "theirs", "--no-commit", "--no-ff"]);
  if (!merged.ok) {
    const combined = `${merged.stdout}${NL}${merged.stderr}`;
    if (/would be overwritten/i.test(combined)) {
      const evidencePaths = splitLines(combined).filter((line) => line.length > 0).slice(0, 20);
      throw new HaltSignal({ stage: "merge", outcome: "halt", halt: { kind: "blocked", key: "ignored-collision", evidence: { stderr: merged.stderr.slice(0, 4000), stdout: merged.stdout.slice(0, 2000), lines: evidencePaths }, recovery: "Git reports an ignored-file collision; local ignored bytes are preserved. Move or remove the listed ignored files, then run git merge abort and rerun." } });
    }
    const head = mergeHeadSha();
    if (head === null) {
      throw new RunnerError({ error: "GitCommandError", message: "git merge failed before a paused merge existed", stdout: merged.stdout.slice(0, 4000), stderr: merged.stderr.slice(0, 4000), status: merged.status });
    }
  }
  return partitionUnmerged();
};
const hasIssuesEntries = (pre: string): boolean => {
  const fromPre = tryGit(["ls-tree", "-r", "--name-only", pre, "--", "issues"]);
  if (fromPre.ok && splitLines(fromPre.stdout).length > 0) return true;
  const fromIndex = tryGit(["ls-files", "--", "issues"]);
  return fromIndex.ok && splitLines(fromIndex.stdout).length > 0;
};
const stageCandidate = (args: Args, pre: string, upstream: string, partitionResolved: readonly string[]): string => {
  if (hasIssuesEntries(pre)) {
    git(["checkout", "--no-overlay", pre, "--", "issues"]);
  }
  const cwd = process.cwd();
  try {
    const result = runRootArtifactMerge(cwd, pre, upstream);
    if (result.collisions.length > 0) {
      doHalt("candidate", "blocked", "unresolved", { connector: { files: [...result.files], collisions: [...result.collisions] }, rerun: rerunCommand(args, null) }, `Protected-root connector halted with ${result.collisions.length} collisions; merge stays paused. Inspect the evidence, then run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
    }
  } catch (error) {
    if (error instanceof HaltSignal) throw error;
    const message = error instanceof Error ? error.message : String(error);
    doHalt("candidate", "blocked", "unresolved", { connector_error: message.slice(0, 4000), rerun: rerunCommand(args, null) }, `Protected-root connector failed; merge stays paused. Run "git merge --abort" then rerun: ${rerunCommand(args, null)}`);
  }
  const toAdd = [...partitionResolved];
  for (const root of PROTECTED_ROOTS) {
    if (existsSync(path.join(cwd, root))) toAdd.push(root);
  }
  if (toAdd.length > 0) git(["add", "--", ...[...new Set(toAdd)].sort()]);
  const unmerged = splitLines(tryGit(["diff", "--name-only", "--diff-filter=U"]).stdout);
  if (unmerged.length > 0) {
    doHalt("candidate", "blocked", "unresolved", { unmerged_paths: unmerged, rerun: rerunCommand(args, null) }, `Unmerged paths remain (${unmerged.join(", ")}); merge stays paused. Resolve or run "git merge --abort" then rerun: ${rerunCommand(args, null)}`);
  }
  const specDrift = splitLines(tryGit(["diff", "--cached", "--name-only", pre, "--", ".spec"]).stdout);
  if (specDrift.length > 0) {
    doHalt("candidate", "blocked", "spec-tree-drift", { spec_paths: specDrift, rerun: rerunCommand(args, null) }, `Candidate changes tracked spec paths (${specDrift.join(", ")}); merge stays paused. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
  }
  return git(["write-tree"]).trim();
};
const makeTempCommit = (tree: string, pre: string, upstream: string): string => {
  const message = `factory-update candidate ${sha12(pre)}-${sha12(upstream)}`;
  try {
    const sha = execFileSync("git", ["commit-tree", tree, "-p", pre, "-m", message], {
      cwd: process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, GIT_AUTHOR_NAME: "factory-update", GIT_AUTHOR_EMAIL: "factory-update@local", GIT_COMMITTER_NAME: "factory-update", GIT_COMMITTER_EMAIL: "factory-update@local" },
    });
    return sha.trim().toLowerCase();
  } catch (error) {
    const failure = error as GitFailure;
    throw new RunnerError({ error: "GitCommandError", message: "Cannot create temp candidate commit", stdout: failure.stdout?.toString() ?? "", stderr: failure.stderr?.toString() ?? "" });
  }
};
type GateOutputs = {
  changedPaths: string[];
  structural: boolean;
  categories: string[];
  schemaChanged: boolean;
  mergeRange: string;
  unbumped: string[];
  minor: SchemaChange[];
  major: SchemaChange[];
  evidence: readonly SchemaChange[];
  majorDecisions: unknown;
  plan: readonly ReconcilePlan[];
  blockers: { workspace: string; statePath: string; kind: string; reason: string }[];
  manualAttention: { workspace: string; statePath: string; reason: string; ambiguous: string[] }[];
  fileHashes: Map<string, string>;
  tempCommit: string;
};
const stageGates = (args: Args, pre: string, upstream: string, candidateTree: string): GateOutputs => {
  const cwd = process.cwd();
  const tempCommit = makeTempCommit(candidateTree, pre, upstream);
  const changedPaths = splitLines(tryGit(["diff", "--name-only", pre, tempCommit]).stdout);
  const delta = classifyDelta(changedPaths, `${pre}..${tempCommit}`);
  const categories = [...new Set(delta.classified.map((entry) => entry.category))].sort();
  let unbumped: string[] = [];
  let evidence: readonly SchemaChange[] = [];
  let mergeRange = `${pre}..${tempCommit}`;
  try {
    const checked = runVersionCheck(cwd, pre, tempCommit);
    unbumped = [...checked.unbumped_paths];
    evidence = checked.evidence;
    mergeRange = checked.merge_range;
  } catch (error) {
    if (error instanceof Error && isKnownGateError(error)) {
      const diagnostic = formatKnownError(error, { requested_refs: { pre_merge_sha: pre, post_merge_sha: tempCommit } });
      doHalt("gates", "blocked", "schema-error", { diagnostic, rerun: rerunCommand(args, null) }, `Schema version check failed; merge stays paused. Run "git merge --abort" then rerun: ${rerunCommand(args, null)}`);
    }
    throw error;
  }
  if (unbumped.length > 0 && !pairMatches(args.confirmUnbumped, pre, upstream)) {
    const need = `${pre}:${upstream}`;
    const diff = captureDiff(pre, tempCommit, unbumped);
    doHalt("gates", "answerable", "unbumped-schema", { unbumped_paths: unbumped, diff: diff.slice(0, 8000), merge_range: mergeRange, rerun: rerunCommand(args, `--confirm-unbumped ${need}`) }, `Schema content changed without a version bump (${unbumped.join(", ")}). Review the diff, then rerun: ${rerunCommand(args, `--confirm-unbumped ${need}`)}`);
  }
  const tiers = collectTiers(evidence);
  if (tiers.minor.length > 0 && !pairMatches(args.confirmMinor, pre, upstream)) {
    const need = `${pre}:${upstream}`;
    const paths = tiers.minor.map(schemaPathOf);
    const diff = captureDiff(pre, tempCommit, paths);
    doHalt("gates", "answerable", "minor-schema", { minor_paths: paths, minor: tiers.minor, diff: diff.slice(0, 8000), merge_range: mergeRange, rerun: rerunCommand(args, `--confirm-minor ${need}`) }, `Minor schema bumps (${paths.join(", ")}) need confirmation. Review the diff, then rerun: ${rerunCommand(args, `--confirm-minor ${need}`)}`);
  }
  let majorDecisions: unknown = null;
  if (tiers.major.length > 0) {
    if (args.majorDecisions === null) {
      const paths = tiers.major.map(schemaPathOf);
      const diff = captureDiff(pre, tempCommit, paths);
      doHalt("gates", "answerable", "major-schema", { major_paths: paths, major: tiers.major, diff: diff.slice(0, 8000), merge_range: mergeRange, rerun: rerunCommand(args, "--major-decisions <json-path>") }, `Major schema bumps (${paths.join(", ")}) need migration decisions. Write decisions JSON, then rerun: ${rerunCommand(args, "--major-decisions <json-path>")}`);
    }
    try {
      const raw = readFileSync(args.majorDecisions!, "utf8");
      majorDecisions = JSON.parse(raw) as unknown;
    } catch (error) {
      throw new RunnerError({ error: "MajorDecisionsError", message: `Cannot read major decisions ${(error as Error).message}` });
    }
  }
  const workspacesRoot = path.join(cwd, ".spec", "workspaces");
  let plan: readonly ReconcilePlan[] = [];
  let blockers: GateOutputs["blockers"] = [];
  let manualAttention: GateOutputs["manualAttention"] = [];
  let fileHashes = new Map<string, string>();
  if (existsSync(workspacesRoot) && statSync(workspacesRoot).isDirectory()) {
    const reconciled = planReconciliation(cwd, pre, tempCommit, workspacesRoot);
    plan = reconciled.plan;
    blockers = reconciled.blockers.map((entry) => ({ workspace: entry.workspace, statePath: entry.statePath, kind: entry.kind, reason: entry.reason }));
    manualAttention = reconciled.manualAttention.map((entry) => ({ workspace: entry.workspace, statePath: entry.statePath, reason: entry.reason, ambiguous: [...entry.ambiguous] }));
    fileHashes = new Map(reconciled.fileHashes);
  }
  if (blockers.length > 0) {
    doHalt("gates", "blocked", "reconcile-blocked", { blockers, manual_attention: manualAttention, rerun: rerunCommand(args, null) }, `Reconciliation blocked on ${blockers.length} workspaces; no runtime write. Park live workspaces or fix states, then run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
  }
  return { changedPaths, structural: delta.structural, categories, schemaChanged: delta.schema_changed, mergeRange, unbumped, minor: tiers.minor, major: tiers.major, evidence, majorDecisions, plan, blockers, manualAttention, fileHashes, tempCommit };
};
const sha256File = (filePath: string): string | null => {
  try {
    return createHash("sha256").update(readFileSync(filePath)).digest("hex");
  } catch { return null; }
};
const stageApply = (args: Args, pre: string, candidateTree: string, gates: GateOutputs): Map<string, Buffer> => {
  const head = headSha();
  if (head !== pre.toLowerCase()) {
    doHalt("apply", "blocked", "changed-under-us", { expected_head: pre, actual_head: head, rerun: rerunCommand(args, null) }, `HEAD moved during the run; no write. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
  }
  const currentTree = git(["write-tree"]).trim().toLowerCase();
  if (currentTree !== candidateTree.toLowerCase()) {
    doHalt("apply", "blocked", "changed-under-us", { expected_tree: candidateTree, actual_tree: currentTree, rerun: rerunCommand(args, null) }, `Index changed during the run; no write. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
  }
  const changed: string[] = [];
  for (const [filePath, expected] of gates.fileHashes) {
    const actual = sha256File(filePath);
    if (actual !== expected) changed.push(filePath);
  }
  if (changed.length > 0) {
    doHalt("apply", "blocked", "changed-under-us", { changed_files: changed, rerun: rerunCommand(args, null) }, `Workspace state changed during the run; no write. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
  }
  const snapshot = new Map<string, Buffer>();
  for (const entry of gates.plan) {
    if (entry.outcome !== "repaired" || entry.writes === undefined) continue;
    try { snapshot.set(entry.writes.statePath, readFileSync(entry.writes.statePath)); } catch { snapshot.set(entry.writes.statePath, Buffer.from("", "utf8")); }
  }
  try {
    applyReconciliationPlan(gates.plan);
  } catch (error) {
    for (const [filePath, bytes] of snapshot) {
      try { writeFileSync(filePath, bytes); } catch { /* restore best effort */ }
    }
    const message = error instanceof Error ? error.message : String(error);
    doHalt("apply", "failed", "apply-failed", { error: message.slice(0, 4000), rerun: rerunCommand(args, null) }, `Reconciliation apply failed; snapshot restored, merge stays paused. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
  }
  return snapshot;
};
const buildBuckets = (gates: GateOutputs): ReconcileBuckets => {
  const repaired: ReconcileBuckets["repaired"] = [];
  const clean: ReconcileBuckets["clean"] = [];
  const completed: ReconcileBuckets["completed"] = [];
  for (const entry of gates.plan) {
    if (entry.outcome === "repaired") repaired.push({ kind: "repaired", workspace: entry.workspace, renames: entry.renames ?? [], new_content: entry.writes?.newContent ?? "" });
    else if (entry.outcome === "clean") clean.push({ kind: "clean", workspace: entry.workspace });
    else if (entry.outcome === "completed") completed.push({ kind: "completed", workspace: entry.workspace });
  }
  const manual_attention: ReconcileBuckets["manual_attention"] = gates.manualAttention.map((entry) => ({ kind: "manual_attention", workspace: entry.workspace, ambiguous: [...entry.ambiguous] }));
  return { repaired, hard_block: [], manual_attention, clean, completed };
};
const renderReport = (input: { date: string; pre: string; upstream: string; mergeCommit: string | null; scan: RiskScanResult | null; gates: GateOutputs | null; logPath: string | null; compat: boolean }): string => {
  const lines: string[] = [
    "---",
    `created: ${input.date}`,
    "skill: admin-factory-update",
    "mode: live",
    "status: complete",
    "---",
    "",
    "# Factory Update Report",
    "",
    `Merge range: ${input.pre}..${input.upstream}`,
    `Pre: ${input.pre}`,
    `Upstream: ${input.upstream}`,
    `Merge commit: ${input.mergeCommit ?? (input.compat ? "pending" : "none")}`,
    "",
  ];
  if (input.scan !== null) {
    lines.push(`Preflight: ${input.scan.verdict}`, `At-risk: ${[...input.scan.at_risk_paths].join(", ") || "none"}`, "");
  }
  if (input.gates !== null) {
    lines.push(`Changed files: ${input.gates.changedPaths.length}`, `Structural: ${input.gates.structural ? "yes" : "no"}`, `Categories: ${input.gates.categories.join(", ") || "none"}`, "");
    if (!input.gates.structural) lines.push("no-op - code merged, no contract changes; reconciliation skipped", "");
    lines.push(`Schema unbumped: ${input.gates.unbumped.join(", ") || "none"}`, `Schema minor: ${input.gates.minor.map(schemaPathOf).join(", ") || "none"}`, `Schema major: ${input.gates.major.map(schemaPathOf).join(", ") || "none"}`, "");
    if (input.gates.majorDecisions !== null && input.gates.majorDecisions !== undefined) {
      lines.push("Major decisions:", "```json", JSON.stringify(input.gates.majorDecisions, null, 2), "```", "");
    }
    const repaired = input.gates.plan.filter((entry) => entry.outcome === "repaired").length;
    const clean = input.gates.plan.filter((entry) => entry.outcome === "clean").length;
    const completed = input.gates.plan.filter((entry) => entry.outcome === "completed").length;
    lines.push(`Reconciliation repaired: ${repaired}`, `Reconciliation manual-attention: ${input.gates.manualAttention.length}`, `Reconciliation clean: ${clean}`, `Reconciliation completed: ${completed}`, "");
    for (const entry of input.gates.manualAttention) lines.push(`- MANUAL ATTENTION ${entry.workspace}: ${entry.reason}`);
    if (input.gates.manualAttention.length > 0) lines.push("");
  }
  lines.push(`Reconcile log: ${input.logPath ?? "none"}`, "");
  return lines.join(NL);
};
const writeReportExclusive = (reportPath: string, content: string): void => {
  mkdirSync(path.dirname(reportPath), { recursive: true });
  writeFileSync(reportPath, content, { flag: "wx" });
};
const toFrameworkPath = (absolute: string): string => {
  const relative = path.relative(process.cwd(), absolute);
  return `/${relative}`;
};
const finalizeLogs = (args: Args, pre: string, upstream: string, mergeCommit: string | null, scan: RiskScanResult | null, gates: GateOutputs, compat: boolean): { logPath: string | null; reportPath: string } => {
  const date = today();
  const dir = reportDir();
  const legacy = legacyDir();
  const canonicalNames = listMarkdown(dir);
  const legacyNames = listMarkdown(legacy);
  const migration: LegacyMigrationPlan = planLegacyMigration(legacyNames, canonicalNames);
  const applied: string[] = [];
  mkdirSync(dir, { recursive: true });
  for (const move of migration.moves) {
    renameSync(path.join(legacy, move.basename), path.join(dir, move.basename));
    applied.push(`migrated ${move.basename}`);
  }
  for (const entry of gates.plan) {
    if (entry.outcome === "repaired") applied.push(`repaired ${entry.workspace}`);
  }
  const buckets = buildBuckets(gates);
  const handoff: ReconcileHandoff = {
    $schema: "handoff-v1",
    inputs: { pre_merge_sha: pre, post_merge_sha: upstream, workspaces_root: "/.spec/workspaces/" },
    outputs: { log_path: "/.spec/administration/logs/admin-factory-update/placeholder.md" },
  };
  let logPath: string | null = null;
  try {
    logPath = finalizeReconcileLog({ handoff, buckets, date, migration, appliedMutations: applied });
  } catch (error) {
    if (compat) {
      const message = error instanceof Error ? error.message : String(error);
      doHalt("report", "failed", "report-failed", { error: message.slice(0, 4000), rerun: rerunCommand(args, null) }, `Report write failed before commit; merge stays paused. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
    }
    throw error;
  }
  const reportPath = path.join(dir, `${date}-${sha12(pre)}-${sha12(upstream)}.md`);
  const content = renderReport({ date, pre, upstream, mergeCommit, scan, gates, logPath, compat });
  try {
    writeReportExclusive(reportPath, content);
  } catch (error) {
    if (compat) {
      const message = error instanceof Error ? error.message : String(error);
      doHalt("report", "failed", "report-failed", { error: message.slice(0, 4000), log_path: logPath, rerun: rerunCommand(args, null) }, `Report write failed before commit; merge stays paused. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
    }
    throw error;
  }
  return { logPath, reportPath };
};
const reportOnly = (args: Args): Result => {
  const parents = mergeParents();
  if (parents.first === null || parents.second === null) throw new RunnerError({ error: "UsageError", message: "report-only requires HEAD to be a merge commit" });
  const pre = parents.first;
  const upstream = parents.second;
  const head = parents.head;
  if (findReport(sha12(pre), sha12(upstream)) !== null) {
    return { stage: "resolve", outcome: "noop", report: { pre_merge_sha: pre, upstream_sha: upstream, head, reason: "report already exists" } };
  }
  const cwd = process.cwd();
  const changedPaths = splitLines(tryGit(["diff", "--name-only", pre, head]).stdout);
  const delta = classifyDelta(changedPaths, `${pre}..${head}`);
  let unbumped: string[] = [];
  let evidence: readonly SchemaChange[] = [];
  try {
    const checked = runVersionCheck(cwd, pre, head);
    unbumped = [...checked.unbumped_paths];
    evidence = checked.evidence;
  } catch (error) {
    if (error instanceof Error && isKnownGateError(error)) {
      const diagnostic = formatKnownError(error, { requested_refs: { pre_merge_sha: pre, post_merge_sha: head } });
      throw new RunnerError({ error: diagnostic.error, diagnostic });
    }
    throw error;
  }
  const tiers = collectTiers(evidence);
  const logPath = findReconcileLog(sha12(pre), sha12(upstream));
  const date = today();
  const dir = reportDir();
  const reportPath = path.join(dir, `${date}-${sha12(pre)}-${sha12(upstream)}.md`);
  const categories = [...new Set(delta.classified.map((entry) => entry.category))].sort();
  const content = [
    "---", `created: ${date}`, "skill: admin-factory-update", "mode: live", "status: complete", "---", "", "# Factory Update Report", "",
    `Merge range: ${pre}..${head}`, `Pre: ${pre}`, `Upstream: ${upstream}`, `Merge commit: ${head}`, "",
    `Changed files: ${changedPaths.length}`, `Structural: ${delta.structural ? "yes" : "no"}`, `Categories: ${categories.join(", ") || "none"}`, "",
    `Schema unbumped: ${unbumped.join(", ") || "none"}`, `Schema minor: ${tiers.minor.map(schemaPathOf).join(", ") || "none"}`, `Schema major: ${tiers.major.map(schemaPathOf).join(", ") || "none"}`, "",
    `Reconcile log: ${logPath ?? "none"}`, "",
  ].join(NL);
  try {
    writeReportExclusive(reportPath, content);
  } catch (error) {
    throw new RunnerError({ error: "ReportWriteError", message: (error as Error).message, head, pre, upstream });
  }
  return {
    stage: "report",
    outcome: "done",
    report: { pre_merge_sha: pre, upstream_sha: upstream, merge_commit: head, report_path: toFrameworkPath(reportPath), log_path: logPath === null ? null : toFrameworkPath(logPath), changed_files: changedPaths.length, structural: delta.structural, categories, mode: "report-only" },
  };
};
const checkResumeBinding = (args: Args, head: string, mergeHead: string): void => {
  const pairs: string[] = [];
  if (args.confirmAtRisk !== null) pairs.push(args.confirmAtRisk);
  if (args.confirmUnbumped !== null) pairs.push(args.confirmUnbumped);
  if (args.confirmMinor !== null) pairs.push(args.confirmMinor);
  // --major-decisions carries a path, not a pair, so it cannot mismatch; the
  // paused merge itself binds pre:upstream, so it satisfies the binding alone.
  if (pairs.length === 0 && args.majorDecisions === null) {
    doHalt("resume", "resume", "paused-merge", { head, merge_head: mergeHead, rerun: rerunCommand(args, `--confirm-at-risk ${head}:${mergeHead}`) }, `A paused merge exists with no answer flags. Rerun with matching flags or run "git merge --abort": ${rerunCommand(args, `--confirm-at-risk ${head}:${mergeHead}`)}`);
  }
  for (const pair of pairs) {
    if (pair.toLowerCase() !== `${head.toLowerCase()}:${mergeHead.toLowerCase()}`) {
      doHalt("resume", "resume", "paused-merge", { head, merge_head: mergeHead, got: pair, expected: `${head}:${mergeHead}`, rerun: rerunCommand(args, null) }, `Paused-merge pair mismatch. Run "git merge --abort" or rerun with matching flags: ${rerunCommand(args, null)}`);
    }
  }
};
const runNormal = (args: Args): Result => {
  stageRemotes(args);
  const parents = mergeParents();
  if (parents.first !== null && parents.second !== null) {
    const alreadyFetched = tryGit(["rev-parse", "--verify", "refs/remotes/tamdomasource/release^{commit}"]);
    if (alreadyFetched.ok && alreadyFetched.stdout.trim().toLowerCase() === parents.second) {
      if (findReport(sha12(parents.first), sha12(parents.second)) === null) return reportOnly(args);
    }
  }
  const fetched = tryGit(["fetch", "tamdomasource"]);
  if (!fetched.ok) throw new RunnerError({ error: "GitCommandError", message: "git fetch tamdomasource failed", stdout: fetched.stdout.slice(0, 4000), stderr: fetched.stderr.slice(0, 4000) });
  const upstream = resolveRelease();
  if (upstream === null) {
    doHalt("resolve", "blocked", "release-missing", { ref: "tamdomasource/release", instruction: "Push framework main to publish the release branch.", rerun: rerunCommand(args, null) }, `tamdomasource/release is missing. Push framework main to publish the release branch, then rerun: ${rerunCommand(args, null)}`);
  }
  const pre = headSha();
  if (isAncestor(upstream!, pre)) {
    const current = mergeParents();
    if (current.first !== null && current.second !== null && current.second === upstream) {
      const existing = findReport(sha12(current.first), sha12(current.second));
      if (existing !== null) return { stage: "resolve", outcome: "noop", report: { pre_merge_sha: current.first, upstream_sha: current.second, head: current.head, report_path: toFrameworkPath(existing), reason: "upstream already merged and report exists" } };
      return reportOnly(args);
    }
    return { stage: "resolve", outcome: "noop", report: { pre_merge_sha: pre, upstream_sha: upstream, head: pre, reason: "upstream is already an ancestor of HEAD" } };
  }
  const scan = stagePreflight(args, pre, upstream!);
  let partitionResolved: string[] = [];
  try {
    partitionResolved = stageMerge(upstream!);
  } catch (error) {
    if (error instanceof HaltSignal && error.result.halt?.key === "ignored-collision") {
      const rerun = rerunCommand(args, null);
      const withRerun: Result = { stage: "merge", outcome: "halt", halt: { kind: "blocked", key: "ignored-collision", evidence: { ...(error.result.halt?.evidence ?? {}), rerun }, recovery: `${error.result.halt?.recovery ?? ""} Rerun: ${rerun}` } };
      throw new HaltSignal(withRerun);
    }
    throw error;
  }
  const candidateTree = stageCandidate(args, pre, upstream!, partitionResolved);
  const gates = stageGates(args, pre, upstream!, candidateTree);
  const snapshot = stageApply(args, pre, candidateTree, gates);
  const committed = tryGit(["commit", "--no-edit"]);
  if (!committed.ok) {
    for (const [filePath, bytes] of snapshot) {
      try { writeFileSync(filePath, bytes); } catch { /* best effort */ }
    }
    doHalt("commit", "failed", "commit-failed", { stdout: committed.stdout.slice(0, 4000), stderr: committed.stderr.slice(0, 4000), rerun: rerunCommand(args, null) }, `Commit failed; runtime snapshot restored, merge stays paused. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
  }
  const mergeCommit = headSha();
  try {
    const done = finalizeLogs(args, pre, upstream!, mergeCommit, scan, gates, false);
    const repaired = gates.plan.filter((entry) => entry.outcome === "repaired").length;
    return {
      stage: "report",
      outcome: "done",
      report: {
        pre_merge_sha: pre,
        upstream_sha: upstream,
        merge_commit: mergeCommit,
        report_path: toFrameworkPath(done.reportPath),
        log_path: done.logPath === null ? null : toFrameworkPath(done.logPath),
        changed_files: gates.changedPaths.length,
        structural: gates.structural,
        categories: gates.categories,
        preflight_verdict: scan.verdict,
        schema_unbumped: gates.unbumped,
        schema_minor: gates.minor.map(schemaPathOf),
        schema_major: gates.major.map(schemaPathOf),
        major_decisions: gates.majorDecisions,
        reconciliation: { repaired, manual_attention: gates.manualAttention.length, clean: gates.plan.filter((entry) => entry.outcome === "clean").length, completed: gates.plan.filter((entry) => entry.outcome === "completed").length },
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const result: Result = { stage: "report", outcome: "committed-report-failed", halt: { kind: "failed", key: "report-failed", evidence: { error: message.slice(0, 4000), pre_merge_sha: pre, upstream_sha: upstream, merge_commit: mergeCommit }, recovery: `Commit ${mergeCommit} succeeded but report write failed; rerun ${rerunCommand(args, null)} to regenerate the missing report.` } };
    process.stdout.write(`${JSON.stringify(result, null, 2)}${NL}`);
    process.exit(3);
    throw new Error("unreachable");
  }
};
const runResume = (args: Args, head: string, mergeHead: string): Result => {
  checkResumeBinding(args, head, mergeHead);
  const pre = head;
  const upstream = mergeHead;
  const candidateTree = stageCandidate(args, pre, upstream, []);
  const gates = stageGates(args, pre, upstream, candidateTree);
  const snapshot = stageApply(args, pre, candidateTree, gates);
  const committed = tryGit(["commit", "--no-edit"]);
  if (!committed.ok) {
    for (const [filePath, bytes] of snapshot) {
      try { writeFileSync(filePath, bytes); } catch { /* best effort */ }
    }
    doHalt("commit", "failed", "commit-failed", { stdout: committed.stdout.slice(0, 4000), stderr: committed.stderr.slice(0, 4000), rerun: rerunCommand(args, null) }, `Commit failed; runtime snapshot restored, merge stays paused. Run "git merge --abort" and rerun: ${rerunCommand(args, null)}`);
  }
  const mergeCommit = headSha();
  try {
    const done = finalizeLogs(args, pre, upstream, mergeCommit, null, gates, false);
    return {
      stage: "report",
      outcome: "done",
      report: { pre_merge_sha: pre, upstream_sha: upstream, merge_commit: mergeCommit, report_path: toFrameworkPath(done.reportPath), log_path: done.logPath === null ? null : toFrameworkPath(done.logPath), changed_files: gates.changedPaths.length, structural: gates.structural, mode: "resume" },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const result: Result = { stage: "report", outcome: "committed-report-failed", halt: { kind: "failed", key: "report-failed", evidence: { error: message.slice(0, 4000), pre_merge_sha: pre, upstream_sha: upstream, merge_commit: mergeCommit }, recovery: `Commit ${mergeCommit} succeeded but report write failed; rerun ${rerunCommand(args, null)} to regenerate the missing report.` } };
    process.stdout.write(`${JSON.stringify(result, null, 2)}${NL}`);
    process.exit(3);
    throw new Error("unreachable");
  }
};
const runCompat = (args: Args, head: string, mergeHead: string): Result => {
  for (const pair of [args.confirmAtRisk, args.confirmUnbumped, args.confirmMinor]) {
    if (pair !== null && pair.toLowerCase() !== `${head.toLowerCase()}:${mergeHead.toLowerCase()}`) {
      doHalt("resume", "resume", "paused-merge", { head, merge_head: mergeHead, got: pair, expected: `${head}:${mergeHead}` }, `Paused-merge pair mismatch. Run "git merge --abort".`);
    }
  }
  const pre = head;
  const upstream = mergeHead;
  partitionUnmerged();
  const candidateTree = stageCandidate(args, pre, upstream, []);
  const gates = stageGates(args, pre, upstream, candidateTree);
  stageApply(args, pre, candidateTree, gates);
  const done = finalizeLogs(args, pre, upstream, null, null, gates, true);
  return {
    stage: "report",
    outcome: "done",
    report: { pre_merge_sha: pre, upstream_sha: upstream, merge_commit: null, report_path: toFrameworkPath(done.reportPath), log_path: done.logPath === null ? null : toFrameworkPath(done.logPath), changed_files: gates.changedPaths.length, structural: gates.structural, mode: "compat", note: "no commit; the old chain commits next" },
  };
};
const main = (): void => {
  let args: Args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    const detail = error instanceof RunnerError ? error.detail : { error: "UsageError", message: (error as Error).message };
    process.stderr.write(`${JSON.stringify(detail, null, 2)}${NL}`);
    process.exit(1);
    return;
  }
  try {
    if (args.check) {
      const result = runCheck();
      process.stdout.write(`${JSON.stringify(result, null, 2)}${NL}`);
      process.exit(0);
      return;
    }
    const mergeHead = mergeHeadSha();
    if (mergeHead !== null) {
      const head = headSha();
      if (args.resumePausedMerge) {
        const result = runCompat(args, head, mergeHead);
        process.stdout.write(`${JSON.stringify(result, null, 2)}${NL}`);
        process.exit(0);
        return;
      }
      const result = runResume(args, head, mergeHead);
      process.stdout.write(`${JSON.stringify(result, null, 2)}${NL}`);
      process.exit(0);
      return;
    }
    if (args.resumePausedMerge) throw new RunnerError({ error: "UsageError", message: "--resume-paused-merge requires MERGE_HEAD" });
    const result = runNormal(args);
    process.stdout.write(`${JSON.stringify(result, null, 2)}${NL}`);
    process.exit(0);
  } catch (error) {
    if (error instanceof HaltSignal) {
      process.stdout.write(`${JSON.stringify(error.result, null, 2)}${NL}`);
      const rerun = (error.result.halt?.evidence as Record<string, unknown> | undefined)?.["rerun"];
      if (typeof rerun === "string" && rerun.length > 0) process.stderr.write(`Rerun: ${rerun}${NL}`);
      else if (error.result.halt !== undefined) process.stderr.write(`Halt ${error.result.halt.key}: ${error.result.halt.recovery}${NL}`);
      process.exit(2);
      return;
    }
    const detail = error instanceof RunnerError ? error.detail : { error: (error as Error).name ?? "Error", message: (error as Error).message };
    process.stderr.write(`${JSON.stringify(detail, null, 2)}${NL}`);
    process.exit(1);
  }
};
if (import.meta.main) main();
