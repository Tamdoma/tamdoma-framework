#!/usr/bin/env bun
// Snapshot updater for framework releases.
// Dependency-free: node builtins only, git and bun as subprocesses.
import { execFileSync, spawnSync } from "node:child_process";
import type { SpawnSyncReturns } from "node:child_process";
import { closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { SHARED_ROOT_PATHS, buildStagedLock, planSharedRoot } from "./root-files";
import type { SharedResult, SharedPlan, SharedStop } from "./root-files";
import { RESERVED_DEV_PATHS } from "./reserved-dev-paths";
const SHARED_SET: ReadonlySet<string> = new Set<string>(SHARED_ROOT_PATHS);
const CANONICAL_FETCH_URL: string = "https://github.com/Tamdoma/tamdoma-framework.git";
const PUSH_BLOCK_URL: string = "no_push://tamdomasource";
const DEFAULT_REF: string = "tamdomasource/release";
const REMOTE_NAME: string = "tamdomasource";
const MARKER_PATH: string = ".claude/installed-release";
// Single reserved-path record: isProtected/reservedPaths and the fixture publisher read it.
export const RESERVED_PATHS: readonly string[] = [MARKER_PATH, ".spec", "issues"];
const RELEASE_GENESIS: string = "b8026b2b444f4c860851be637ad91b706f0a4ac7";
const SEED_LINE: string = "Run /seed-issue with the diff, then rerun with --overwrite";
const RECOVERY_COMMAND: string = "git diff --cached --name-only -z | git --literal-pathspecs restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul";
const NL: string = String.fromCharCode(10);
const NUL: string = String.fromCharCode(0);
const GIT_MAX_BUFFER: number = 64 * 1024 * 1024;
// Chunk size for the chunked file read of large git outputs; exported so
// the parity fixture can size its multi-chunk premise against the real
// value.
export const HISTORY_CHUNK_BYTES: number = 512 * 1024;
const RUNNER_DIR: string = ".claude/skills/admin-factory-update/scripts/";
const RUNNER_FILE: string = "run-factory-update.ts";
// The rewrite map the rebuilt chain ships (release-only-history D1/D6): a
// flat {<old-sha>: <new-sha>} object the updater reads from the incoming
// release tree while loadReleaseTrees reads the client's worktree copy.
const MAP_PATH: string = RUNNER_DIR + "release-rewrite-map.json";
const NARROWED_REF_SPEC: string = "+refs/heads/release:refs/remotes/" + REMOTE_NAME + "/release";
// Set on the re-executed release runner so it never hands off again for the same release.
const RELEASE_RUNNER_ENV: string = "TAMDOMA_FACTORY_UPDATE_RELEASE_RUNNER";
type GitTryResult = { ok: boolean; stdout: string; stderr: string; status: number | null };
type GitFailure = Error & { status?: number | null; stdout?: string | Uint8Array | null; stderr?: string | Uint8Array | null };
type ParsedArgs = { check: boolean; overwrite: boolean; ref: string };
type MarkerRead = { installed: string; hasMarker: boolean };
export type TreeEntry = { path: string; mode: string; blob: string };
export type Tree = ReadonlyMap<string, TreeEntry>;
export type Operation = { kind: "write"; path: string } | { kind: "remove"; path: string };
export type Refusal = { path: string; reason: "file-dir-clash" | "unmatched-overlap" | "dirty" | "reserved" };
export type UpdatePlan = { operations: Operation[]; localEdits: string[]; unresolvedRetired: string[]; refusals: Refusal[] };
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
// Every failure line goes to stderr exactly once; stdout stays exit-0 output.
function failBoth(message: string, code: number): never {
  process.stderr.write(message + NL);
  process.exit(code);
}
// Blob-exact text read (D2): odd bytes and CRLF survive untouched.
const readBlobText = (blob: string): string => {
  const res: GitTryResult = gitTry(["cat-file", "blob", blob]);
  if (!res.ok) {
    failBoth("Failed to read blob " + blob + ": " + res.stderr.slice(0, 2000), 1);
  }
  return res.stdout;
};
const gitTry = (args: readonly string[], cwd?: string): GitTryResult => {
  try {
    const stdout: string = execFileSync("git", [...args], {
      cwd: cwd ?? process.cwd(),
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
    return { ok: false, stdout: outText, stderr: errText === "" ? failure.message : errText, status: st };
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
// Parses a rewrite-map JSON object into old->new SHA pairs. A missing or
// non-object map is the empty translation (D5 covers every unmapped SHA);
// a malformed entry throws because a corrupt release must never silently
// translate to identity. Throws rather than failBoth so importing hooks
// keep the no-exit contract of loadReleaseTrees.
const parseRewriteMap = (text: string): Record<string, string> => {
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return {};
  }
  const map: Record<string, string> = {};
  for (const key of Object.keys(parsed as Record<string, unknown>)) {
    const value: unknown = (parsed as Record<string, unknown>)[key];
    if (!isHex40(key) || typeof value !== "string" || !isHex40(value)) {
      throw new Error("Rewrite map entry is not a SHA pair: " + key.slice(0, 80));
    }
    map[key] = value as string;
  }
  return map;
};
// Narrows the remote to the release ref (release-only-history): exactly one
// fetch refspec replacing any wildcard, and tagOpt --no-tags, so every fetch
// — the first fetch, regular fetches and unshallow alike — pulls release
// objects only.
const narrowRemote = (): void => {
  // --replace-all collapses every existing value (the wildcard included)
  // into the one narrowed refspec and adds it when absent.
  const written: GitTryResult = gitTry(["config", "--replace-all", "remote." + REMOTE_NAME + ".fetch", NARROWED_REF_SPEC]);
  if (!written.ok) {
    failBoth("Failed to narrow the " + REMOTE_NAME + " refspec: " + written.stderr.slice(0, 2000), 1);
  }
  const tags: GitTryResult = gitTry(["config", "remote." + REMOTE_NAME + ".tagOpt", "--no-tags"]);
  if (!tags.ok) {
    failBoth("Failed to set " + REMOTE_NAME + " tagOpt: " + tags.stderr.slice(0, 2000), 1);
  }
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
    narrowRemote();
    return;
  }
  const fetchUrl: string = got.stdout.trim();
  if (fetchUrl !== CANONICAL_FETCH_URL) {
    failBoth("Remote " + REMOTE_NAME + " has non-canonical URL: " + fetchUrl, 1);
  }
  narrowRemote();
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
// Release tree records: recursive NUL rows, one per file. A gitlink
// (160000) in a release tree refuses; only release refs pass allowSubmodule
// false.
const parseTreeRecords = (stdout: string, ref: string, allowSubmodule: boolean): Tree => {
  const map: Map<string, TreeEntry> = new Map<string, TreeEntry>();
  for (const record of splitNul(stdout)) {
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
      throw new Error("Release tree " + ref + " contains submodule entry: " + p);
    }
    map.set(p, { path: p, mode: meta[0], blob: meta[2] });
  }
  return map;
};
const readTree = (ref: string, allowSubmodule: boolean): Tree => {
  const res: GitTryResult = gitTry(["ls-tree", "-r", "-z", "--full-tree", ref]);
  if (!res.ok) {
    failBoth("Failed to list tree " + ref + ": " + res.stderr.slice(0, 2000), 1);
  }
  try {
    return parseTreeRecords(res.stdout, ref, allowSubmodule);
  } catch (error) {
    failBoth(error instanceof Error ? error.message : String(error), 1);
  }
};
// Release identity for importer processes (D6): same marker and ls-tree
// reads as runUpdateWithGenesis but named errors instead of failBoth, so a
// hook importing this loader can never exit.
export class ReleaseIdentityMissing extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReleaseIdentityMissing";
  }
}
export const loadReleaseTrees = (root: string): { installed: Tree; head: Tree; excluded: ReadonlySet<string> } => {
  const markerPath: string = path.join(root, MARKER_PATH);
  if (!existsSync(markerPath)) {
    throw new ReleaseIdentityMissing("Installed marker absent: " + markerPath);
  }
  let raw: string;
  try {
    raw = readFileSync(markerPath, "utf8");
  } catch (error) {
    const detail: string = error instanceof Error ? error.message : String(error);
    throw new ReleaseIdentityMissing("Installed marker unreadable: " + markerPath + ": " + detail);
  }
  const sha: string = raw.trim();
  if (!isHex40(sha)) {
    throw new ReleaseIdentityMissing("Installed marker is not a 40-hex SHA: " + markerPath);
  }
  // Translate old-chain SHAs through the rewrite map copy the client holds
  // on disk (D6): after a migration the raw marker can name a commit whose
  // objects no longer exist in this repository.
  let resolved: string = sha;
  const mapPath: string = path.join(root, MAP_PATH);
  if (existsSync(mapPath)) {
    let mapText: string;
    try {
      mapText = readFileSync(mapPath, "utf8");
    } catch (error) {
      const detail: string = error instanceof Error ? error.message : String(error);
      throw new ReleaseIdentityMissing("Rewrite map unreadable: " + mapPath + ": " + detail);
    }
    let map: Record<string, string>;
    try {
      map = parseRewriteMap(mapText);
    } catch (error) {
      const detail: string = error instanceof Error ? error.message : String(error);
      throw new ReleaseIdentityMissing("Rewrite map unreadable: " + mapPath + ": " + detail);
    }
    const mapped: string | undefined = map[sha];
    if (mapped !== undefined) {
      resolved = mapped;
    }
  }
  const installedRes: GitTryResult = gitTry(["ls-tree", "-r", "-z", "--full-tree", resolved], root);
  if (!installedRes.ok) {
    throw new ReleaseIdentityMissing("Failed to list installed tree " + resolved + ": " + installedRes.stderr.slice(0, 200));
  }
  let installed: Tree;
  try {
    installed = parseTreeRecords(installedRes.stdout, resolved, false);
  } catch (error) {
    throw new ReleaseIdentityMissing(error instanceof Error ? error.message : String(error));
  }
  const headRes: GitTryResult = gitTry(["ls-tree", "-r", "-z", "--full-tree", "HEAD"], root);
  if (!headRes.ok) {
    throw new ReleaseIdentityMissing("Failed to list HEAD tree: " + headRes.stderr.slice(0, 200));
  }
  let head: Tree;
  try {
    head = parseTreeRecords(headRes.stdout, "HEAD", true);
  } catch (error) {
    throw new ReleaseIdentityMissing(error instanceof Error ? error.message : String(error));
  }
  return { installed: installed, head: head, excluded: new Set<string>(SHARED_ROOT_PATHS) };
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
  return RESERVED_PATHS.indexOf(top) !== -1 || excluded.has(p);
};
// Reserved dev path match (D2): equal to an entry or under it at a slash
// boundary. Near misses such as a sibling directory or a `.bak` suffix
// never match.
const isReservedDevPath = (p: string): boolean =>
  RESERVED_DEV_PATHS.some((d: string): boolean => p === d || p.startsWith(d + "/"));
const reservedPaths = (tree: Tree): Set<string> => {
  const found: Set<string> = new Set<string>();
  for (const p of tree.keys()) {
    if (p === MARKER_PATH) {
      found.add(MARKER_PATH);
      continue;
    }
    const top: string = topSegment(p);
    if (RESERVED_PATHS.indexOf(top) !== -1) {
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
export const ownedPaths = (input: { installed: Tree | null; head: Tree; incoming: Tree; excluded: ReadonlySet<string> }): Set<string> => {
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
  return owned;
};
// Per-path rows tested in order: equality first, then clean add, then
// write with a local edit whenever HEAD and installed differ, an absent
// HEAD entry matching only an absent installed entry.
export const planUpdate = (input: PlanInput): UpdatePlan => {
  const owned: Set<string> = ownedPaths({ installed: input.installed, head: input.head, incoming: input.incoming, excluded: input.excluded });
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
  // Reserved dev paths resolve first, in one pass (D3): every tracked HEAD
  // path under a reserved entry that incoming does not ship is removed
  // once, whatever its provenance, and stays out of the owned loop, of
  // localEdits and of unmatched-overlap refusals. A reserved path incoming
  // still ships keeps today's owned behaviour below.
  const reservedRemovals: Set<string> = new Set<string>();
  for (const p of [...input.head.keys()].sort()) {
    if (isReservedDevPath(p) && !input.incoming.has(p) && !isProtected(p, input.excluded)) {
      reservedRemovals.add(p);
      operations.push({ kind: "remove", path: p });
    }
  }
  const paths: string[] = [...owned].sort();
  for (const p of paths) {
    if (reservedRemovals.has(p)) {
      continue;
    }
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
    if (n !== undefined && h !== undefined && entriesEqual(h, n)) {
      continue;
    }
    if (h === undefined && i === undefined && n !== undefined) {
      operations.push({ kind: "write", path: p });
      continue;
    }
    if (n !== undefined) {
      operations.push({ kind: "write", path: p });
      if (h === undefined || i === undefined || !entriesEqual(h, i)) {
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
  // Retired paths (#255): only previously shipped paths outside owned
  // and protected are candidates. An exact shipped tuple removes it;
  // any other HEAD blob is kept and previewed as unresolved.
  const unresolvedRetired: string[] = [];
  const shippedPaths: Set<string> = new Set<string>(input.shipped === null ? [] : [...input.shipped].map((tuple: string): string => tuple.slice(0, tuple.indexOf(NUL))));
  for (const p of [...input.head.keys()].sort()) {
    if (owned.has(p) || reservedRemovals.has(p) || isProtected(p, input.excluded) || !shippedPaths.has(p)) {
      continue;
    }
    const h: TreeEntry = input.head.get(p) as TreeEntry;
    if (input.shipped !== null && input.shipped.has(tupleOf(h))) {
      operations.push({ kind: "remove", path: p });
    } else {
      unresolvedRetired.push(p);
    }
  }
  localEdits.sort();
  refusals.sort((a: Refusal, b: Refusal): number => a.path.localeCompare(b.path));
  return { operations: operations, localEdits: localEdits, unresolvedRetired: unresolvedRetired, refusals: refusals };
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
// Provenance (D5): deepen a shallow clone once, then read the shipped set
// in a fixed number of git processes: the genesis tree once plus one
// first-parent pass over genesis..incoming whose raw diff records fold the
// post-genesis tuples onto that set. Large outputs travel through a temp
// file read in chunks, never through gitTry's buffered call.
const HISTORY_SEP: number = 0;
// Runs git with stdout redirected to a temp file so no single output is
// bounded by a spawn buffer; returns the file or the failure text.
const gitStdoutToFile = (args: readonly string[]): { file: string | null; err: string } => {
  const dir: string = mkdtempSync(path.join(tmpdir(), "history-out-"));
  const file: string = path.join(dir, "out");
  const fd: number = openSync(file, "w");
  try {
    const res: SpawnSyncReturns<string> = spawnSync("git", args as string[], { stdio: ["ignore", fd, "pipe"], encoding: "utf8" });
    const errText: string = res.stderr === undefined || res.stderr === null ? "" : String(res.stderr);
    if (res.error !== undefined || res.status !== 0) {
      return { file: null, err: errText === "" && res.error !== undefined ? res.error.message : errText };
    }
    return { file: file, err: "" };
  } finally {
    closeSync(fd);
  }
};
// Yields sep-terminated records from a file in fixed-size reads, carrying
// a partial record across chunk boundaries in `pending`.
const readRecords = function* (file: string, sep: number): Generator<string, void, void> {
  const fd: number = openSync(file, "r");
  try {
    const chunk: Buffer = Buffer.allocUnsafe(HISTORY_CHUNK_BYTES);
    let pending: Buffer = Buffer.alloc(0);
    let n: number = readSync(fd, chunk, 0, HISTORY_CHUNK_BYTES, null);
    while (n > 0) {
      let buf: Buffer = pending.length === 0 ? chunk.subarray(0, n) : Buffer.concat([pending, chunk.subarray(0, n)]);
      let cut: number = buf.indexOf(sep);
      while (cut !== -1) {
        if (cut > 0) {
          yield buf.subarray(0, cut).toString("utf8");
        }
        buf = buf.subarray(cut + 1);
        cut = buf.indexOf(sep);
      }
      // buf can alias the reusable chunk; materialize the carried tail so
      // the next readSync cannot overwrite it.
      pending = Buffer.from(buf);
      n = readSync(fd, chunk, 0, HISTORY_CHUNK_BYTES, null);
    }
    if (pending.length > 0) {
      yield pending.toString("utf8");
    }
  } finally {
    closeSync(fd);
    rmSync(path.dirname(file), { recursive: true, force: true });
  }
};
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
  const treeOut = gitStdoutToFile(["ls-tree", "-r", "-z", genesis]);
  if (treeOut.file === null) {
    failBoth("Failed to read release history at genesis " + genesis + ": " + treeOut.err.slice(0, 2000), 1);
  }
  for (const record of readRecords(treeOut.file, HISTORY_SEP)) {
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
  const chainOut = gitStdoutToFile(["rev-list", "--first-parent", incoming]);
  if (chainOut.file === null) {
    failBoth("Failed to read release history at genesis " + genesis + ": " + chainOut.err.slice(0, 2000), 1);
  }
  let onChain: boolean = false;
  for (const record of readRecords(chainOut.file, 10)) {
    if (record === genesis) {
      onChain = true;
      break;
    }
  }
  if (!onChain) {
    failBoth("Genesis " + genesis + " is not on the first-parent release chain of " + incoming, 1);
  }
  const logOut = gitStdoutToFile(["log", "-m", "--first-parent", "--raw", "--no-renames", "--no-abbrev", "-z", "--format=%H", genesis + ".." + incoming]);
  if (logOut.file === null) {
    failBoth("Failed to read release history at genesis " + genesis + ": " + logOut.err.slice(0, 2000), 1);
  }
  // -m --first-parent emits one diff block per commit (the first-parent
  // diff): a 40-hex token, then (:header path) pairs.
  let pendingMeta: string | null = null;
  for (const record of readRecords(logOut.file, HISTORY_SEP)) {
    if (pendingMeta !== null) {
      const p: string = record;
      const meta: string[] = pendingMeta.split(" ");
      if (meta.length >= 5 && paths.has(p)) {
        const status: string = meta[4] as string;
        if (status !== "D") {
          shipped.add(p + NUL + meta[1] + NUL + meta[3]);
        }
      }
      pendingMeta = null;
      continue;
    }
    if (isHex40(record)) {
      continue;
    }
    const head: string = record.startsWith("\n") ? record.slice(1) : record;
    if (head.startsWith(":")) {
      pendingMeta = head.slice(1);
    }
  }
  return shipped;
};
// needsInstall (D6): staged bun.lock differs from HEAD, or node_modules
// missing.
const needsInstall = (cwd: string): boolean => {
  const diffRes: GitTryResult = gitTry(["diff", "--cached", "--quiet", "--", "bun.lock"]);
  if (!diffRes.ok) {
    if (diffRes.status === 1) {
      return true;
    }
    failBoth("Failed to compare bun.lock: " + diffRes.stderr.slice(0, 2000), 1);
  }
  const nm: string = path.join(cwd, "node_modules");
  return !existsSync(nm);
};
// Consumer registry config read for staging (N1); never logged.
const diskText = (cwd: string, rel: string): string | null => {
  const full: string = path.join(cwd, rel);
  if (!existsSync(full)) {
    return null;
  }
  if (!lstatSync(full).isFile()) {
    return null;
  }
  return readFileSync(full, "utf8");
};
// node_modules is rebuilt from the lock every install (updater-install):
// the only form that both drops packages the lock no longer names and
// finishes packages whose scripts never ran. Scripts run for the
// manifest's trustedDependencies only. A failed install removes the
// directory again so the next run still sees it absent.
const runInstall = (cwd: string): void => {
  const nm: string = path.join(cwd, "node_modules");
  rmSync(nm, { recursive: true, force: true });
  const result: SpawnSyncReturns<string> = spawnSync("bun", ["install", "--frozen-lockfile"], {
    cwd: cwd,
    stdio: ["inherit", "pipe", "pipe"],
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER
  });
  if (result.error !== undefined) {
    rmSync(nm, { recursive: true, force: true });
    const msg: string = result.error.message;
    failBoth(msg + NL + RECOVERY_COMMAND, 1);
  }
  const code: number | null = result.status;
  if (code !== 0) {
    process.stderr.write(result.stdout);
    process.stderr.write(result.stderr);
    rmSync(nm, { recursive: true, force: true });
    failBoth("bun install failed (exit " + String(code) + ")" + NL + RECOVERY_COMMAND, 1);
  }
  // Success-path install output goes to stderr alone: stdout is exit-0
  // result lines only, so install noise can never strand on stdout when a
  // later step fails (harness-owns-empty-stdout).
  process.stderr.write(result.stdout);
  process.stderr.write(result.stderr);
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
// A buggy installed updater cannot apply its own fix, so the release's
// updater runs instead whenever its scripts differ from the running copy.
const runReleaseRunner = (cwd: string, incoming: string, incomingTree: Tree): void => {
  const entries: TreeEntry[] = [...incomingTree.values()].filter((e: TreeEntry): boolean => e.path.startsWith(RUNNER_DIR));
  if (process.env[RELEASE_RUNNER_ENV] === incoming || !entries.some((e: TreeEntry): boolean => e.path === RUNNER_DIR + RUNNER_FILE)) {
    return;
  }
  const texts: Map<string, string> = new Map<string, string>(entries.map((e: TreeEntry): [string, string] => [e.path.slice(RUNNER_DIR.length), readBlobText(e.blob)]));
  // Only a release runner that honors the guard takes over; older generations never do.
  if (!(texts.get(RUNNER_FILE) as string).includes(RELEASE_RUNNER_ENV)) {
    return;
  }
  // The handover exists for updater code: non-.ts files under the scripts
  // dir are data the runner reads from the incoming tree itself (the
  // rewrite map), so their absence beside the running copy is no reason to
  // delegate.
  const differs: boolean = [...texts].some(([rel, text]: [string, string]): boolean => {
    if (!rel.endsWith(".ts")) {
      return false;
    }
    const local: string = path.join(import.meta.dir, rel);
    return !existsSync(local) || readFileSync(local, "utf8") !== text;
  });
  if (!differs) {
    return;
  }
  const dir: string = mkdtempSync(path.join(tmpdir(), "factory-update-runner-"));
  try {
    for (const [rel, text] of texts) {
      const target: string = path.join(dir, rel);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, text, "utf8");
    }
    // The parent enforces decision 3a at the delegation boundary: the
    // banner's stream depends on the outcome, so nothing is written before
    // the child exits. Older children write failure text to both streams,
    // so on a non-zero exit stdout is filtered against the captured stderr
    // instead of forwarded verbatim: mirrored copies would duplicate the
    // failure text, and writing any of it to stdout would break the empty
    // stdout contract. stdin is inherited so a delegated install reads the
    // caller's input.
    const child: SpawnSyncReturns<string> = spawnSync(process.execPath, [path.join(dir, RUNNER_FILE)].concat(process.argv.slice(2)), {
      cwd: cwd,
      stdio: ["inherit", "pipe", "pipe"],
      encoding: "utf8",
      maxBuffer: GIT_MAX_BUFFER,
      env: { ...process.env, [RELEASE_RUNNER_ENV]: incoming },
    });
    if (child.error !== undefined) {
      failBoth("Release updater failed to start: " + child.error.message, 1);
    }
    const banner: string = "Running the release updater from " + incoming + "." + NL;
    if (child.status === 0) {
      process.stdout.write(banner);
      process.stdout.write(child.stdout);
      process.stderr.write(child.stderr);
    } else {
      process.stderr.write(banner);
      // Mirrored-generation children write failure text to both streams,
      // so stdout lines already present in stderr are dropped as duplicates
      // while stdout-unique diagnostics are forwarded once, ahead of the
      // stderr body they preceded in stream order.
      const stderrLines: Set<string> = new Set<string>(child.stderr.split(NL));
      const stdoutLines: string[] = child.stdout.split(NL);
      const stdoutBody: readonly string[] = stdoutLines[stdoutLines.length - 1] === "" ? stdoutLines.slice(0, -1) : stdoutLines;
      for (const line of stdoutBody) {
        if (!stderrLines.has(line)) {
          process.stderr.write(line + NL);
        }
      }
      process.stderr.write(child.stderr);
    }
    process.exitCode = child.status === null ? 1 : child.status;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  process.exit();
};
const printRefusalsAndExit = (refusals: readonly Refusal[]): never => {
  const lines: string[] = refusals.map((r: Refusal): string => "refusal: " + r.path + " " + r.reason);
  failBoth(lines.join(NL), 1);
};
// Accepted local edits (the accept-covered-edits leaf): the file lists
// {path, reason} entries for local edits the release already covers;
// those paths take the release version and their reasons join the commit
// body instead of stopping the run. Exclusivity and the marker gate fire
// in run order ahead of this read; validation here runs against the
// computed plan. Duplicates dedupe silently into the returned map.
const readAcceptedEdits = (acceptFile: string, plan: UpdatePlan): Map<string, string> => {
  let raw: string = "";
  try {
    raw = readFileSync(acceptFile, "utf8");
  } catch (error) {
    const detail: string = error instanceof Error ? error.message : String(error);
    failBoth("FRAMEWORK_UPDATE_ACCEPT file " + acceptFile + " unreadable: " + detail, 1);
  }
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    failBoth("FRAMEWORK_UPDATE_ACCEPT file " + acceptFile + " is not valid JSON", 1);
  }
  if (!Array.isArray(parsed)) {
    failBoth("FRAMEWORK_UPDATE_ACCEPT file " + acceptFile + " is not a JSON list of {path, reason} entries", 1);
  }
  type Entry = { path: string; reason: string };
  const entries: Entry[] = [];
  for (let i: number = 0; i < parsed.length; i++) {
    const item: unknown = parsed[i];
    const shaped: boolean = typeof item === "object" && item !== null && !Array.isArray(item) && typeof (item as Record<string, unknown>)["path"] === "string" && typeof (item as Record<string, unknown>)["reason"] === "string";
    if (!shaped) {
      failBoth("FRAMEWORK_UPDATE_ACCEPT entry " + String(i) + " is not a {path, reason} object", 1);
    }
    entries.push({ path: (item as Record<string, unknown>)["path"] as string, reason: (item as Record<string, unknown>)["reason"] as string });
  }
  const localSet: Set<string> = new Set<string>(plan.localEdits);
  const accepted: Map<string, string> = new Map<string, string>();
  for (const entry of entries) {
    if (entry.reason.trim().length === 0) {
      failBoth("FRAMEWORK_UPDATE_ACCEPT entry " + entry.path + " has a blank reason", 1);
    }
    if (!localSet.has(entry.path)) {
      failBoth("FRAMEWORK_UPDATE_ACCEPT entry " + entry.path + " is not a local edit in this run", 1);
    }
    accepted.set(entry.path, entry.reason);
  }
  return accepted;
};
export const runUpdateWithGenesis = (genesis: string): void => {
  const args: ParsedArgs = parseArgs(process.argv.slice(2));
  const acceptEnv: string | undefined = process.env["FRAMEWORK_UPDATE_ACCEPT"];
  const acceptFile: string | null = acceptEnv === undefined ? null : acceptEnv;
  if (acceptFile !== null && args.check) {
    failBoth("FRAMEWORK_UPDATE_ACCEPT and --check are exclusive", 1);
  }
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
  // The rewrite map rides in the incoming release tree (D6): a migration
  // run is exactly when the client disk does not yet hold it. Translation
  // is identity for absent entries (D5) and applies to the genesis and the
  // installed marker for tree reads alone — comparisons keep the raw SHA.
  const mapEntry: TreeEntry | undefined = incomingTree.get(MAP_PATH);
  const rewriteMap: Record<string, string> = mapEntry === undefined ? {} : parseRewriteMap(readBlobText(mapEntry.blob));
  const translate = (sha: string): string => {
    const mapped: string | undefined = rewriteMap[sha];
    return mapped === undefined ? sha : mapped;
  };
  const chainGenesis: string = translate(genesis);
  const marker: MarkerRead = readMarker(cwd, incoming);
  if (acceptFile !== null && !marker.hasMarker) {
    failBoth("FRAMEWORK_UPDATE_ACCEPT is set but no installed release is recorded", 1);
  }
  // The empty gate trails the no-marker gate: a set-but-empty variable is
  // set, so a markerless consumer hears the missing-marker diagnosis first.
  if (acceptFile === "") {
    failBoth("FRAMEWORK_UPDATE_ACCEPT is set but empty", 1);
  }
  runReleaseRunner(cwd, incoming, incomingTree);
  const hasMarker: boolean = marker.hasMarker;
  const installed: string = marker.installed;
  const installedTree: Tree | null = !hasMarker ? null : installed === incoming ? incomingTree : readTree(translate(installed), false);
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
  // Provenance (D2, R6, R7, #255): one walk over the retired candidates
  // union, on markerless runs, the differing incoming paths; every
  // walked tuple blob is read once via the cache and deduped per path.
  // Reserved dev paths absent from incoming skip the walk entirely: the
  // planner removes them with no shipped lookup and no shipped tuples.
  // Identical shared entries need no provenance (R5), and shipped
  // tuples are the sole filter: a verbatim old-release file at HEAD is a
  // shipped tuple, so adoption survives while a never-shipped blob has
  // no tuple and still refuses.
  const retiredCandidates: Set<string> = new Set<string>();
  {
    const owned: Set<string> = ownedPaths({ installed: installedTree, head: headTree, incoming: incomingTree, excluded: SHARED_SET });
    for (const p of headTree.keys()) {
      if (!owned.has(p) && !isProtected(p, SHARED_SET) && !(isReservedDevPath(p) && !incomingTree.has(p))) {
        retiredCandidates.add(p);
      }
    }
  }
  let shipped: ReadonlySet<string> | null = null;
  const shippedTexts: Map<string, string[]> = new Map<string, string[]>();
  {
    const wanted: Set<string> = new Set<string>(retiredCandidates);
    if (installedTree === null) {
      for (const [p, n] of incomingTree) {
        const h: TreeEntry | undefined = headTree.get(p);
        if (h === undefined) {
          continue;
        }
        if (!entriesEqual(h, n)) {
          wanted.add(p);
        }
      }
    }
    if (wanted.size > 0) {
      const tuples: ReadonlySet<string> = readShippedTuples(incoming, chainGenesis, wanted);
      shipped = tuples;
      const blobCache: Map<string, string> = new Map<string, string>();
      for (const t of tuples) {
        const parts: string[] = t.split(NUL);
        const blob: string = parts[2] === undefined ? "" : parts[2];
        if (blob.length > 0 && !blobCache.has(blob)) {
          blobCache.set(blob, readBlobText(blob));
        }
      }
      if (installedTree === null) {
        for (const t of tuples) {
          const parts: string[] = t.split(NUL);
          const p: string = parts[0] === undefined ? "" : parts[0];
          const blob: string = parts[2] === undefined ? "" : parts[2];
          if (!SHARED_SET.has(p)) {
            continue;
          }
          const text: string | undefined = blobCache.get(blob);
          if (text === undefined) {
            continue;
          }
          const list: string[] = shippedTexts.get(p) ?? [];
          if (!list.includes(text)) {
            list.push(text);
          }
          shippedTexts.set(p, list);
        }
      }
    }
  }
  const plan: UpdatePlan = planUpdate({ head: headTree, incoming: incomingTree, installed: installedTree, shipped: shipped, excluded: SHARED_SET });
  const accepted: Map<string, string> = acceptFile === null ? new Map<string, string>() : readAcceptedEdits(acceptFile, plan);
  const remainingEdits: string[] = plan.localEdits.filter((p: string): boolean => !accepted.has(p));
  handleUnfinishedOp(cwd, incoming, args.check);
  const indexRes: GitTryResult = gitTry(["diff", "--cached", "--quiet"]);
  if (!indexRes.ok) {
    const stagedRes: GitTryResult = gitTry(["diff", "--cached", "--name-only"]);
    const stagedList: string = stagedRes.ok ? splitLines(stagedRes.stdout).join(", ") : "";
    const suffix: string = stagedList === "" ? "" : ": " + stagedList;
    failBoth("Index is not empty" + suffix, 1);
  }
  // Post-abort marker truth: git merge --autostash stashes a dirty tracked
  // marker and the abort restores it after validation already read the
  // clean bytes, so the file is re-read here. A plan computed against the
  // wrong installed release never applies.
  {
    const full: string = path.join(cwd, MARKER_PATH);
    const postAbort: string | null = existsSync(full) ? readFileSync(full, "utf8").trim() : null;
    if (postAbort === null) {
      if (hasMarker) {
        failBoth("Marker changed during the merge abort: rerun /admin-factory-update", 1);
      }
    } else if (!isHex40(postAbort)) {
      failBoth("Installed marker is not a 40-hex SHA", 1);
    } else if (!hasMarker || postAbort !== installed) {
      failBoth("Marker changed during the merge abort: rerun /admin-factory-update", 1);
    }
  }
  if (plan.refusals.length > 0) {
    printRefusalsAndExit(plan.refusals);
  }
  const textOf = (tree: Tree): Map<string, string> => {
    const out: Map<string, string> = new Map<string, string>();
    for (const p of SHARED_ROOT_PATHS) {
      const e: TreeEntry | undefined = tree.get(p);
      if (e !== undefined) {
        out.set(p, readBlobText(e.blob));
      }
    }
    return out;
  };
  const headTexts: Map<string, string> = textOf(headTree);
  const installedTexts: Map<string, string> | null = installedTree === null ? null : textOf(installedTree);
  const incomingTexts: Map<string, string> = textOf(incomingTree);
  const shared: SharedPlan = planSharedRoot({ head: headTexts, installed: installedTexts, incoming: incomingTexts, shippedTexts: shippedTexts, overwrite: args.overwrite });
  const worktree: Worktree = readWorktree();
  // Seed-once disk presence (D4): a seed path that exists on disk
  // (tracked, untracked or ignored) is left unmodified and unstaged.
  const sharedResults: SharedResult[] = shared.results.map((r: SharedResult): SharedResult => {
    if (r.kind === "write" && r.note === "seed-created" && existsSync(path.join(cwd, r.path))) {
      return { kind: "unchanged", path: r.path, note: "seed-skipped" };
    }
    return r;
  });
  const sharedOps: Operation[] = sharedResults.filter((r: SharedResult): boolean => r.kind !== "unchanged").map((r: SharedResult): Operation => ({ kind: r.kind === "remove" ? "remove" : "write", path: r.path }));
  // A lock result marked for staged finishing counts as a write for the
  // dirty-worktree refusal: bun may produce bytes that differ from HEAD's
  // lock, so an uncommitted bun.lock must not be silently overwritten.
  const lockStaged: boolean = sharedResults.some((r: SharedResult): boolean => r.note.startsWith("lock-staged:"));
  if (lockStaged && !sharedOps.some((op: Operation): boolean => op.path === "bun.lock")) {
    sharedOps.push({ kind: "write", path: "bun.lock" });
  }
  const refusals: Refusal[] = refuseWorktreeClashes(plan.operations.concat(sharedOps), worktree);
  // Shared dir/symlink clashes (D7): HEAD dir entries or a mode-120000
  // entry, or an on-disk dir/symlink at a shared path, refuse; --overwrite
  // clears none.
  const seenRefusal: Set<string> = new Set<string>(refusals.map((r: Refusal): string => r.path + NUL + r.reason));
  for (const p of SHARED_ROOT_PATHS) {
    const he: TreeEntry | undefined = headTree.get(p);
    const headClash: boolean = (he !== undefined && he.mode === "120000") || [...headTree.keys()].some((k: string): boolean => k.startsWith(p + "/"));
    const diskType: "file" | "dir" | "symlink" | undefined = worktree.types.get(p);
    const diskClash: boolean = diskType === "dir" || diskType === "symlink";
    if ((headClash || diskClash) && !seenRefusal.has(p + NUL + "file-dir-clash")) {
      refusals.push({ path: p, reason: "file-dir-clash" });
      seenRefusal.add(p + NUL + "file-dir-clash");
    }
  }
  refusals.sort((a: Refusal, b: Refusal): number => a.path.localeCompare(b.path));
  // Exit 1 beats exit 2 (D8): file-ownership refusals and shared exit-1
  // stops print as refusal lines before anything else.
  const exit1Lines: string[] = refusals.map((r: Refusal): string => "refusal: " + r.path + " " + r.reason)
    .concat(shared.stops.filter((s: SharedStop): boolean => s.exit === 1).map((s: SharedStop): string => "refusal: " + s.path + (s.key === undefined ? "" : " " + s.key) + " " + s.reason));
  exit1Lines.sort();
  if (exit1Lines.length > 0) {
    failBoth(exit1Lines.join(NL), 1);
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
    for (const p of plan.unresolvedRetired) {
      outLine("unresolved-retired: " + p);
    }
    for (const r of sharedResults) {
      let note: string = r.note;
      if (note === "block-adopted" && headTexts.has(r.path)) {
        note = "block-adopted; old framework lines kept below the block, old negations can still override";
      }
      outLine("shared: " + r.path + " " + note);
    }
    // N4: shared exit-2 stops preview like local edits, still exit 0.
    for (const s of shared.stops) {
      if (s.exit === 2) {
        outLine(s.key === undefined ? s.path : s.path + " " + s.key);
      }
    }
    // The preview can exceed the pipe buffer. Returning lets the runtime
    // flush stdout; process.exit here dropped the tail for piped readers.
    return;
  }
  // N3: the no-op check also requires zero shared writes/removes and zero
  // shared stops.
  const sharedIdle: boolean = sharedResults.every((r: SharedResult): boolean => r.kind === "unchanged") && shared.stops.length === 0;
  if (hasMarker && installed === incoming && plan.operations.length === 0 && plan.localEdits.length === 0 && sharedIdle) {
    outLine("Already at " + incoming + ", nothing to do.");
    process.exit(0);
  }
  // Staging lock build (D6): before any write and before stop exits;
  // every lock result the planner marked lock-staged:* is finished by bun
  // over the merged manifest and the rule's seed (HEAD's lock on the keep
  // rule, the incoming lock otherwise). Built bytes equal to HEAD's land
  // unchanged. A failure exits 1 with bun stderr and leaves
  // tree/index/marker untouched.
  let lockWritten: boolean = false;
  for (let i: number = 0; i < sharedResults.length; i++) {
    const r: SharedResult = sharedResults[i] as SharedResult;
    if (!r.note.startsWith("lock-staged:")) {
      continue;
    }
    // The merged manifest is the write result's content, or HEAD's text
    // when the merge kept HEAD bytes (result "unchanged" carries no
    // content; HEAD-absent package.json always writes, so "" is only the
    // both-absent edge where any lock build fails anyway).
    const pkgResult: SharedResult | undefined = sharedResults.find((x: SharedResult): boolean => x.path === "package.json");
    const mergedPkg: string = pkgResult !== undefined && pkgResult.kind === "write" ? pkgResult.content : headTexts.get("package.json") ?? "";
    const built = buildStagedLock({
      mergedPkg: mergedPkg,
      seedLock: r.note === "lock-staged:kept" ? headTexts.get("bun.lock") ?? "" : incomingTexts.get("bun.lock") ?? "",
      npmrc: diskText(cwd, ".npmrc"),
      bunfig: diskText(cwd, "bunfig.toml"),
    });
    if (!built.ok) {
      failBoth("bun staging install failed:" + NL + built.stderr, 1);
    }
    sharedResults[i] = built.lock === headTexts.get("bun.lock")
      ? { kind: "unchanged", path: r.path, note: r.note }
      : { kind: "write", path: r.path, content: built.lock, note: r.note };
    lockWritten = (sharedResults[i] as SharedResult).kind === "write";
  }
  if (!args.overwrite && (remainingEdits.length > 0 || shared.stops.length > 0)) {
    const stopLines: string[] = shared.stops.map((s: SharedStop): string => s.key === undefined ? s.path : s.path + " " + s.key).sort();
    // The accept guidance applies only when the run carries local edits at
    // all; a shared-only stop keeps the bare seed line.
    const guidance: string = remainingEdits.length > 0
      ? "The release may already cover some of these edits: for each path the release covers, compare the local diff against the release's change (installed " + installed + ", incoming " + incoming + "), write entries of the form {\"path\": \"<path>\", \"reason\": \"<why the release covers it>\"} as a JSON list in a file outside this repository, and rerun with FRAMEWORK_UPDATE_ACCEPT=<file>. " + SEED_LINE
      : SEED_LINE;
    failBoth(remainingEdits.concat(stopLines).join(NL) + NL + guidance, 2);
  }
  const overwrittenShared: string[] = args.overwrite
    ? shared.stops.filter((s: SharedStop): boolean => s.exit === 2).map((s: SharedStop): string => s.key === undefined ? s.path : s.path + " " + s.key)
    : [];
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
  // Shared write/remove results stage directly; the checkout above never
  // carried shared paths, so staged content is the merged/planned bytes.
  for (const r of sharedResults) {
    if (r.kind === "unchanged") {
      continue;
    }
    const full: string = path.join(cwd, r.path);
    if (r.kind === "remove") {
      rmSync(full, { force: true });
    } else {
      writeFileSync(full, r.content, "utf8");
    }
    const stageRes: GitTryResult = gitTry(["add", "--", r.path]);
    if (!stageRes.ok) {
      failBoth("Stage failed for " + r.path + ": " + stageRes.stderr.slice(0, 2000) + NL + RECOVERY_COMMAND, 1);
    }
  }
  if (needsInstall(cwd)) {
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
  // N2: overwritten shared keys join the local-edit list; a rebuilt lock
  // records the building Bun version.
  const editList: string[] = remainingEdits.concat(overwrittenShared);
  if (editList.length > 0 || accepted.size > 0 || lockWritten) {
    // The edit list can exceed MAX_ARG_STRLEN on large adoptions (measured:
    // E2BIG at ~393KB), so the body travels via a temp file, not -m.
    const dir: string = mkdtempSync(path.join(tmpdir(), "factory-body-"));
    const bodyFile: string = path.join(dir, "body.txt");
    try {
      let body: string = firstLine + NL + NL;
      if (accepted.size > 0) {
        const tookLines: string[] = [...accepted.keys()].sort().map((p: string): string => p + ": " + (accepted.get(p) as string));
        body += "Took the release for covered local edits:" + NL + tookLines.join(NL) + NL;
      }
      if (editList.length > 0) {
        body += "Overwrote local edits:" + NL + editList.join(NL) + NL;
      }
      if (lockWritten) {
        body += "Built bun.lock with bun " + Bun.version + NL;
      }
      writeFileSync(bodyFile, body, "utf8");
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
  // Framework-owned ref cleanup (release-only-history D4): after every
  // successful update commit — never on a refusal or a no-op — delete the
  // tamdomasource refs outside the narrowed refspec with --no-deref (the
  // tamdomasource/HEAD symref included) and expire the tamdomasource/*
  // reflogs, so no ref or reflog keeps reaching the old chain or main. No
  // forced prune: client-owned unreachable work keeps the default window.
  {
    const refsRes: GitTryResult = gitTry(["for-each-ref", "--format=%(refname)", "refs/remotes/" + REMOTE_NAME]);
    if (!refsRes.ok) {
      failBoth("Failed to list " + REMOTE_NAME + " refs for cleanup: " + refsRes.stderr.slice(0, 2000), 1);
    }
    const refs: string[] = splitLines(refsRes.stdout);
    for (const ref of refs) {
      if (ref === "refs/remotes/" + REMOTE_NAME + "/release") {
        continue;
      }
      const deleted: GitTryResult = gitTry(["update-ref", "--no-deref", "-d", ref]);
      if (!deleted.ok) {
        failBoth("Failed to delete " + ref + ": " + deleted.stderr.slice(0, 2000), 1);
      }
    }
    for (const ref of refs) {
      const probe: GitTryResult = gitTry(["reflog", "show", "--format=%H", ref]);
      if (!probe.ok) {
        continue;
      }
      const expired: GitTryResult = gitTry(["reflog", "expire", "--expire=now", ref]);
      if (!expired.ok) {
        failBoth("Failed to expire the " + ref + " reflog: " + expired.stderr.slice(0, 2000), 1);
      }
    }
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
  process.stderr.write("Error: " + message + NL);
  process.exit(1);
}
