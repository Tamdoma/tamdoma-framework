// update-fixture-portability proof for the live-tree fixture harness
// (leaf D4): --shared clones copy no objects, the fixture release drops
// the updater's own reserved record, and an absent pinned commit throws
// the named FixtureSkip the runner reports as SKIP.

import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  publishRelease,
  requirePinned,
  spawnRunner,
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

  // small-truth-fixes done-criterion 3: publishRelease on a clone whose
  // checkout is detached away from main builds a release from the
  // checkout's commit. Before ref:"HEAD" the builder read refs/heads/main
  // and the git rm of the drop list threw on the mismatched checkout.
  // release-only-history: the parent shape moved to release-only — the
  // first publish pins the chain root, and the detached publish carries
  // exactly that root as its one parent with the detached content.
  test("a release published from a detached checkout builds from the detached commit with the previous release as its one parent", () => {
    const root = scratch();
    const dir = path.join(root, "framework");
    cloneSharedFramework(dir, "HEAD");
    const target: string = git(dir, ["rev-parse", "HEAD"]);
    const first = publishRelease(dir);
    expect(git(dir, ["rev-list", "--parents", "-n", "1", first]).trim().split(/\s+/).slice(1)).toEqual([]);
    writeFileSync(path.join(dir, "main-only-advance.txt"), "main moved on\n");
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-qm", "advance main past the detached release target"]);
    git(dir, ["checkout", "-q", "--detach", target]);
    writeFileSync(path.join(dir, "detached-content.txt"), "detached only\n");
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-qm", "detached release content"]);
    const release = publishRelease(dir);
    const parents = git(dir, ["rev-list", "--parents", "-n", "1", release]).trim().split(/\s+/).slice(1);
    expect(parents).toEqual([first]);
    const names = git(dir, ["ls-tree", "-r", "--name-only", release]).split(NL);
    expect(names).toContain("detached-content.txt");
    expect(names).not.toContain("main-only-advance.txt");
    const topLevel = git(dir, ["ls-tree", "--name-only", release]).split(NL);
    expect(topLevel).not.toContain("issues");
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

// harness-owns-empty-stdout criterion 1: a non-zero run that wrote stdout
// makes spawnRunner throw naming the run. Silent non-zero runs and exit-0
// runs with output pass through untouched: stdout is exit-0 output by
// contract, and a silent failure carries nothing to hide.
describe("spawnRunner empty-stdout contract", () => {
  const stub = (body: string): string => {
    const root = scratch();
    const script = path.join(root, "stub-runner.ts");
    writeFileSync(script, body);
    return script;
  };

  test("a non-zero exit after writing stdout throws naming the run", () => {
    const script = stub('process.stdout.write("failure text on stdout\\n");\nprocess.exit(1);\n');
    let thrown: Error | null = null;
    try {
      spawnRunner(script, "/", []);
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect((thrown as Error).message).toContain("stub-runner.ts");
    expect((thrown as Error).message).toContain("failure text on stdout");
  });

  test("a silent non-zero run returns its result untouched", () => {
    const script = stub('process.stderr.write("only stderr\\n");\nprocess.exit(1);\n');
    const result = spawnRunner(script, "/", []);
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("only stderr");
  });

  test("an exit-0 run keeps its stdout output", () => {
    const script = stub('process.stdout.write("exit-0 output\\n");\nprocess.exit(0);\n');
    const result = spawnRunner(script, "/", []);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("exit-0 output");
  });
});

// harness-owns-empty-stdout criterion 3 first half: no fixture keeps its
// own empty-stdout check on a runner run — the harness owns the contract.
// Scans the same runtime glob the suite runner uses plus replay-consumer.
describe("fixture stream-contract ownership", () => {
  const fixtureFiles = (): string[] => {
    const dir = import.meta.dir;
    const top = readdirSync(dir)
      .filter((name) => name.endsWith(".fixtures.ts"))
      .map((name) => path.join(dir, name));
    const historyDir = path.join(dir, "framework-history");
    const history = existsSync(historyDir)
      ? readdirSync(historyDir)
          .filter((name) => name.endsWith(".fixtures.ts"))
          .map((name) => path.join(historyDir, name))
      : [];
    return top.concat(history);
  };

  test("no fixture file asserts empty stdout on a runner result", () => {
    const offenders: string[] = [];
    for (const file of fixtureFiles()) {
      const text = readFileSync(file, "utf8");
      const lines = text.split(NL);
      for (let i = 0; i < lines.length; i++) {
        if (/\.stdout\s*!==\s*""/.test(lines[i] as string)) {
          offenders.push(path.basename(file) + ":" + String(i + 1));
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  // Criterion 2 static half (a): root-lock never concatenates the result
  // streams, so the staged-failure case reads bun's detail from stderr
  // alone; the behavioral half is the fixture suite passing case N.
  test("root-lock fixtures never concatenate result streams", () => {
    const text = readFileSync(path.join(import.meta.dir, "root-lock.fixtures.ts"), "utf8");
    const hits: string[] = [];
    const lines = text.split(NL);
    for (let i = 0; i < lines.length; i++) {
      if (/\w+\.stdout\s*\+\s*\w+\.stderr/.test(lines[i] as string)) {
        hits.push("root-lock.fixtures.ts:" + String(i + 1));
      }
    }
    expect(hits).toEqual([]);
  });

  // Criterion 2 static half (b): replay-consumer refusal cases take their
  // detail from stderr alone. The old-generation haltNote is a diagnostic
  // for a runner that writes both streams and is out of scope.
  test("replay-consumer refusal details read stderr alone", () => {
    const text = readFileSync(path.join(import.meta.dir, "replay-consumer.ts"), "utf8");
    const hits: string[] = [];
    const lines = text.split(NL);
    for (let i = 0; i < lines.length; i++) {
      if (/run\.stdout\s*\+\s*run\.stderr/.test(lines[i] as string)) {
        hits.push("replay-consumer.ts:" + String(i + 1));
      }
    }
    expect(hits).toEqual([]);
    const refusals: RegExpMatchArray | null = text.match(/^const\s+replayRefusals\b[\s\S]*?^};/m);
    if (refusals === null) {
      throw new Error("replay-consumer.ts is missing the replayRefusals block");
    }
    expect(refusals[0]).toMatch(/\brun\s*\.\s*stderr\b/);
    expect(refusals[0].match(/\brun\s*\.\s*stdout\b/g)).toBeNull();
  });
});
