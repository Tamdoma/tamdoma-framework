// update-fixture-portability proof for the live-tree fixture harness
// (leaf D4): --shared clones copy no objects, the fixture release drops
// the updater's own reserved record, and an absent pinned commit throws
// the named FixtureSkip the runner reports as SKIP.

import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  FixtureSkip,
  RESERVED_PATHS as HARNESS_RESERVED,
  WORKTREE_ROOT,
  cloneSharedFramework,
  git,
  publishFixtureRelease,
  requirePinned,
} from "./fixture-harness";
import { RESERVED_PATHS as UPDATER_RESERVED } from "../scripts/run-factory-update";
import { execFileSync } from "node:child_process";

const NL = String.fromCharCode(10);
const HEAD_SHA = execFileSync("git", ["-C", WORKTREE_ROOT, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const OLD_BASE = "5234db4668636cd438d31e14199d17a2cd65e601";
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

  test("cloneSharedFramework shares objects and checks out main at the asked ref", () => {
    const root = scratch();
    const dir = path.join(root, "framework");
    cloneSharedFramework(dir, OLD_BASE);
    const alternates = path.join(dir, ".git/objects/info/alternates");
    expect(existsSync(alternates)).toBe(true);
    const target = readFileSync(alternates, "utf8").trim();
    expect(existsSync(target)).toBe(true);
    expect(git(dir, ["rev-parse", "main"])).toBe(OLD_BASE);
    expect(git(dir, ["cat-file", "-t", HEAD_SHA])).toBe("commit");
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
      requirePinned(dir, [ZERO, OLD_BASE]);
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect((thrown as Error).name).toBe("FixtureSkip");
    expect((thrown as Error).message).toContain(ZERO);
    expect(thrown instanceof FixtureSkip).toBe(true);
  });
});
