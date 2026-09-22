#!/usr/bin/env bun
// Snapshot updater for framework releases.
// Dependency-free: node builtins only, git and bun as subprocesses.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const CANONICAL_FETCH_URL: string = "https://github.com/Tamdoma/tamdoma-framework.git";
const PUSH_BLOCK_URL: string = "no_push://tamdomasource";
const DEFAULT_REF: string = "tamdomasource/release";
const REMOTE_NAME: string = "tamdomasource";
const MARKER_PATH: string = ".claude/installed-release";
const MARKER_EXCLUDE: string = ":(exclude).claude/installed-release";
const SEED_LINE: string = "Run /seed-issue with the diff, then rerun with --overwrite";
const NL: string = String.fromCharCode(10);
const NUL: string = String.fromCharCode(0);
const DOT: string = String.fromCharCode(46);
type GitTryResult = { ok: boolean; stdout: string; stderr: string; status: number | null };
type GitFailure = Error & { status?: number | null; stdout?: string | Uint8Array | null; stderr?: string | Uint8Array | null };
type ParsedArgs = { check: boolean; overwrite: boolean; ref: string };
type MarkerRead = { installed: string; hasMarker: boolean };
type OwnedSets = { owned: string[]; union: string[] };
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
const failBoth = (message: string, code: number): never => {
  process.stdout.write(message + NL);
  process.stderr.write(message + NL);
  process.exit(code);
};
const gitTry = (args: readonly string[]): GitTryResult => {
  try {
    const stdout: string = execFileSync("git", [...args], {
      cwd: process.cwd(),
      encoding: "utf8",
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
const computeOwned = (installed: string, incomingTop: readonly string[]): OwnedSets => {
  const installedRes: GitTryResult = gitTry(["ls-tree", "--name-only", installed]);
  if (!installedRes.ok) {
    failBoth("Failed to list installed tree: " + installedRes.stderr.slice(0, 2000), 1);
  }
  const installedTop: string[] = splitLines(installedRes.stdout);
  const headRes: GitTryResult = gitTry(["ls-tree", "--name-only", "HEAD"]);
  if (!headRes.ok) {
    failBoth("Failed to list HEAD tree: " + headRes.stderr.slice(0, 2000), 1);
  }
  const headTop: string[] = splitLines(headRes.stdout);
  const headSet: Set<string> = new Set<string>(headTop);
  const incomingSet: Set<string> = new Set<string>(incomingTop);
  const unionSet: Set<string> = new Set<string>([...installedTop, ...incomingTop]);
  const union: string[] = [...unionSet].sort();
  const owned: string[] = union.filter((name: string): boolean => headSet.has(name) || incomingSet.has(name));
  return { owned: owned, union: union };
};
const checkCollisions = (owned: readonly string[], incoming: string): void => {
  const statusRes: GitTryResult = gitTry(["status", "--porcelain=v1", "-z", "--ignored", "--untracked-files=all", "--", ...owned]);
  if (!statusRes.ok) {
    failBoth("Failed to list untracked files: " + statusRes.stderr.slice(0, 2000), 1);
  }
  const entries: string[] = splitNul(statusRes.stdout);
  const candidates: string[] = [];
  for (const entry of entries) {
    if (entry.startsWith("?? ") || entry.startsWith("!! ")) {
      let p: string = entry.slice(3);
      while (p.endsWith("/") && p.length > 1) {
        p = p.slice(0, p.length - 1);
      }
      if (p.length > 0) {
        candidates.push(p);
      }
    }
  }
  if (candidates.length === 0) {
    return;
  }
  const lsRes: GitTryResult = gitTry(["ls-tree", "-r", "-z", "--name-only", incoming]);
  if (!lsRes.ok) {
    failBoth("Failed to list incoming files: " + lsRes.stderr.slice(0, 2000), 1);
  }
  const incomingFiles: string[] = splitNul(lsRes.stdout);
  const fileSet: Set<string> = new Set<string>(incomingFiles);
  const dirSet: Set<string> = new Set<string>();
  for (const f of incomingFiles) {
    const parts: string[] = f.split("/");
    let prefix: string = "";
    for (let k: number = 0; k < parts.length - 1; k += 1) {
      prefix = prefix === "" ? parts[k] : prefix + "/" + parts[k];
      dirSet.add(prefix);
    }
  }
  const collisions: string[] = [];
  for (const u of candidates) {
    if (fileSet.has(u) || dirSet.has(u)) {
      collisions.push(u);
      continue;
    }
    const uparts: string[] = u.split("/");
    let uprefix: string = "";
    let hit: boolean = false;
    for (let k: number = 0; k < uparts.length - 1; k += 1) {
      uprefix = uprefix === "" ? uparts[k] : uprefix + "/" + uparts[k];
      if (fileSet.has(uprefix)) {
        hit = true;
        break;
      }
    }
    if (hit) {
      collisions.push(u);
    }
  }
  if (collisions.length > 0) {
    failBoth("Collision with incoming files:" + NL + collisions.join(NL), 1);
  }
};
const getLocalEdits = (installed: string, owned: readonly string[]): string[] => {
  const diffRes: GitTryResult = gitTry(["diff", "-z", "--name-only", installed, "HEAD", "--", ...owned, MARKER_EXCLUDE]);
  if (!diffRes.ok) {
    failBoth("Failed to compare local edits: " + diffRes.stderr.slice(0, 2000), 1);
  }
  return splitNul(diffRes.stdout);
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
const runInstall = (cwd: string, owned: readonly string[]): void => {
  const result = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], {
    cwd: cwd,
    stdio: "inherit",
    encoding: "utf8"
  });
  if (result.error !== undefined) {
    const msg: string = result.error.message;
    const recovery: string = "git restore --source=HEAD --staged --worktree -- " + owned.join(" ");
    failBoth(msg + NL + recovery, 1);
  }
  const code: number | null = result.status;
  if (code !== 0) {
    const recovery2: string = "git restore --source=HEAD --staged --worktree -- " + owned.join(" ");
    failBoth("bun install failed (exit " + String(code) + ")" + NL + recovery2, 1);
  }
};
const writeMarker = (cwd: string, incoming: string): void => {
  const full: string = path.join(cwd, MARKER_PATH);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, incoming + NL, "utf8");
};
const getStagedCount = (): number => {
  const res: GitTryResult = gitTry(["diff", "--cached", "--name-only", "-z"]);
  if (!res.ok) {
    failBoth("Failed to count staged files: " + res.stderr.slice(0, 2000), 1);
  }
  return splitNul(res.stdout).length;
};
const main = (): void => {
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
  const lsRes: GitTryResult = gitTry(["ls-tree", "--name-only", incoming]);
  if (!lsRes.ok) {
    failBoth("Failed to list incoming tree: " + lsRes.stderr.slice(0, 2000), 1);
  }
  const incomingTop: string[] = splitLines(lsRes.stdout);
  const forbiddenTop: string = DOT + "spec";
  if (incomingTop.includes(forbiddenTop) || incomingTop.includes("issues")) {
    failBoth("Incoming tree contains forbidden top-level " + forbiddenTop + " or issues", 1);
  }
  handleUnfinishedOp(cwd, incoming, args.check);
  const marker: MarkerRead = readMarker(cwd, incoming);
  const installed: string = marker.installed;
  const hasMarker: boolean = marker.hasMarker;
  const headRes: GitTryResult = gitTry(["rev-parse", "HEAD"]);
  if (!headRes.ok) {
    failBoth("Failed to read HEAD: " + headRes.stderr.slice(0, 2000), 1);
  }
  const recordedHead: string = headRes.stdout.trim();
  if (!isHex40(recordedHead)) {
    failBoth("HEAD is not a SHA", 1);
  }
  const sets: OwnedSets = computeOwned(installed, incomingTop);
  const owned: string[] = sets.owned;
  if (owned.length === 0) {
    failBoth("Owned set is empty", 1);
  }
  const indexRes: GitTryResult = gitTry(["diff", "--cached", "--quiet"]);
  if (!indexRes.ok) {
    const stagedRes: GitTryResult = gitTry(["diff", "--cached", "--name-only"]);
    const stagedList: string = stagedRes.ok ? splitLines(stagedRes.stdout).join(", ") : "";
    const suffix: string = stagedList === "" ? "" : ": " + stagedList;
    failBoth("Index is not empty" + suffix, 1);
  }
  const dirtyRes: GitTryResult = gitTry(["status", "--porcelain=v1", "-z", "--untracked-files=no", "--", ...owned]);
  if (!dirtyRes.ok) {
    failBoth("Failed to check worktree: " + dirtyRes.stderr.slice(0, 2000), 1);
  }
  if (splitNul(dirtyRes.stdout).length > 0) {
    const dirtyList: string[] = splitNul(dirtyRes.stdout);
    failBoth("Uncommitted changes under owned paths:" + NL + dirtyList.join(NL), 1);
  }
  checkCollisions(owned, incoming);
  const edits: string[] = getLocalEdits(installed, sets.union);
  if (args.check) {
    const statRes: GitTryResult = gitTry(["diff", "--stat", "HEAD", incoming, "--", ...owned]);
    if (!statRes.ok) {
      failBoth("Failed to diff stat: " + statRes.stderr.slice(0, 2000), 1);
    }
    if (statRes.stdout.length > 0) {
      const statText: string = statRes.stdout.endsWith(NL) ? statRes.stdout : statRes.stdout + NL;
      process.stdout.write(statText);
    }
    if (edits.length > 0) {
      outLine(edits.join(NL));
    }
    process.exit(0);
  }
  if (hasMarker && installed === incoming && edits.length === 0) {
    outLine("Already at " + incoming + ", nothing to do.");
    process.exit(0);
  }
  if (!args.overwrite && edits.length > 0) {
    failBoth(edits.join(NL) + NL + SEED_LINE, 2);
  }
  const coRes: GitTryResult = gitTry(["checkout", "--no-overlay", incoming, "--", ...owned]);
  if (!coRes.ok) {
    failBoth("Checkout failed: " + (coRes.stdout + coRes.stderr).slice(0, 2000), 1);
  }
  if (needsInstall(incoming, cwd)) {
    runInstall(cwd, owned);
  }
  writeMarker(cwd, incoming);
  // Checkout already staged every owned change including deletions; only the
  // rewritten marker is new. Adding filtered owned paths here would fail on
  // retired tops that no longer exist.
  const addRes: GitTryResult = gitTry(["add", "--", MARKER_PATH]);
  if (!addRes.ok) {
    failBoth("Stage failed: " + addRes.stderr.slice(0, 2000), 1);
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
  if (args.overwrite && edits.length > 0) {
    // The edit list can exceed MAX_ARG_STRLEN on large adoptions (measured:
    // E2BIG at ~393KB), so the body travels via a temp file, not -m.
    const bodyFile: string = path.join(tmpdir(), "factory-update-body-" + String(process.pid) + ".txt");
    try {
      writeFileSync(bodyFile, firstLine + NL + NL + "Overwrote local edits:" + NL + edits.join(NL) + NL, "utf8");
      commitRes = gitTry(["commit", "-F", bodyFile]);
    } finally {
      rmSync(bodyFile, { force: true });
    }
  } else {
    commitRes = gitTry(["commit", "-m", firstLine]);
  }
  if (!commitRes.ok) {
    failBoth("Commit failed: " + (commitRes.stdout + commitRes.stderr).slice(0, 2000), 1);
  }
  outLine("Updated to " + incoming + " (" + String(stagedCount) + " files).");
  process.exit(0);
};
try {
  if (import.meta.main) {
    main();
  }
} catch (error) {
  const message: string = error instanceof Error ? error.message : String(error);
  process.stdout.write("Error: " + message + NL);
  process.stderr.write("Error: " + message + NL);
  process.exit(1);
}
