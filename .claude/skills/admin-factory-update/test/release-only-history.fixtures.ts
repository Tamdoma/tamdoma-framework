#!/usr/bin/env bun
// release-only-history criteria 2-5: the rebuild entry point turns a
// main-parented release chain into a release-only chain with byte-identical
// trees and writes the old-to-new map; on a fixture origin holding the
// rebuilt chain, the map on main and a main-only blob under issues/, a
// fresh client, a markerless client and an old client each migrate in one
// update and hold only refs/remotes/tamdomasource/release afterwards with
// nothing reaching the main-only blob; an old client with local edits
// first refuses with refs and edit intact, then migrates after --overwrite.
// The old client's fixture construction is the crit-4 premise: wildcard
// refspec, tamdomasource/HEAD symref, a tamdomasource/release reflog
// holding the old chain and the old runner's fetch of main included.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  CANONICAL_URL,
  DUMMY_ORIGIN,
  MARKER,
  WORKTREE_ROOT,
  assertMarker,
  git,
  gitTry,
  runRunner,
  runRunnerWithGenesis,
  writeFile,
} from "./fixture-harness";
import { RELEASE_DROPS, buildReleaseCommit } from "../scripts/release-build";
import { GITIGNORE_MARKERS } from "../scripts/root-files";

const NL = String.fromCharCode(10);
const SCRIPTS_REL = ".claude/skills/admin-factory-update/scripts";
const RUNNER_ABS = path.join(WORKTREE_ROOT, SCRIPTS_REL, "run-factory-update.ts");
const BUILDER_ABS = path.join(WORKTREE_ROOT, SCRIPTS_REL, "release-build.ts");
const MAP_REL = SCRIPTS_REL + "/release-rewrite-map.json";
const KEEP_DOC = "docs/keep.md";
const BLOB_REL = "issues/secret-blob.md";
const BLOB_CONTENT = "main-only secret blob 7f3a9c1e\n";
const HEX40 = /^[0-9a-f]{40}$/;

const failures: string[] = [];

const section = (name: string, fn: () => void): void => {
  try {
    fn();
    process.stdout.write("PASS " + name + NL);
  } catch (error) {
    const message: string = error instanceof Error ? error.message : String(error);
    failures.push(name + ": " + message);
    process.stdout.write("FAIL " + name + ": " + message.slice(0, 600) + NL);
  }
};

const assert = (cond: boolean, message: string): void => {
  if (!cond) {
    throw new Error(message);
  }
};

const configRepo = (dir: string): void => {
  git(dir, ["config", "user.email", "fixtures@example.com"]);
  git(dir, ["config", "user.name", "Fixture Runner"]);
  git(dir, ["config", "core.autocrlf", "false"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
};

const commitAll = (dir: string, message: string): string => {
  git(dir, ["add", "-f", "-A"]);
  git(dir, ["commit", "-qm", message]);
  return git(dir, ["rev-parse", "HEAD"]);
};

// --- Fixture origin: main commits m1..m2, a hand-crafted old-style chain
// (parents [main] for the root release, [prevRelease, main] after), then
// the rebuild, the map commit m3 and the post-rewrite release R3new. ---

const EMPTY_PACKAGE_JSON = JSON.stringify({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" } }, null, 2) + NL;
const GITIGNORE = GITIGNORE_MARKERS.begin + NL + ".spec/" + NL + "node_modules/" + NL + GITIGNORE_MARKERS.end + NL;

// Old-style release build: same tree transform as release-build.ts (the
// drop list), but the pre-leaf parent list [previousRelease, ref].
const craftOldRelease = (repoDir: string, ref: string, prevRelease: string | null): string => {
  const indexDir = mkdtempSync(path.join(tmpdir(), "old-release-index-"));
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_INDEX_FILE: path.join(indexDir, "index"),
    GIT_AUTHOR_NAME: "Fixture Runner",
    GIT_AUTHOR_EMAIL: "fixtures@example.com",
    GIT_COMMITTER_NAME: "Fixture Runner",
    GIT_COMMITTER_EMAIL: "fixtures@example.com",
  };
  try {
    git(repoDir, ["read-tree", ref + "^{tree}"], env);
    git(repoDir, ["rm", "-rq", "--cached", "--ignore-unmatch", "--"].concat(RELEASE_DROPS), env);
    const tree = git(repoDir, ["write-tree"], env);
    const refSha = git(repoDir, ["rev-parse", "--verify", ref]);
    const parents = prevRelease === null ? ["-p", refSha] : ["-p", prevRelease, "-p", refSha];
    const commit = git(repoDir, ["commit-tree", tree].concat(parents, ["-m", "release: main " + refSha + " without issues/"]), env);
    git(repoDir, ["update-ref", "refs/heads/release", commit]);
    return commit;
  } finally {
    rmSync(indexDir, { recursive: true, force: true });
  }
};

type Origin = {
  frameworkDir: string;
  r1old: string;
  r2old: string;
  oldChain: string[];
  newTip: string;
  newChain: string[];
  r3new: string;
  mainOnlyBlob: string;
  mapObject: Record<string, string>;
};

const copyScriptsInto = (frameworkDir: string): void => {
  const src = path.join(WORKTREE_ROOT, SCRIPTS_REL);
  for (const name of readdirSync(src)) {
    if (!name.endsWith(".ts")) {
      continue;
    }
    writeFile(frameworkDir, SCRIPTS_REL + "/" + name, readFileSync(path.join(src, name), "utf8"));
  }
};

// chainShas[0] is the tip. Parents must form the release-only shape: one
// parent naming the next chain entry, none for the root.
const assertReleaseOnlyShape = (repoDir: string, chain: readonly string[]): void => {
  for (let i = 0; i < chain.length; i += 1) {
    const parents = git(repoDir, ["rev-list", "--parents", "-n", "1", chain[i] as string]).trim().split(/\s+/).slice(1);
    if (i === chain.length - 1) {
      assert(parents.length === 0, "chain root " + chain[i] + " has parents " + parents.join(","));
    } else {
      assert(parents.length === 1 && parents[0] === chain[i + 1], "chain entry " + chain[i] + " parents " + parents.join(",") + ", expected exactly " + chain[i + 1]);
    }
  }
};

const buildOrigin = (root: string): Origin => {
  const frameworkDir = path.join(root, "framework");
  mkdirSync(frameworkDir, { recursive: true });
  git(frameworkDir, ["init", "-qb", "main"]);
  configRepo(frameworkDir);

  writeFile(frameworkDir, "package.json", EMPTY_PACKAGE_JSON);
  writeFile(frameworkDir, ".gitignore", GITIGNORE);
  writeFile(frameworkDir, ".claude/keep.md", "# Framework\n\nOwned framework file.\n");
  writeFile(frameworkDir, KEEP_DOC, "# Docs\n\nVersion one.\n");
  writeFile(frameworkDir, "issues/note.md", "# Framework note\n\nStripped from the release tree.\n");
  copyScriptsInto(frameworkDir);
  const m1 = commitAll(frameworkDir, "framework m1");
  const r1old = craftOldRelease(frameworkDir, m1, null);

  writeFile(frameworkDir, KEEP_DOC, "# Docs\n\nVersion two.\n");
  writeFile(frameworkDir, BLOB_REL, BLOB_CONTENT);
  const m2 = commitAll(frameworkDir, "framework m2 with main-only blob");
  const r2old = craftOldRelease(frameworkDir, m2, r1old);
  const mainOnlyBlob = git(frameworkDir, ["rev-parse", m2 + ":" + BLOB_REL]);
  // The old chain is known by construction: first-parent rev-list cannot
  // enumerate it because the root release's first parent is main.
  const oldChain = [r2old, r1old];
  const rootParents = git(frameworkDir, ["rev-list", "--parents", "-n", "1", r1old]).trim().split(/\s+/).slice(1);
  assert(rootParents.length === 1 && rootParents[0] === m1, "fixture premise wrong: old-chain root parents " + rootParents.join(","));

  const rebuilt = spawnSync("bun", [BUILDER_ABS, "rebuild"], { cwd: frameworkDir, encoding: "utf8", timeout: 120000 });
  if (rebuilt.error !== undefined) {
    throw new Error("rebuild spawn failed: " + rebuilt.error.message);
  }
  if (rebuilt.status !== 0) {
    throw new Error("rebuild entry point failed (status " + String(rebuilt.status) + "): " + String(rebuilt.stderr ?? "").slice(0, 800) + String(rebuilt.stdout ?? "").slice(0, 400));
  }
  const newTip = git(frameworkDir, ["rev-parse", "refs/heads/release"]);
  assert(HEX40.test(newTip), "rebuilt release ref is not a SHA: " + newTip);
  const newChain = git(frameworkDir, ["rev-list", "--first-parent", newTip]).split(NL).filter((s) => s.length > 0);

  // The map rides into the chain with the first post-rewrite release:
  // the operator commits it on main, then the normal builder publishes.
  const mapAbs = path.join(frameworkDir, MAP_REL);
  assert(existsSync(mapAbs), "rebuild wrote no map file at " + MAP_REL);
  const mapObject = JSON.parse(readFileSync(mapAbs, "utf8")) as Record<string, string>;
  const m3 = commitAll(frameworkDir, "commit the release rewrite map");
  const r3new = buildReleaseCommit({ repoDir: frameworkDir, ref: m3, previousRef: "refs/heads/release" });
  git(frameworkDir, ["update-ref", "refs/heads/release", r3new]);

  return { frameworkDir, r1old, r2old, oldChain, newTip, newChain, r3new, mainOnlyBlob, mapObject };
};

// --- Clients: shell repos never cloned from the framework, so framework
// objects enter only through the fetches the fixture controls. ---

const buildClientShell = (root: string, name: string, frameworkDir: string): string => {
  const dir = path.join(root, name);
  mkdirSync(dir, { recursive: true });
  git(dir, ["init", "-qb", "main"]);
  configRepo(dir);
  git(dir, ["remote", "add", "tamdomasource", CANONICAL_URL]);
  git(dir, ["remote", "set-url", "--push", "tamdomasource", "no_push://tamdomasource"]);
  git(dir, ["config", "url." + frameworkDir + ".insteadOf", CANONICAL_URL]);
  git(dir, ["remote", "add", "origin", DUMMY_ORIGIN]);
  return dir;
};

// The old-runner world: wildcard refspec fetch pulling main and the old
// release chain, the tamdomasource/HEAD symref and a release reflog.
const wildcardFetch = (dir: string): void => {
  git(dir, ["fetch", "-q", "tamdomasource"]);
  git(dir, ["symbolic-ref", "refs/remotes/tamdomasource/HEAD", "refs/remotes/tamdomasource/main"]);
};

const extractTree = (dir: string, sha: string): void => {
  execFileSync("sh", ["-c", "git archive " + sha + " | tar -x"], { cwd: dir, stdio: ["ignore", "pipe", "pipe"] });
};

const reachableObjects = (dir: string): string => {
  const seeds: string[] = [];
  const refs = git(dir, ["for-each-ref", "--format=%(objectname)"]).split(NL).filter((s) => HEX40.test(s));
  seeds.push(...refs);
  const refNames = git(dir, ["for-each-ref", "--format=%(refname)"]).split(NL).filter((s) => s.length > 0);
  for (const name of refNames.concat(["HEAD"])) {
    const reflog = gitTry(dir, ["reflog", "show", "--format=%H", name]);
    if (reflog.ok) {
      seeds.push(...reflog.stdout.split(NL).filter((s) => HEX40.test(s)));
    }
  }
  if (seeds.length === 0) {
    return "";
  }
  const unique = [...new Set(seeds)];
  return git(dir, ["rev-list", "--objects"].concat(unique));
};

const assertBlobReachable = (dir: string, blob: string, label: string): void => {
  const lines = reachableObjects(dir).split(NL).map((l) => l.split(" ")[0]);
  assert(lines.includes(blob), label + ": main-only blob not reachable before migration — fixture premise broken");
};

const assertBlobUnreachable = (dir: string, blob: string, label: string): void => {
  const lines = reachableObjects(dir).split(NL).map((l) => l.split(" ")[0]);
  assert(!lines.includes(blob), label + ": main-only blob still reachable after migration");
};

const tamdomasourceRefs = (dir: string): string[] => {
  return gitTry(dir, ["for-each-ref", "--format=%(refname)", "refs/remotes/tamdomasource"]).stdout.split(NL).filter((s) => s.length > 0);
};

const assertMigratedState = (dir: string, origin: Origin, label: string, pre: string): void => {
  assertMarker(dir, origin.r3new);
  const refs = tamdomasourceRefs(dir);
  assert(refs.length === 1 && refs[0] === "refs/remotes/tamdomasource/release", label + ": tamdomasource refs after migration " + refs.join(","));
  assertBlobUnreachable(dir, origin.mainOnlyBlob, label);
  const refspecs = git(dir, ["config", "--get-all", "remote.tamdomasource.fetch"]).split(NL).filter((s) => s.length > 0);
  assert(refspecs.length === 1 && refspecs[0] === "+refs/heads/release:refs/remotes/tamdomasource/release", label + ": refspec not narrowed: " + refspecs.join(","));
  const tagopt = git(dir, ["config", "--get", "remote.tamdomasource.tagopt"]);
  assert(tagopt === "--no-tags", label + ": tagOpt not --no-tags: " + JSON.stringify(tagopt));
  const delta = Number(git(dir, ["rev-list", "--count", pre + "..HEAD"]));
  assert(delta === 1, label + ": expected exactly one update commit across both runs, got " + String(delta));
};

// Runs the updater twice against the fixture chain genesis (the old-chain
// root SHA, mirroring production's literal old genesis translated through
// the map) and asserts the no-op second run plus the migrated end state.
const migrateTwice = (dir: string, origin: Origin, label: string): void => {
  const pre = git(dir, ["rev-parse", "HEAD"]);
  const first = runRunnerWithGenesis(dir, [], origin.r1old);
  assert(first.exitCode === 0, label + ": first update failed: exit=" + String(first.exitCode) + " err=" + first.stderr.slice(0, 600));
  const second = runRunnerWithGenesis(dir, [], origin.r1old);
  assert(second.exitCode === 0, label + ": second update failed: exit=" + String(second.exitCode) + " err=" + second.stderr.slice(0, 600));
  assert(second.stdout.includes("Already at " + origin.r3new), label + ": second run not a no-op: " + JSON.stringify(second.stdout.slice(0, 300)));
  assertMigratedState(dir, origin, label, pre);
};

// --- Criterion 2: the rebuild rewrites the chain byte-identically ---

const rebuildChainSection = (): void => {
  const root = mkdtempSync(path.join(tmpdir(), "roh-rebuild-"));
  try {
    const origin = buildOrigin(root);
    assert(origin.newChain.length === origin.oldChain.length, "new chain length " + String(origin.newChain.length) + " != old chain length " + String(origin.oldChain.length));
    assert(origin.newChain[0] === origin.newTip, "new chain tip is not the release ref");
    for (let i = 0; i < origin.oldChain.length; i += 1) {
      const oldTree = git(origin.frameworkDir, ["rev-parse", (origin.oldChain[i] as string) + "^{tree}"]);
      const newTree = git(origin.frameworkDir, ["rev-parse", (origin.newChain[i] as string) + "^{tree}"]);
      assert(oldTree === newTree, "tree differs at chain position " + String(i) + ": old " + oldTree + " new " + newTree);
    }
    assertReleaseOnlyShape(origin.frameworkDir, origin.newChain);
    const keys = Object.keys(origin.mapObject).sort();
    const expected = [...origin.oldChain].sort();
    assert(JSON.stringify(keys) === JSON.stringify(expected), "map keys " + keys.join(",") + " do not cover every old release SHA " + expected.join(","));
    for (const oldSha of origin.oldChain) {
      const mapped = origin.mapObject[oldSha] as string | undefined;
      assert(mapped !== undefined && HEX40.test(mapped), "map value for " + oldSha + " is not a SHA");
      assert(origin.newChain.includes(mapped as string), "map value for " + oldSha + " is not on the new chain: " + (mapped as string));
    }
    // The post-rewrite release carries the map file in its tree.
    const shipped = gitTry(origin.frameworkDir, ["cat-file", "-e", origin.r3new + ":" + MAP_REL]);
    assert(shipped.ok, "post-rewrite release tree lacks " + MAP_REL);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

// --- Criteria 3+4: fresh, markerless and old clients migrate ---

const migrationClientsSection = (): void => {
  const root = mkdtempSync(path.join(tmpdir(), "roh-migrate-"));
  try {
    // Clients are built in the old world: the wildcard fetch must see the
    // old chain, so construction precedes the rebuild.
    const frameworkDir = path.join(root, "framework");
    mkdirSync(frameworkDir, { recursive: true });
    git(frameworkDir, ["init", "-qb", "main"]);
    configRepo(frameworkDir);
    writeFile(frameworkDir, "package.json", EMPTY_PACKAGE_JSON);
    writeFile(frameworkDir, ".gitignore", GITIGNORE);
    writeFile(frameworkDir, ".claude/keep.md", "# Framework\n\nOwned framework file.\n");
    writeFile(frameworkDir, KEEP_DOC, "# Docs\n\nVersion one.\n");
    writeFile(frameworkDir, "issues/note.md", "# Framework note\n\nStripped from the release tree.\n");
    copyScriptsInto(frameworkDir);
    const m1 = commitAll(frameworkDir, "framework m1");
    const r1old = craftOldRelease(frameworkDir, m1, null);
    writeFile(frameworkDir, KEEP_DOC, "# Docs\n\nVersion two.\n");
    writeFile(frameworkDir, BLOB_REL, BLOB_CONTENT);
    const m2 = commitAll(frameworkDir, "framework m2 with main-only blob");
    const r2old = craftOldRelease(frameworkDir, m2, r1old);
    const mainOnlyBlob = git(frameworkDir, ["rev-parse", m2 + ":" + BLOB_REL]);

    // Old client: wildcard refspec, symref and reflog premise (criterion 4).
    const oldClient = buildClientShell(root, "old", frameworkDir);
    wildcardFetch(oldClient);
    const fetchedRelease = git(oldClient, ["rev-parse", "refs/remotes/tamdomasource/release"]);
    assert(fetchedRelease === r2old, "old client wildcard fetch did not pin the old tip: " + fetchedRelease);
    const wildcards = git(oldClient, ["config", "--get-all", "remote.tamdomasource.fetch"]).split(NL).filter((s) => s.length > 0);
    assert(wildcards.includes("+refs/heads/*:refs/remotes/tamdomasource/*"), "old client lacks the wildcard refspec premise: " + wildcards.join(","));
    const symref = gitTry(oldClient, ["symbolic-ref", "refs/remotes/tamdomasource/HEAD"]);
    assert(symref.ok && symref.stdout.trim() === "refs/remotes/tamdomasource/main", "old client lacks the tamdomasource/HEAD symref premise");
    const reflog = gitTry(oldClient, ["reflog", "show", "--format=%H", "refs/remotes/tamdomasource/release"]);
    assert(reflog.ok && reflog.stdout.includes(r2old), "old client lacks the release reflog premise: " + reflog.stdout.slice(0, 200) + reflog.stderr.slice(0, 200));
    assertBlobReachable(oldClient, mainOnlyBlob, "old client");
    extractTree(oldClient, r1old);
    writeFile(oldClient, MARKER, r1old + NL);
    commitAll(oldClient, "framework: update to release " + r1old + " (install)");

    // Markerless client: same fetched objects and extracted files, no marker.
    const markerlessClient = buildClientShell(root, "markerless", frameworkDir);
    wildcardFetch(markerlessClient);
    extractTree(markerlessClient, r1old);
    writeFile(markerlessClient, "site.md", "# Site\n\nConsumer-owned.\n");
    commitAll(markerlessClient, "consumer state");

    // Fresh client: an own site commit, no framework objects at all.
    const freshClient = buildClientShell(root, "fresh", frameworkDir);
    writeFile(freshClient, "site.md", "# Site\n\nConsumer-owned.\n");
    commitAll(freshClient, "consumer start");

    // The rewrite: rebuild, map commit on main, post-rewrite release.
    const rebuilt = spawnSync("bun", [BUILDER_ABS, "rebuild"], { cwd: frameworkDir, encoding: "utf8", timeout: 120000 });
    assert(rebuilt.status === 0, "rebuild failed: " + String(rebuilt.stderr ?? "").slice(0, 600));
    const newTip = git(frameworkDir, ["rev-parse", "refs/heads/release"]);
    const newChain = git(frameworkDir, ["rev-list", "--first-parent", newTip]).split(NL).filter((s) => s.length > 0);
    assert(existsSync(path.join(frameworkDir, MAP_REL)), "rebuild wrote no map file");
    const m3 = commitAll(frameworkDir, "commit the release rewrite map");
    const r3new = buildReleaseCommit({ repoDir: frameworkDir, ref: m3, previousRef: "refs/heads/release" });
    git(frameworkDir, ["update-ref", "refs/heads/release", r3new]);
    const origin: Origin = {
      frameworkDir, r1old, r2old,
      oldChain: [r2old, r1old],
      newTip, newChain, r3new, mainOnlyBlob,
      mapObject: JSON.parse(readFileSync(path.join(frameworkDir, MAP_REL), "utf8")) as Record<string, string>,
    };

    migrateTwice(freshClient, origin, "fresh client");
    migrateTwice(markerlessClient, origin, "markerless client");
    migrateTwice(oldClient, origin, "old client");
    // The markerless client's adoption walks provenance across the rewrite
    // boundary: its files held r1old bytes, so the walk only succeeds when
    // the genesis and tuples are read through the map on the new chain.
    const keep = git(markerlessClient, ["show", "HEAD:" + KEEP_DOC]);
    assert(keep.includes("Version two."), "markerless client did not adopt incoming docs: " + JSON.stringify(keep.slice(0, 200)));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

// --- Criterion 5: local edits refuse first, then migrate after overwrite ---

const refusingClientSection = (): void => {
  const root = mkdtempSync(path.join(tmpdir(), "roh-refusing-"));
  try {
    const frameworkDir = path.join(root, "framework");
    mkdirSync(frameworkDir, { recursive: true });
    git(frameworkDir, ["init", "-qb", "main"]);
    configRepo(frameworkDir);
    writeFile(frameworkDir, "package.json", EMPTY_PACKAGE_JSON);
    writeFile(frameworkDir, ".gitignore", GITIGNORE);
    writeFile(frameworkDir, ".claude/keep.md", "# Framework\n\nOwned framework file.\n");
    writeFile(frameworkDir, KEEP_DOC, "# Docs\n\nVersion one.\n");
    writeFile(frameworkDir, "issues/note.md", "# Framework note\n\nStripped from the release tree.\n");
    copyScriptsInto(frameworkDir);
    const m1 = commitAll(frameworkDir, "framework m1");
    const r1old = craftOldRelease(frameworkDir, m1, null);
    writeFile(frameworkDir, KEEP_DOC, "# Docs\n\nVersion two.\n");
    writeFile(frameworkDir, BLOB_REL, BLOB_CONTENT);
    const m2 = commitAll(frameworkDir, "framework m2 with main-only blob");
    const r2old = craftOldRelease(frameworkDir, m2, r1old);
    const mainOnlyBlob = git(frameworkDir, ["rev-parse", m2 + ":" + BLOB_REL]);

    const client = buildClientShell(root, "old-edits", frameworkDir);
    wildcardFetch(client);
    extractTree(client, r1old);
    writeFile(client, MARKER, r1old + NL);
    commitAll(client, "framework: update to release " + r1old + " (install)");
    // A committed local edit at an owned path the release also changes.
    writeFile(client, KEEP_DOC, "# Docs\n\nVersion one.\n\nLocal addition.\n");
    commitAll(client, "local edit to docs");
    const editHead = git(client, ["rev-parse", "HEAD"]);

    const rebuilt = spawnSync("bun", [BUILDER_ABS, "rebuild"], { cwd: frameworkDir, encoding: "utf8", timeout: 120000 });
    assert(rebuilt.status === 0, "rebuild failed: " + String(rebuilt.stderr ?? "").slice(0, 600));
    assert(existsSync(path.join(frameworkDir, MAP_REL)), "rebuild wrote no map file");
    const m3 = commitAll(frameworkDir, "commit the release rewrite map");
    const r3new = buildReleaseCommit({ repoDir: frameworkDir, ref: m3, previousRef: "refs/heads/release" });
    git(frameworkDir, ["update-ref", "refs/heads/release", r3new]);

    // First update refuses as today: exit 2, edit and marker kept, and no
    // ref cleanup between the refusal and the commit.
    const stopped = runRunnerWithGenesis(client, [], r1old);
    assert(stopped.exitCode === 2, "expected exit 2 stop, got " + String(stopped.exitCode) + " err=" + stopped.stderr.slice(0, 400));
    assert(stopped.stderr.includes(KEEP_DOC), "stop output does not name the edit: " + stopped.stderr.slice(0, 300));
    assertMarker(client, r1old);
    assert(git(client, ["rev-parse", "HEAD"]) === editHead, "refusal moved HEAD");
    const docAfterRefusal = git(client, ["show", "HEAD:" + KEEP_DOC]);
    assert(docAfterRefusal.includes("Local addition."), "refusal lost the local edit");
    const refsAfterRefusal = tamdomasourceRefs(client);
    assert(refsAfterRefusal.includes("refs/remotes/tamdomasource/main"), "refusal run deleted tamdomasource/main before any update commit: " + refsAfterRefusal.join(","));

    // The default-browser-policy hook's loadReleaseTrees still loads the
    // release trees on the refusing client.
    const probe = path.join(root, "probe.ts");
    writeFileSync(
      probe,
      'import { loadReleaseTrees } from ' + JSON.stringify(RUNNER_ABS) + ';\n' +
      'try {\n' +
      '  const trees = loadReleaseTrees(process.argv[2] as string);\n' +
      '  process.stdout.write("loaded " + String(trees.installed.size) + "\\n");\n' +
      '} catch (error) {\n' +
      '  process.stderr.write((error instanceof Error ? error.name : "Error") + ": " + (error instanceof Error ? error.message : String(error)) + "\\n");\n' +
      '  process.exit(1);\n' +
      '}\n',
    );
    const probeRun = spawnSync("bun", [probe, client], { encoding: "utf8", timeout: 120000 });
    assert(probeRun.status === 0, "loadReleaseTrees failed on the refusing client: " + String(probeRun.stderr ?? "").slice(0, 400));

    // The existing operator resolution: --overwrite takes the release
    // version, migrates, and a repeat update succeeds as a no-op.
    const resolved = runRunnerWithGenesis(client, ["--overwrite"], r1old);
    assert(resolved.exitCode === 0, "--overwrite migration failed: exit=" + String(resolved.exitCode) + " err=" + resolved.stderr.slice(0, 500));
    const repeat = runRunnerWithGenesis(client, [], r1old);
    assert(repeat.exitCode === 0 && repeat.stdout.includes("Already at " + r3new), "repeat update not a clean no-op: " + JSON.stringify(repeat.stdout.slice(0, 300)));
    const docAfterOverwrite = git(client, ["show", "HEAD:" + KEEP_DOC]);
    assert(!docAfterOverwrite.includes("Local addition."), "--overwrite did not take the release version");
    assertMarker(client, r3new);
    const refs = tamdomasourceRefs(client);
    assert(refs.length === 1 && refs[0] === "refs/remotes/tamdomasource/release", "refs after migration " + refs.join(","));
    assertBlobUnreachable(client, mainOnlyBlob, "refusing client");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

// --- The map-carrying loadReleaseTrees path: with the old chain objects
// absent, an old-chain marker loads only through the map on disk; without
// the map file the same read fails naming the missing identity. ---

const loadReleaseTreesMapSection = (): void => {
  const root = mkdtempSync(path.join(tmpdir(), "roh-loadmap-"));
  try {
    const origin = buildOrigin(root);
    const client = buildClientShell(root, "probe-client", origin.frameworkDir);
    // Fetch only the rebuilt release: the old chain objects never enter.
    git(client, ["fetch", "-q", "tamdomasource", "release"]);
    const oldPresent = gitTry(client, ["cat-file", "-e", origin.r1old + "^{commit}"]);
    assert(!oldPresent.ok, "probe client premise wrong: old chain object present before migration");
    writeFile(client, MARKER, origin.r1old + NL);
    writeFile(client, MAP_REL, JSON.stringify(origin.mapObject, null, 2) + NL);
    commitAll(client, "consumer state with map");

    const probe = path.join(root, "probe.ts");
    writeFileSync(
      probe,
      'import { loadReleaseTrees } from ' + JSON.stringify(RUNNER_ABS) + ';\n' +
      'try {\n' +
      '  const trees = loadReleaseTrees(process.argv[2] as string);\n' +
      '  const entry = trees.installed.get("docs/keep.md");\n' +
      '  process.stdout.write("loaded " + String(trees.installed.size) + " keepdoc " + (entry === undefined ? "absent" : entry.blob) + "\\n");\n' +
      '} catch (error) {\n' +
      '  process.stderr.write((error instanceof Error ? error.name : "Error") + ": " + (error instanceof Error ? error.message : String(error)) + "\\n");\n' +
      '  process.exit(1);\n' +
      '}\n',
    );
    const withMap = spawnSync("bun", [probe, client], { encoding: "utf8", timeout: 120000 });
    assert(withMap.status === 0, "loadReleaseTrees with the map failed on an old-chain marker: " + String(withMap.stderr ?? "").slice(0, 400));
    const expectedBlob = git(origin.frameworkDir, ["rev-parse", origin.r1old + ":" + KEEP_DOC]);
    assert(String(withMap.stdout ?? "").includes("keepdoc " + expectedBlob), "loadReleaseTrees loaded the wrong installed tree: " + JSON.stringify(String(withMap.stdout ?? "").slice(0, 300)));

    rmSync(path.join(client, MAP_REL), { force: true });
    const withoutMap = spawnSync("bun", [probe, client], { encoding: "utf8", timeout: 120000 });
    assert(withoutMap.status !== 0, "loadReleaseTrees without the map succeeded on an unreachable old-chain marker — translation not exercised");
    assert(String(withoutMap.stderr ?? "").includes("ReleaseIdentityMissing"), "loadReleaseTrees failure is not ReleaseIdentityMissing: " + String(withoutMap.stderr ?? "").slice(0, 300));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

section("rebuild-chain", rebuildChainSection);
section("migration-clients", migrationClientsSection);
section("refusing-client", refusingClientSection);
section("load-release-trees-map", loadReleaseTreesMapSection);

if (failures.length > 0) {
  process.stdout.write("FAILED (" + String(failures.length) + "):" + NL);
  for (const f of failures) process.stdout.write("- " + f + NL);
  throw new Error(String(failures.length) + " section(s) failed");
}
process.stdout.write("release-only-history-ok" + NL);
