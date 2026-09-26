#!/usr/bin/env bun
// Snapshot updater for framework releases.
// Dependency-free: node builtins only, git and bun as subprocesses.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const CANONICAL_FETCH_URL: string = "https://github.com/Tamdoma/tamdoma-framework.git";
const PUSH_BLOCK_URL: string = "no_push://tamdomasource";
const DEFAULT_REF: string = "tamdomasource/release";
const REMOTE_NAME: string = "tamdomasource";
const MARKER_PATH: string = ".claude/installed-release";
const RELEASE_GENESIS: string = "b8026b2b444f4c860851be637ad91b706f0a4ac7";
const SEED_LINE: string = "Run /seed-issue with the diff, then rerun with --overwrite";
const RECOVERY_COMMAND: string = "git diff --cached --name-only -z | git --literal-pathspecs restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul";
const NL: string = String.fromCharCode(10);
const NUL: string = String.fromCharCode(0);
const GIT_MAX_BUFFER: number = 64 * 1024 * 1024;
type GitTryResult = { ok: boolean; stdout: string; stderr: string; status: number | null };
type GitFailure = Error & { status?: number | null; stdout?: string | Uint8Array | null; stderr?: string | Uint8Array | null };
type ParsedArgs = { check: boolean; overwrite: boolean; ref: string };
type MarkerRead = { installed: string; hasMarker: boolean };
export type TreeEntry = { path: string; mode: string; blob: string };
export type Tree = ReadonlyMap<string, TreeEntry>;
export type Operation = { kind: "write"; path: string } | { kind: "remove"; path: string };
export type Refusal = { path: string; reason: "file-dir-clash" | "consumer-path" | "unmatched-overlap" | "dirty" | "reserved" };
export type UpdatePlan = { operations: Operation[]; localEdits: string[]; refusals: Refusal[] };
export type PlanInput = { head: Tree; incoming: Tree; installed: Tree | null; shipped: ReadonlySet<string> | null; excluded: ReadonlySet<string> };
export type Worktree = { tracked: ReadonlySet<string>; untracked: ReadonlySet<string>; ignored: ReadonlySet<string>; dirty: ReadonlySet<string>; types: ReadonlyMap<string, "file" | "dir" | "symlink"> };
type PriorMarker = { bytes: string | null; tracked: boolean };
const splitLines = (raw: string): string[] => {
  return raw.split(NL).map((s: string): string => s.trim()).filter((s: string): boolean => s.length > 0);
};
const splitNul = (raw: string): string[] => {
  return raw.split(NUL).filter((s: string): boolean => s.length > 0);
};
const isHex40 = (value: string): boolean => {
  return /^[0-9a-f]{40}$/.test(value);
};
const outLine = (message: string): void => {
  process.stdout.write(message + NL);
};
// A function declaration, not an arrow: tsc only treats calls to
// declaration-form never-functions as terminating for control flow.
function failBoth(message: string, code: number): never {
  process.stdout.write(message + NL);
  process.stderr.write(message + NL);
  process.exit(code);
}
const gitTry = (args: readonly string[]): GitTryResult => {
  try {
    const stdout: string = execFileSync("git", [...args], {
      cwd: process.cwd(),
      encoding: "utf8",
      maxBuffer: GIT_MAX_BUFFER,
      stdio: ["ignore", "pipe", "pipe"]
    });
    return { ok: true, stdout: stdout, stderr: "", status: 0 };
  } catch (error) {
    const failure: GitFailure = error as GitFailure;
    const outText: string = failure.stdout == null ? "" : failure.stdout.toString();
    const errText: string = failure.stderr == null ? "" : failure.stderr.toString();
    const st: number | null = failure.status == null ? null : failure.status;
    return { ok: false, stdout: outText, stderr: errText, status: st };
  }
};
const parseArgs = (argv: readonly string[]): ParsedArgs => {
  let check: boolean = false;
  let overwrite: boolean = false;
  let ref: string | null = null;
  let i: number = 0;
  while (i < argv.length) {
    const token: string = argv[i];
    if (token === "--check") {
      check = true;
      i += 1;
    } else if (token === "--overwrite") {
      overwrite = true;
      i += 1;
    } else if (token === "--confirm-unbumped" || token === "--confirm-minor" || token === "--major-decisions" || token === "--origin") {
      if (i + 1 >= argv.length) {
        failBoth("Missing value for " + token, 1);
      }
      i += 2;
    } else if (token === "--resume-paused-merge") {
      i += 1;
    } else if (token.startsWith("--") || (token.startsWith("-") && token.length > 1)) {
      failBoth("Unknown option: " + token, 1);
    } else {
      if (ref !== null) {
        failBoth("Too many positionals: " + token, 1);
      }
      ref = token;
      i += 1;
    }
  }
  if (check && overwrite) {
    failBoth("--check and --overwrite are exclusive", 1);
  }
  const finalRef: string = ref == null ? DEFAULT_REF : ref;
  return { check: check, overwrite: overwrite, ref: finalRef };
};
const ensureRemote = (): void => {
  const got: GitTryResult = gitTry(["config", "--get", "remote.tamdomasource.url"]);
  if (!got.ok) {
    const added: GitTryResult = gitTry(["remote", "add", REMOTE_NAME, CANONICAL_FETCH_URL]);
    if (!added.ok) {
      failBoth("Failed to add " + REMOTE_NAME + ": " + added.stderr.slice(0, 2000), 1);
    }
    const pushed: GitTryResult = gitTry(["remote", "set-url", "--push", REMOTE_NAME, PUSH_BLOCK_URL]);
    if (!pushed.ok) {
      failBoth("Failed to set push URL: " + pushed.stderr.slice(0, 2000), 1);
    }
    return;
  }
  const fetchUrl: string = got.stdout.trim();
  if (fetchUrl !== CANONICAL_FETCH_URL) {
    failBoth("Remote " + REMOTE_NAME + " has non-canonical URL: " + fetchUrl, 1);
  }
};
const handleUnfinishedOp = (cwd: string, incoming: string, isCheck: boolean): void => {
  const gitDirRes: GitTryResult = gitTry(["rev-parse", "--git-dir"]);
  if (!gitDirRes.ok) {
    failBoth("Failed to locate git dir: " + gitDirRes.stderr.slice(0, 2000), 1);
  }
  const gitDirRaw: string = gitDirRes.stdout.trim();
  const gitDir: string = path.isAbsolute(gitDirRaw) ? gitDirRaw : path.join(cwd, gitDirRaw);
  const mergeHead: string = path.join(gitDir, "MERGE_HEAD");
  const cherryHead: string = path.join(gitDir, "CHERRY_PICK_HEAD");
  const rebaseHead: string = path.join(gitDir, "REBASE_HEAD");
  const rebaseMerge: string = path.join(gitDir, "rebase-merge");
  const rebaseApply: string = path.join(gitDir, "rebase-apply");
  const hasMerge: boolean = existsSync(mergeHead);
  const hasCherry: boolean = existsSync(cherryHead);
  const hasRebaseHead: boolean = existsSync(rebaseHead);
  const hasRebaseMerge: boolean = existsSync(rebaseMerge);
  const hasRebaseApply: boolean = existsSync(rebaseApply);
  const anyOp: boolean = hasMerge || hasCherry || hasRebaseHead || hasRebaseMerge || hasRebaseApply;
  if (!anyOp) {
    return;
  }
  if (isCheck) {
    const parts: string[] = [];
    if (hasMerge) {
      parts.push("MERGE_HEAD");
    }
    if (hasCherry) {
      parts.push("CHERRY_PICK_HEAD");
    }
    if (hasRebaseHead) {
      parts.push("REBASE_HEAD");
    }
    if (hasRebaseMerge) {
      parts.push("rebase-merge");
    }
    if (hasRebaseApply) {
      parts.push("rebase-apply");
    }
    failBoth("Unfinished git operation in progress: " + parts.join(", "), 1);
  }
  if (hasMerge && !hasCherry && !hasRebaseHead && !hasRebaseMerge && !hasRebaseApply) {
    let content: string = "";
    try {
      content = readFileSync(mergeHead, "utf8").trim();
    } catch {
      failBoth("Failed to read MERGE_HEAD", 1);
    }
    if (content === incoming) {
      const aborted: GitTryResult = gitTry(["merge", "--abort"]);
      if (!aborted.ok) {
        const detail: string = (aborted.stdout + aborted.stderr).slice(0, 2000);
        failBoth("Merge abort failed: " + detail, 1);
      }
      return;
    }
  }
  failBoth("Unfinished git operation in progress", 1);
};
const readMarker = (cwd: string, incoming: string): MarkerRead => {
  const full: string = path.join(cwd, MARKER_PATH);
  if (!existsSync(full)) {
    return { installed: incoming, hasMarker: false };
  }
  let raw: string = "";
  try {
    raw = readFileSync(full, "utf8");
  } catch {
    failBoth("Failed to read installed marker", 1);
  }
  const trimmed: string = raw.trim();
  if (!isHex40(trimmed)) {
    failBoth("Installed marker is not a 40-hex SHA", 1);
  }
  return { installed: trimmed, hasMarker: true };
};
// Release tree listing: recursive NUL records, one entry per file. A gitlink
// (160000) in a release tree refuses; only release refs pass allowSubmodule
// false.
const readTree = (ref: string, allowSubmodule: boolean): Tree => {
  const res: GitTryResult = gitTry(["ls-tree", "-r", "-z", "--full-tree", ref]);
  if (!res.ok) {
    failBoth("Failed to list tree " + ref + ": " + res.stderr.slice(0, 2000), 1);
  }
  const map: Map<string, TreeEntry> = new Map<string, TreeEntry>();
  for (const record of splitNul(res.stdout)) {
    const tab: number = record.indexOf("\t");
    if (tab === -1) {
      continue;
    }
    const meta: string[] = record.slice(0, tab).split(" ");
    if (meta.length < 3) {
      continue;
    }
    const p: string = record.slice(tab + 1);
    if (meta[0] === "160000" && !allowSubmodule) {
      failBoth("Release tree " + ref + " contains submodule entry: " + p, 1);
    }
    map.set(p, { path: p, mode: meta[0], blob: meta[2] });
  }
  return map;
};
const topSegment = (p: string): string => {
  const slash: number = p.indexOf("/");
  return slash === -1 ? p : p.slice(0, slash);
};
// Protected paths never enter the owned set or a git call: the marker,
// top-level .spec and top-level issues, plus leaf-excluded paths.
const isProtected = (p: string, excluded: ReadonlySet<string>): boolean => {
  if (p === MARKER_PATH) {
    return true;
  }
  const top: string = topSegment(p);
  return top === ".spec" || top === "issues" || excluded.has(p);
};
const reservedPaths = (tree: Tree): Set<string> => {
  const found: Set<string> = new Set<string>();
  for (const p of tree.keys()) {
    if (p === MARKER_PATH) {
      found.add(MARKER_PATH);
      continue;
    }
    const top: string = topSegment(p);
    if (top === ".spec" || top === "issues") {
      found.add(top);
    }
  }
  return found;
};
const entriesEqual = (a: TreeEntry, b: TreeEntry): boolean => {
  return a.mode === b.mode && a.blob === b.blob;
};
const tupleOf = (e: TreeEntry): string => {
  return e.path + NUL + e.mode + NUL + e.blob;
};
// Owned set (D1): (installed ∪ incoming) ∩ (HEAD ∪ incoming) minus protected.
// Per-path rows tested in order, consumer-path before any equality test.
export const planUpdate = (input: PlanInput): UpdatePlan => {
  const owned: Set<string> = new Set<string>();
  for (const p of input.incoming.keys()) {
    if (!isProtected(p, input.excluded)) {
      owned.add(p);
    }
  }
  if (input.installed !== null) {
    for (const p of input.installed.keys()) {
      if (isProtected(p, input.excluded) || owned.has(p)) {
        continue;
      }
      if (input.head.has(p) || input.incoming.has(p)) {
        owned.add(p);
      }
    }
  }
  const refusals: Refusal[] = [];
  const seenReserved: Set<string> = new Set<string>();
  const emitReserved = (tree: Tree): void => {
    for (const p of reservedPaths(tree)) {
      if (!seenReserved.has(p)) {
        seenReserved.add(p);
        refusals.push({ path: p, reason: "reserved" });
      }
    }
  };
  emitReserved(input.incoming);
  if (input.installed !== null) {
    emitReserved(input.installed);
  }
  const operations: Operation[] = [];
  const localEdits: string[] = [];
  const paths: string[] = [...owned].sort();
  for (const p of paths) {
    const h: TreeEntry | undefined = input.head.get(p);
    const n: TreeEntry | undefined = input.incoming.get(p);
    const i: TreeEntry | undefined = input.installed === null ? undefined : input.installed.get(p);
    if (input.installed === null) {
      if (n === undefined) {
        continue;
      }
      if (h === undefined) {
        operations.push({ kind: "write", path: p });
        continue;
      }
      if (entriesEqual(h, n)) {
        continue;
      }
      if (input.shipped !== null && input.shipped.has(tupleOf(h))) {
        operations.push({ kind: "write", path: p });
        continue;
      }
      refusals.push({ path: p, reason: "unmatched-overlap" });
      continue;
    }
    if (h !== undefined && i === undefined && n !== undefined) {
      refusals.push({ path: p, reason: "consumer-path" });
      continue;
    }
    if (n !== undefined && h !== undefined && entriesEqual(h, n)) {
      continue;
    }
    if (h === undefined && i === undefined && n !== undefined) {
      operations.push({ kind: "write", path: p });
      continue;
    }
    if (n !== undefined && i !== undefined) {
      operations.push({ kind: "write", path: p });
      if (h === undefined || !entriesEqual(h, i)) {
        localEdits.push(p);
      }
      continue;
    }
    if (n === undefined && i !== undefined) {
      if (h === undefined) {
        continue;
      }
      operations.push({ kind: "remove", path: p });
      if (!entriesEqual(h, i)) {
        localEdits.push(p);
      }
      continue;
    }
  }
  localEdits.sort();
  refusals.sort((a: Refusal, b: Refusal): number => a.path.localeCompare(b.path));
  return { operations: operations, localEdits: localEdits, refusals: refusals };
};
// Worktree facts gathered once (D7): tracked entries with modes plus a
// porcelain status with the fixed protected-path excludes.
const readWorktree = (): Worktree => {
  const filesRes: GitTryResult = gitTry(["ls-files", "-s", "-z"]);
  if (!filesRes.ok) {
    failBoth("Failed to list tracked files: " + filesRes.stderr.slice(0, 2000), 1);
  }
  const tracked: Set<string> = new Set<string>();
  const types: Map<string, "file" | "dir" | "symlink"> = new Map<string, "file" | "dir" | "symlink">();
  for (const entry of splitNul(filesRes.stdout)) {
    const tab: number = entry.indexOf("\t");
    if (tab === -1) {
      continue;
    }
    const mode: string = entry.slice(0, entry.indexOf(" "));
    const p: string = entry.slice(tab + 1);
    tracked.add(p);
    types.set(p, mode === "120000" ? "symlink" : "file");
  }
  const statusRes: GitTryResult = gitTry(["status", "--porcelain=v1", "-z", "--ignored", "--untracked-files=all", "--", ".", ":(exclude).spec", ":(exclude)issues"]);
  if (!statusRes.ok) {
    failBoth("Failed to read worktree status: " + statusRes.stderr.slice(0, 2000), 1);
  }
  const untracked: Set<string> = new Set<string>();
  const ignored: Set<string> = new Set<string>();
  const dirty: Set<string> = new Set<string>();
  const records: string[] = statusRes.stdout.split(NUL);
  let k: number = 0;
  while (k < records.length) {
    const rec: string = records[k];
    k += 1;
    if (rec.length < 4) {
      continue;
    }
    const xy: string = rec.slice(0, 2);
    let p: string = rec.slice(3);
    if (xy.includes("R") || xy.includes("C")) {
      k += 1;
    }
    while (p.endsWith("/") && p.length > 1) {
      p = p.slice(0, p.length - 1);
    }
    if (p.length === 0) {
      continue;
    }
    if (xy === "??") {
      untracked.add(p);
    } else if (xy === "!!") {
      ignored.add(p);
    } else {
      dirty.add(p);
      continue;
    }
    if (!types.has(p)) {
      const full: string = path.join(process.cwd(), p);
      let kind: "file" | "dir" | "symlink" = "file";
      try {
        const st = lstatSync(full);
        kind = st.isSymbolicLink() ? "symlink" : st.isDirectory() ? "dir" : "file";
      } catch {
        kind = "file";
      }
      types.set(p, kind);
    }
  }
  return { tracked: tracked, untracked: untracked, ignored: ignored, dirty: dirty, types: types };
};
// Clash refusals (D7): entries under P/, a non-directory ancestor entry of P,
// or an untracked/ignored entry at a write path; then dirty at an op path.
// Entries the same plan removes do not count.
export const refuseWorktreeClashes = (ops: readonly Operation[], worktree: Worktree): Refusal[] => {
  const removed: Set<string> = new Set<string>();
  for (const op of ops) {
    if (op.kind === "remove") {
      removed.add(op.path);
    }
  }
  const entries: Set<string> = new Set<string>();
  for (const p of worktree.tracked) {
    if (!removed.has(p)) {
      entries.add(p);
    }
  }
  for (const p of worktree.untracked) {
    if (!removed.has(p)) {
      entries.add(p);
    }
  }
  for (const p of worktree.ignored) {
    if (!removed.has(p)) {
      entries.add(p);
    }
  }
  const entryDirs: Set<string> = new Set<string>();
  for (const p of entries) {
    let idx: number = p.indexOf("/");
    while (idx !== -1) {
      entryDirs.add(p.slice(0, idx));
      idx = p.indexOf("/", idx + 1);
    }
  }
  const refusals: Refusal[] = [];
  for (const op of ops) {
    const p: string = op.path;
    if (entryDirs.has(p)) {
      refusals.push({ path: p, reason: "file-dir-clash" });
      continue;
    }
    let blocked: boolean = false;
    let idx: number = p.indexOf("/");
    while (idx !== -1) {
      const ancestor: string = p.slice(0, idx);
      if (entries.has(ancestor) && worktree.types.get(ancestor) !== "dir") {
        blocked = true;
        break;
      }
      idx = p.indexOf("/", idx + 1);
    }
    if (blocked) {
      refusals.push({ path: p, reason: "file-dir-clash" });
      continue;
    }
    if (op.kind === "write" && (worktree.untracked.has(p) || worktree.ignored.has(p))) {
      refusals.push({ path: p, reason: "file-dir-clash" });
      continue;
    }
    if (worktree.dirty.has(p)) {
      refusals.push({ path: p, reason: "dirty" });
    }
  }
  refusals.sort((a: Refusal, b: Refusal): number => a.path.localeCompare(b.path));
  return refusals;
};
// Provenance (D5): deepen a shallow clone once, then walk first parents from
// incoming to the genesis inclusive, collecting path/mode/blob tuples whose
// path is in the requested set.
export const readShippedTuples = (incoming: string, genesis: string, paths: ReadonlySet<string>): ReadonlySet<string> => {
  const shipped: Set<string> = new Set<string>();
  if (paths.size === 0) {
    return shipped;
  }
  const shallowRes: GitTryResult = gitTry(["rev-parse", "--is-shallow-repository"]);
  if (!shallowRes.ok) {
    failBoth("Failed to check shallow state: " + shallowRes.stderr.slice(0, 2000), 1);
  }
  if (shallowRes.stdout.trim() === "true") {
    const deepened: GitTryResult = gitTry(["fetch", "--unshallow", REMOTE_NAME]);
    if (!deepened.ok) {
      failBoth("Shallow clone missing release history; unshallow failed: " + (deepened.stdout + deepened.stderr).slice(0, 2000), 1);
    }
  }
  let cur: string = incoming;
  while (true) {
    const treeRes: GitTryResult = gitTry(["ls-tree", "-r", "-z", cur]);
    if (!treeRes.ok) {
      failBoth("Missing object reading release history at " + cur + ": " + treeRes.stderr.slice(0, 2000), 1);
    }
    for (const record of splitNul(treeRes.stdout)) {
      const tab: number = record.indexOf("\t");
      if (tab === -1) {
        continue;
      }
      const meta: string[] = record.slice(0, tab).split(" ");
      if (meta.length < 3) {
        continue;
      }
      const p: string = record.slice(tab + 1);
      if (paths.has(p)) {
        shipped.add(p + NUL + meta[0] + NUL + meta[2]);
      }
    }
    if (cur === genesis) {
      break;
    }
    const catRes: GitTryResult = gitTry(["cat-file", "-p", cur]);
    if (!catRes.ok) {
      failBoth("Cannot read commit " + cur + " walking release history to genesis " + genesis + ": " + catRes.stderr.slice(0, 2000), 1);
    }
    let parent: string | null = null;
    for (const line of catRes.stdout.split(NL)) {
      if (line.startsWith("parent ")) {
        parent = line.slice(7).trim();
        break;
      }
    }
    if (parent === null) {
      failBoth("Release history ended at " + cur + " before reaching genesis " + genesis, 1);
    }
    cur = parent;
  }
  return shipped;
};
const needsInstall = (incoming: string, cwd: string): boolean => {
  const diffRes: GitTryResult = gitTry(["diff", "--quiet", "HEAD", incoming, "--", "bun.lock"]);
  if (!diffRes.ok) {
    if (diffRes.status === 1) {
      return true;
    }
    failBoth("Failed to compare bun.lock: " + diffRes.stderr.slice(0, 2000), 1);
  }
  const nm: string = path.join(cwd, "node_modules");
  if (!existsSync(nm)) {
    return true;
  }
  return false;
};
const runInstall = (cwd: string): void => {
  const result = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], {
    cwd: cwd,
    stdio: "inherit",
    encoding: "utf8"
  });
  if (result.error !== undefined) {
    const msg: string = result.error.message;
    failBoth(msg + NL + RECOVERY_COMMAND, 1);
  }
  const code: number | null = result.status;
  if (code !== 0) {
    failBoth("bun install failed (exit " + String(code) + ")" + NL + RECOVERY_COMMAND, 1);
  }
};
const writeMarker = (cwd: string, incoming: string): void => {
  const full: string = path.join(cwd, MARKER_PATH);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, incoming + NL, "utf8");
};
const captureMarker = (cwd: string): PriorMarker => {
  const full: string = path.join(cwd, MARKER_PATH);
  const bytes: string | null = existsSync(full) ? readFileSync(full, "utf8") : null;
  const listed: GitTryResult = gitTry(["ls-files", "-z", "--", MARKER_PATH]);
  const tracked: boolean = listed.ok && splitNul(listed.stdout).length > 0;
  return { bytes: bytes, tracked: tracked };
};
// D10: on staging or commit failure put the prior marker state back in the
// worktree and index; other staged changes stay for the recovery command.
const restoreMarker = (cwd: string, prior: PriorMarker): void => {
  if (prior.tracked) {
    gitTry(["restore", "--source=HEAD", "--staged", "--", MARKER_PATH]);
  } else {
    gitTry(["rm", "-fq", "--cached", "--", MARKER_PATH]);
  }
  const full: string = path.join(cwd, MARKER_PATH);
  if (prior.bytes === null) {
    rmSync(full, { force: true });
  } else {
    writeFileSync(full, prior.bytes, "utf8");
  }
};
const getStagedCount = (): number => {
  const res: GitTryResult = gitTry(["diff", "--cached", "--name-only", "-z"]);
  if (!res.ok) {
    failBoth("Failed to count staged files: " + res.stderr.slice(0, 2000), 1);
  }
  return splitNul(res.stdout).length;
};
const printRefusalsAndExit = (refusals: readonly Refusal[]): never => {
  const lines: string[] = refusals.map((r: Refusal): string => "refusal: " + r.path + " " + r.reason);
  failBoth(lines.join(NL), 1);
};
export const runUpdateWithGenesis = (genesis: string): void => {
  const args: ParsedArgs = parseArgs(process.argv.slice(2));
  const cwd: string = process.cwd();
  ensureRemote();
  const fetchRes: GitTryResult = gitTry(["fetch", REMOTE_NAME]);
  if (!fetchRes.ok) {
    failBoth("Fetch failed: " + (fetchRes.stdout + fetchRes.stderr).slice(0, 2000), 1);
  }
  const revRes: GitTryResult = gitTry(["rev-parse", args.ref]);
  if (!revRes.ok) {
    failBoth("Unknown ref: " + args.ref + ": " + revRes.stderr.slice(0, 2000), 1);
  }
  const incoming: string = revRes.stdout.trim();
  if (!isHex40(incoming)) {
    failBoth("Ref did not resolve to a SHA: " + args.ref, 1);
  }
  const incomingTree: Tree = readTree(incoming, false);
  const incomingReserved: string[] = [...reservedPaths(incomingTree)].sort();
  if (incomingReserved.length > 0) {
    printRefusalsAndExit(incomingReserved.map((p: string): Refusal => ({ path: p, reason: "reserved" })));
  }
  handleUnfinishedOp(cwd, incoming, args.check);
  const marker: MarkerRead = readMarker(cwd, incoming);
  const hasMarker: boolean = marker.hasMarker;
  const installed: string = marker.installed;
  const installedTree: Tree | null = !hasMarker ? null : installed === incoming ? incomingTree : readTree(installed, false);
  if (installedTree !== null) {
    const installedReserved: string[] = [...reservedPaths(installedTree)].sort();
    if (installedReserved.length > 0) {
      printRefusalsAndExit(installedReserved.map((p: string): Refusal => ({ path: p, reason: "reserved" })));
    }
  }
  const headRes: GitTryResult = gitTry(["rev-parse", "HEAD"]);
  if (!headRes.ok) {
    failBoth("Failed to read HEAD: " + headRes.stderr.slice(0, 2000), 1);
  }
  const recordedHead: string = headRes.stdout.trim();
  if (!isHex40(recordedHead)) {
    failBoth("HEAD is not a SHA", 1);
  }
  const headTree: Tree = readTree("HEAD", true);
  const indexRes: GitTryResult = gitTry(["diff", "--cached", "--quiet"]);
  if (!indexRes.ok) {
    const stagedRes: GitTryResult = gitTry(["diff", "--cached", "--name-only"]);
    const stagedList: string = stagedRes.ok ? splitLines(stagedRes.stdout).join(", ") : "";
    const suffix: string = stagedList === "" ? "" : ": " + stagedList;
    failBoth("Index is not empty" + suffix, 1);
  }
  let shipped: ReadonlySet<string> | null = null;
  if (installedTree === null) {
    const differing: Set<string> = new Set<string>();
    for (const [p, n] of incomingTree) {
      const h: TreeEntry | undefined = headTree.get(p);
      if (h !== undefined && !entriesEqual(h, n)) {
        differing.add(p);
      }
    }
    if (differing.size > 0) {
      shipped = readShippedTuples(incoming, genesis, differing);
    }
  }
  const plan: UpdatePlan = planUpdate({ head: headTree, incoming: incomingTree, installed: installedTree, shipped: shipped, excluded: new Set<string>() });
  if (plan.refusals.length > 0) {
    printRefusalsAndExit(plan.refusals);
  }
  let refusals: Refusal[] = plan.refusals;
  if (plan.operations.length > 0) {
    const worktree: Worktree = readWorktree();
    const clashes: Refusal[] = refuseWorktreeClashes(plan.operations, worktree);
    if (clashes.length > 0) {
      refusals = plan.refusals.concat(clashes);
      refusals.sort((a: Refusal, b: Refusal): number => a.path.localeCompare(b.path));
    }
  }
  if (refusals.length > 0) {
    printRefusalsAndExit(refusals);
  }
  if (args.check) {
    for (const op of plan.operations) {
      if (op.kind === "write") {
        outLine("write: " + op.path);
      }
    }
    for (const op of plan.operations) {
      if (op.kind === "remove") {
        outLine("remove: " + op.path);
      }
    }
    for (const p of plan.localEdits) {
      outLine("local-edit: " + p);
    }
    process.exit(0);
  }
  if (hasMarker && installed === incoming && plan.operations.length === 0 && plan.localEdits.length === 0) {
    outLine("Already at " + incoming + ", nothing to do.");
    process.exit(0);
  }
  if (!args.overwrite && plan.localEdits.length > 0) {
    failBoth(plan.localEdits.join(NL) + NL + SEED_LINE, 2);
  }
  if (plan.operations.length > 0) {
    const dir: string = mkdtempSync(path.join(tmpdir(), "factory-pathspec-"));
    const listFile: string = path.join(dir, "paths");
    try {
      writeFileSync(listFile, plan.operations.map((op: Operation): string => op.path).join(NUL) + NUL, "utf8");
      const coRes: GitTryResult = gitTry(["--literal-pathspecs", "checkout", "--no-overlay", incoming, "--pathspec-from-file=" + listFile, "--pathspec-file-nul"]);
      if (!coRes.ok) {
        failBoth("Checkout failed: " + (coRes.stdout + coRes.stderr).slice(0, 2000), 1);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  if (needsInstall(incoming, cwd)) {
    runInstall(cwd);
  }
  const prior: PriorMarker = captureMarker(cwd);
  writeMarker(cwd, incoming);
  const addRes: GitTryResult = gitTry(["add", "--", MARKER_PATH]);
  if (!addRes.ok) {
    restoreMarker(cwd, prior);
    failBoth("Stage failed: " + addRes.stderr.slice(0, 2000) + NL + RECOVERY_COMMAND, 1);
  }
  const headNowRes: GitTryResult = gitTry(["rev-parse", "HEAD"]);
  if (!headNowRes.ok) {
    failBoth("Failed to re-read HEAD: " + headNowRes.stderr.slice(0, 2000), 1);
  }
  const headNow: string = headNowRes.stdout.trim();
  if (headNow !== recordedHead) {
    failBoth("HEAD moved during update", 1);
  }
  const stagedCount: number = getStagedCount();
  if (stagedCount === 0) {
    failBoth("Nothing staged, aborting commit", 1);
  }
  const firstLine: string = "framework: update to release " + incoming + " (" + String(stagedCount) + " files)";
  let commitRes: GitTryResult;
  if (args.overwrite && plan.localEdits.length > 0) {
    // The edit list can exceed MAX_ARG_STRLEN on large adoptions (measured:
    // E2BIG at ~393KB), so the body travels via a temp file, not -m.
    const dir: string = mkdtempSync(path.join(tmpdir(), "factory-body-"));
    const bodyFile: string = path.join(dir, "body.txt");
    try {
      writeFileSync(bodyFile, firstLine + NL + NL + "Overwrote local edits:" + NL + plan.localEdits.join(NL) + NL, "utf8");
      commitRes = gitTry(["commit", "-F", bodyFile]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  } else {
    commitRes = gitTry(["commit", "-m", firstLine]);
  }
  if (!commitRes.ok) {
    restoreMarker(cwd, prior);
    failBoth("Commit failed: " + (commitRes.stdout + commitRes.stderr).slice(0, 2000) + NL + RECOVERY_COMMAND, 1);
  }
  outLine("Updated to " + incoming + " (" + String(stagedCount) + " files).");
  process.exit(0);
};
try {
  if (import.meta.main) {
    runUpdateWithGenesis(RELEASE_GENESIS);
  }
} catch (error) {
  const message: string = error instanceof Error ? error.message : String(error);
  process.stdout.write("Error: " + message + NL);
  process.stderr.write("Error: " + message + NL);
  process.exit(1);
}
