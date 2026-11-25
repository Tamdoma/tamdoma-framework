// Shared helpers for the history-read fixture files (updater-history-walk).
// Synthetic release chains model real history: genesis, linear commits, a
// side branch and a --no-ff merge as the second release commit. Each read
// runs in a spawned probe process so a shimmed git binary can count every
// git call the read makes and failBoth's process.exit stays contained.

import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { SPAWN_TIMEOUT_MS, WORKTREE_ROOT, git, requirePinned } from "./fixture-harness";

export const NL = String.fromCharCode(10);
export const RUNNER_REL = ".claude/skills/admin-factory-update/scripts/run-factory-update.ts";
export const SCRIPTS_REL = ".claude/skills/admin-factory-update/scripts";
export const WORKTREE = WORKTREE_ROOT;

export type ProbeResult = { exitCode: number; stdout: string; stderr: string; gitCount: number };

export const assert = (cond: boolean, message: string): void => {
  if (!cond) {
    throw new Error(message);
  }
};

const probes = new Map<string, { probe: string; shimDir: string; countLog: string }>();

const ensureProbe = (tmpRoot: string): { probe: string; shimDir: string; countLog: string } => {
  const known = probes.get(tmpRoot);
  if (known !== undefined) {
    return known;
  }
  const probe = path.join(tmpRoot, "probe.ts");
  const shimDir = path.join(tmpRoot, "shim");
  const countLog = path.join(tmpRoot, "git-count.log");
  const realGit = Bun.which("git") ?? "/usr/bin/git";
  assert(existsSync(realGit), "fixture setup wrong: real git not found");
  writeFileSync(
    probe,
    'const mod = await import(process.argv[2] as string);\n' +
      'const { readFileSync } = await import("node:fs");\n' +
      'const paths = new Set(readFileSync(process.argv[5] as string, "utf8").split("\\n").filter((s: string) => s.length > 0));\n' +
      'const tuples = mod.readShippedTuples(process.argv[3] as string, process.argv[4] as string, paths);\n' +
      'process.stdout.write([...tuples].sort().join("\\n") + "\\n");\n',
  );
  mkdirSync(shimDir, { recursive: true });
  const shimPath = path.join(shimDir, "git");
  writeFileSync(shimPath, '#!/bin/sh\nprintf \'%s\\n\' "git" >> "$GIT_COUNT_LOG"\nexec "' + realGit + '" "$@"\n');
  chmodSync(shimPath, 0o755);
  const made = { probe: probe, shimDir: shimDir, countLog: countLog };
  probes.set(tmpRoot, made);
  return made;
};

export const newRepo = (dir: string): string => {
  mkdirSync(dir, { recursive: true });
  git(dir, ["init", "-qb", "main"]);
  git(dir, ["config", "user.email", "fixtures@example.com"]);
  git(dir, ["config", "user.name", "Fixture Runner"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
  git(dir, ["config", "core.autocrlf", "false"]);
  return dir;
};

export const commitFile = (dir: string, rel: string, content: string, message: string): string => {
  const target = path.join(dir, rel);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-qm", message]);
  return git(dir, ["rev-parse", "HEAD"]);
};

// genesis -> "add dropped" -> (side branch adds side.txt) -> --no-ff merge
// as the second release -> commitsAfterMerge tail commits, the last of
// which removes dropped.txt and edits kept.txt.
export const buildChain = (dir: string, commitsAfterMerge: number): { genesis: string; incoming: string } => {
  const genesis = commitFile(dir, "kept.txt", "genesis\n", "genesis");
  commitFile(dir, "dropped.txt", "here\n", "add dropped");
  git(dir, ["checkout", "-qb", "side", genesis]);
  commitFile(dir, "side.txt", "side\n", "side");
  git(dir, ["checkout", "-q", "main"]);
  git(dir, ["merge", "-q", "--no-ff", "side", "-m", "release-2"]);
  for (let i = 0; i < commitsAfterMerge; i += 1) {
    if (i === commitsAfterMerge - 1) {
      git(dir, ["rm", "-q", "dropped.txt"]);
      writeFileSync(path.join(dir, "kept.txt"), "later\n");
      git(dir, ["add", "-A"]);
      git(dir, ["commit", "-qm", "release-tail-" + String(i)]);
    } else {
      commitFile(dir, "f" + String(i) + ".txt", String(i) + "\n", "release-tail-" + String(i));
    }
  }
  const incoming = git(dir, ["rev-parse", "HEAD"]);
  return { genesis: genesis, incoming: incoming };
};

// One commit adds every fixed-length path so the pass output for the
// genesis..incoming range spans several read chunks. With a 200-char path
// each diff record is 101 + 201 = 302 bytes and records start at byte 42,
// so a chunk boundary can never fall on a record edge: the split-inside-a-
// record premise holds by construction.
export const CHUNK_RECORD_BYTES = 302;
export const CHUNK_HEADER_BYTES = 42;
export const buildChunkedRepo = (dir: string): { genesis: string; incoming: string; chunkPaths: string[] } => {
  const genesis = commitFile(dir, "seed.txt", "s\n", "genesis");
  const paths: string[] = [];
  const dirName = "c" + "h".repeat(88);
  mkdirSync(path.join(dir, dirName), { recursive: true });
  for (let i = 0; i < 9000; i += 1) {
    const name = ("000000" + String(i)).slice(-100);
    const rel = dirName + "/" + name;
    writeFileSync(path.join(dir, rel), "x\n");
    paths.push(rel);
  }
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-qm", "chunk-commit"]);
  const incoming = commitFile(dir, "tail.txt", "t\n", "tail");
  return { genesis: genesis, incoming: incoming, chunkPaths: paths };
};

let probeSerial = 0;
export const spawnProbe = (tmpRoot: string, moduleAbs: string, repoDir: string, incoming: string, genesis: string, wanted: readonly string[], opts?: { count?: boolean }): ProbeResult => {
  const { probe, shimDir, countLog } = ensureProbe(tmpRoot);
  const pathsFile = path.join(tmpRoot, "wanted-" + String(probeSerial++) + ".txt");
  writeFileSync(pathsFile, wanted.join(NL) + NL);
  if (opts !== undefined && opts.count === true) {
    writeFileSync(countLog, "");
  }
  const env: NodeJS.ProcessEnv = { ...process.env };
  env["GIT_COUNT_LOG"] = countLog;
  if (opts !== undefined && opts.count === true) {
    env["PATH"] = shimDir + path.delimiter + String(env["PATH"] ?? "");
  }
  const r = spawnSync("bun", [probe, moduleAbs, incoming, genesis, pathsFile], { cwd: repoDir, env: env, encoding: "utf8", timeout: SPAWN_TIMEOUT_MS, maxBuffer: 64 * 1024 * 1024 });
  if (r.error !== undefined) {
    throw new Error("probe spawn failed: " + r.error.message);
  }
  const counted: number = opts !== undefined && opts.count === true ? readFileSync(countLog, "utf8").split(NL).filter((s) => s.length > 0).length : -1;
  return { exitCode: r.status === null ? 1 : r.status, stdout: String(r.stdout ?? ""), stderr: String(r.stderr ?? ""), gitCount: counted };
};

// The base reader: materialize the pre-change reader revision's scripts/
// folder once per tmpRoot and return its runner path. The revision is
// pinned to the commit just before the one-pass read landed, so the
// comparison stays the per-commit reader on main after this leaf merges
// (a moving AKROGON_BASE or merge-base would compare the new reader
// against itself and void the count premise).
export const PRE_CHANGE_READER: string = "4884e34cb76ed56c8a84560a7ba3d958ba8fdd50";
const baseModules = new Map<string, string>();
export const baseModule = (tmpRoot: string): string => {
  const known = baseModules.get(tmpRoot);
  if (known !== undefined) {
    return known;
  }
  const baseRev = PRE_CHANGE_READER;
  requirePinned(WORKTREE_ROOT, [baseRev]);
  for (const rel of git(WORKTREE_ROOT, ["ls-tree", "-r", "--name-only", baseRev, "--", SCRIPTS_REL]).split(NL).filter((s) => s.length > 0)) {
    const target = path.join(tmpRoot, "base-checkout", rel);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, git(WORKTREE_ROOT, ["show", baseRev + ":" + rel]));
  }
  const modulePath = path.join(tmpRoot, "base-checkout", RUNNER_REL);
  assert(existsSync(modulePath), "fixture setup wrong: base runner missing at " + modulePath);
  baseModules.set(tmpRoot, modulePath);
  return modulePath;
};

export const newModule = (): string => {
  const modulePath = path.join(WORKTREE_ROOT, RUNNER_REL);
  assert(existsSync(modulePath), "fixture setup wrong: worktree runner missing");
  return modulePath;
};

export const WANTED: readonly string[] = ["kept.txt", "dropped.txt", "side.txt", "f0.txt", "seed.txt"];
