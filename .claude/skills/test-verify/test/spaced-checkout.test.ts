// Proof for leaf spaced-checkout-shrink done criteria 1 and 3: a path
// reader loads green from a temp directory whose path holds a space, `#`,
// `%` and `+`, built by copying only its own import chain — no clone,
// worktree, archive, bun install or consumer-suite rerun.
//
// The witnessed reader is the factory-update fixture harness
// (fixture-harness.ts): loading it resolves RUNNER_PATH,
// GENESIS_RUNNER_PATH and WORKTREE_ROOT at module scope and throws unless
// the two runner files exist beside the copy. Its import chain is
// fixture-harness.ts -> release-publisher.ts -> scripts/release-build.ts
// -> workflow/scripts/lib/consumer-exclusions.ts,
// plus scripts/root-files.ts (harness import), test/run-with-genesis.ts and
// scripts/run-factory-update.ts (module-scope existence checks). Every
// other reader the old spaced copy reached carries its special-path sites
// as `new URL(..., import.meta.url).pathname` candidates, a defect class
// already caught by the kept file-url-lint check (biome plugin + scope
// scan); implementation/report.md lists each with its planted evidence.

import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(import.meta.dir, "../../../..");
const WITNESS_LABEL = "factory witness #1%+";

// The reader plus every file its load touches: relative imports and the two
// module-scope existsSync targets.
const CHAIN = [
  ".claude/skills/admin-factory-update/test/fixture-harness.ts",
  ".claude/skills/admin-factory-update/test/release-publisher.ts",
  ".claude/skills/admin-factory-update/test/run-with-genesis.ts",
  ".claude/skills/admin-factory-update/scripts/release-build.ts",
  ".claude/workflow/scripts/lib/consumer-exclusions.ts",
  ".claude/skills/admin-factory-update/scripts/root-files.ts",
  ".claude/skills/admin-factory-update/scripts/run-factory-update.ts",
];

const HARNESS_REL = ".claude/skills/admin-factory-update/test/fixture-harness.ts";
const MIGRATED = 'export const RUNNER_PATH = fileURLToPath(new URL("../scripts/run-factory-update.ts", import.meta.url));';
const RAW_SITE = 'export const RUNNER_PATH = new URL("../scripts/run-factory-update.ts", import.meta.url).pathname;';

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

const makeSpacedCopy = (): string => {
  const copy = path.join(mkdtempSync(path.join(tmpdir(), "spaced-checkout-")), WITNESS_LABEL);
  roots.push(copy);
  for (const rel of CHAIN) {
    cpSync(path.join(REPO_ROOT, rel), path.join(copy, rel), { recursive: true });
  }
  return copy;
};

describe("reader loaded from a spaced temp directory", () => {
  test("fixture-harness chain loads green under a space, #, % and + path", async () => {
    const copy = makeSpacedCopy();
    const harness = await import(pathToFileURL(path.join(copy, HARNESS_REL)).href);
    expect(harness.RUNNER_PATH).toBe(path.join(copy, ".claude/skills/admin-factory-update/scripts/run-factory-update.ts"));
    expect(harness.GENESIS_RUNNER_PATH).toBe(path.join(copy, ".claude/skills/admin-factory-update/test/run-with-genesis.ts"));
    expect(harness.WORKTREE_ROOT).toBe(copy + path.sep);
  });

  test("deliberate break: planting raw .pathname in the copy makes the load fail", async () => {
    const copy = makeSpacedCopy();
    const harnessPath = path.join(copy, HARNESS_REL);
    const source = readFileSync(harnessPath, "utf8");
    if (!source.includes(MIGRATED)) {
      throw new Error("expected migrated RUNNER_PATH line not found in copy");
    }
    writeFileSync(harnessPath, source.replace(MIGRATED, RAW_SITE));
    const probe = spawnSync("bun", ["-e", `await import(${JSON.stringify(pathToFileURL(harnessPath).href)})`], { encoding: "utf8" });
    expect(probe.status).not.toBe(0);
    expect(String(probe.stderr)).toContain("runner not found");
  });
});
