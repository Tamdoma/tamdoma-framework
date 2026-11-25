// update-fixture-portability proof for the live-tree fixture harness
// (leaf D4): --shared clones copy no objects, the fixture release drops
// the updater's own reserved record, and an absent pinned commit throws
// the named FixtureSkip the runner reports as SKIP.

import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  FixtureSkip,
  RESERVED_PATHS as HARNESS_RESERVED,
  WORKTREE_ROOT,
  cloneShared,
  cloneSharedFramework,
  git,
  publishFixtureRelease,
  requirePinned,
} from "./fixture-harness";
import { RESERVED_PATHS as UPDATER_RESERVED } from "../scripts/run-factory-update";
import { execFileSync } from "node:child_process";

const NL = String.fromCharCode(10);
const HEAD_SHA = execFileSync("git", ["-C", WORKTREE_ROOT, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const ZERO = "0000000000000000000000000000000000000000";

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) {
    rmSync(root, { recursive: true, force: true });
  }
});

const scratch = (): string => {
  const root = mkdtempSync(path.join(tmpdir(), "harness-proof-"));
  roots.push(root);
  return root;
};

describe("live-tree fixture harness", () => {
  test("the reserved record is one object shared with the updater", () => {
    expect(HARNESS_RESERVED).toBe(UPDATER_RESERVED);
    expect([...UPDATER_RESERVED].sort()).toEqual([".claude/installed-release", ".spec", "issues"]);
  });

  test("a shared clone copies no objects and resolves them through alternates", () => {
    // framework-history-fixtures: the old OLD_BASE case read framework
    // history, which fails in a consumer or shallow checkout; the
    // object-sharing property is proven against a synthetic source repo:
    // the clone checks out the older ref and resolves a dangling object
    // the copy never carries.
    const root = scratch();
    const src = path.join(root, "src");
    mkdirSync(src, { recursive: true });
    git(src, ["init", "-q", "-b", "main"]);
    git(src, ["config", "user.email", "fixtures@example.com"]);
    git(src, ["config", "user.name", "Fixture Runner"]);
    git(src, ["config", "commit.gpgsign", "false"]);
    writeFileSync(path.join(src, "a.txt"), "a\n");
    git(src, ["add", "-A"]);
    git(src, ["commit", "-qm", "one"]);
    const c1 = git(src, ["rev-parse", "HEAD"]);
    writeFileSync(path.join(src, "b.txt"), "b\n");
    git(src, ["add", "-A"]);
    git(src, ["commit", "-qm", "two"]);
    // A dangling object unreachable from every source ref: a copying clone
    // never carries it, so resolving it in the clone proves the objects
    // come through alternates and were not copied.
    writeFileSync(path.join(src, "dangling.bin"), "dangling\n");
    const dangling = git(src, ["hash-object", "-w", "dangling.bin"]);
    const dir = path.join(root, "clone");
    cloneShared(src, dir);
    git(dir, ["checkout", "-qB", "main", c1]);
    const alternates = path.join(dir, ".git/objects/info/alternates");
    expect(existsSync(alternates)).toBe(true);
    const target = readFileSync(alternates, "utf8").trim();
    expect(existsSync(target)).toBe(true);
    expect(git(dir, ["rev-parse", "main"])).toBe(c1);
    expect(git(dir, ["cat-file", "-t", dangling])).toBe("blob");
  });

  test("a fixture release built from a consumer-shaped clone carries no reserved path", () => {
    const root = scratch();
    const dir = path.join(root, "framework");
    cloneSharedFramework(dir, "HEAD");
    // Consumer shape: tracked marker, tracked .spec, consumer file.
    const markerDir = path.join(dir, ".claude");
    const specDir = path.join(dir, ".spec/state");
    execFileSync("mkdir", ["-p", markerDir, specDir, path.join(dir, "consumer")]);
    execFileSync("sh", ["-c", "echo deadbeef > .claude/installed-release && echo s > .spec/state/x.md && echo c > consumer/file.md"], { cwd: dir });
    git(dir, ["add", "-f", "-A"]);
    git(dir, ["commit", "-qm", "consumer-shape"]);
    const release = publishFixtureRelease(dir);
    const paths = git(dir, ["ls-tree", "-r", "--name-only", release]).split(NL);
    expect(paths).toContain("consumer/file.md");
    for (const p of paths) {
      expect(p === ".claude/installed-release" || p === ".spec" || p.startsWith(".spec/") || p === "issues" || p.startsWith("issues/")).toBe(false);
    }
  });

  test("requirePinned throws FixtureSkip naming the first absent commit", () => {
    const root = scratch();
    const dir = path.join(root, "framework");
    cloneSharedFramework(dir, "HEAD");
    requirePinned(dir, [HEAD_SHA]);
    let thrown: Error | null = null;
    try {
      requirePinned(dir, [ZERO, HEAD_SHA]);
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect((thrown as Error).name).toBe("FixtureSkip");
    expect((thrown as Error).message).toContain(ZERO);
    expect(thrown instanceof FixtureSkip).toBe(true);
  });
});
