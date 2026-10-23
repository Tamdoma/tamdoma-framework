// Proof for leaf file-url-paths done criteria 1 and 2: the factory-update
// and EmDash consumers, plus the upgrade's package read, spec copy and
// helper launches, run green from a checkout whose path holds a space, `#`,
// `%` and `+`. Criterion 2: reverting one site to raw `.pathname` in the
// same copy makes the run fail on that site.
//
// The copy is a real local clone checked out at this HEAD: several
// consumers clone the framework root or run git probes (check-ignore)
// against it, so tracked files alone are not enough. A fresh
// `bun install` follows, so import.meta.url of every migrated site
// resolves under the spaced root. Consumers run at their real entries:
// the factory fixture suites through run-fixtures.ts, the green-at-base
// EmDash suites through `bun test`, and the hooks fixture-install test.

import { afterAll, describe, expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dir, "../../../..");
const COPY_LABEL = "factory copy #1%+";

const roots: string[] = [];
// Deleting the clones (each with a copyfile node_modules) exceeds bun's
// default 5s hook timeout under parallel verify load; budget it like the
// tests that produced them.
afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
}, { timeout: 120000 });

interface Step {
  label: string;
  cmd: string[];
  cwd: string;
}

interface StepResult {
  step: Step;
  status: number;
  output: string;
}

const runStep = (step: Step): StepResult => {
  const result = spawnSync(step.cmd[0], step.cmd.slice(1), {
    cwd: step.cwd,
    encoding: "utf8",
    env: process.env,
    timeout: 1800000,
  });
  return {
    step,
    status: result.status === null ? 1 : result.status,
    output: String(result.stdout ?? "") + String(result.stderr ?? ""),
  };
};

const makeCopy = (): string => {
  const parent = mkdtempSync(path.join(tmpdir(), "spaced-checkout-"));
  roots.push(parent);
  const copy = path.join(parent, COPY_LABEL);
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();
  execFileSync("git", ["clone", "-q", "--no-checkout", REPO_ROOT, copy], { cwd: REPO_ROOT });
  execFileSync("git", ["checkout", "-q", head], { cwd: copy });
  const install = runStep({
    label: "bun install",
    cmd: ["bun", "install", "--frozen-lockfile", "--backend=copyfile"],
    cwd: copy,
  });
  if (install.status !== 0) {
    throw new Error("bun install failed in spaced copy: " + install.output.slice(-2000));
  }
  return copy;
};

const consumerSteps = (copy: string): Step[] => [
  {
    label: "factory-update fixtures",
    cmd: ["bun", ".claude/skills/admin-factory-update/test/run-fixtures.ts"],
    cwd: copy,
  },
  // Only suites green at base run here. run-gates.test.ts (crawl gate) and
  // write-profile.test.ts (kit drift) are already red on base, so they
  // cannot witness this leaf's change; their raw migrated sites (map B F1)
  // are covered by the lint rule and the scope grep instead.
  ...[
    "./.claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts",
    "./.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts",
    "./.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts",
    "./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts",
    "./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts",
    "./.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts",
    "./.claude/skills/dev-build-emdash/test/upgrade.test.ts",
  ].map((file): Step => ({ label: file, cmd: ["bun", "test", file], cwd: copy })),
  {
    label: "fixture-install",
    cmd: ["bun", "test", "./.claude/hooks/tests/fixture-install.test.ts"],
    cwd: copy,
  },
];

const RAW_SITE = path.join(".claude", "skills", "admin-factory-update", "test", "fixture-harness.ts");
const RAW_LINE = 'export const RUNNER_PATH = new URL("../scripts/run-factory-update.ts", import.meta.url).pathname;\n';

const revertSite = (copy: string): void => {
  const file = path.join(copy, RAW_SITE);
  const source = readFileSync(file, "utf8");
  const migrated = 'export const RUNNER_PATH = fileURLToPath(new URL("../scripts/run-factory-update.ts", import.meta.url));\n';
  if (!source.includes(migrated)) {
    throw new Error("expected migrated RUNNER_PATH line not found in copy");
  }
  writeFileSync(file, source.replace(migrated, RAW_LINE));
};

describe("checkout under a path with space, #, % and +", () => {
  test("all consumers resolve their paths and pass", () => {
    const copy = makeCopy();
    const failures = consumerSteps(copy)
      .map(runStep)
      .filter((result) => result.status !== 0);
    for (const failure of failures) {
      console.error("FAIL " + failure.step.label + ":\n" + failure.output.slice(-3000));
    }
    expect(failures.map((f) => f.step.label)).toEqual([]);
  }, 1800000);

  test("reverting one site to raw .pathname fails that consumer", () => {
    const copy = makeCopy();
    revertSite(copy);
    const result = runStep({
      label: "factory-update fixtures",
      cmd: ["bun", ".claude/skills/admin-factory-update/test/run-fixtures.ts"],
      cwd: copy,
    });
    expect(result.status).toBe(1);
  }, 1800000);
});
