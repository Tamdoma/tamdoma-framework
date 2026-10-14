import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// shared-test-browser criteria 1, 2 and 4 at the real lane boundary: the
// review-variants self-test lane shares one page-measure browser across all
// in-process cases, keeps exactly one spawned-CLI integration case (whose
// child launches one browser, recorded inside self-test.log), and reports a
// browser launch failure once for the whole lane, not per case.
//
// Counted lines are launch ATTEMPTS: page-measure prints "runtime <dir>"
// when the attempt begins, including the launch-failure proof case and the
// spawned CLI case (the two exemptions criterion 1 names). The normal path
// is the shared launch alone: in-process = shared + missing-browser proof,
// spawned = the one CLI integration case.

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const RUNNER = join(
  REPO,
  ".claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs",
);

const launchesIn = (text: string): number =>
  text.split("\n").filter((l) => l.startsWith("page-measure: runtime /")).length;

test(
  "review-variants self-test starts one shared browser plus one spawned-CLI case browser",
  () => {
    // The runner leaves a caller-owned output dir in place, so self-test.log
    // survives a green run for this test to read.
    const out = mkdtempSync(join(tmpdir(), "variant-review-shared-browser-"));
    try {
      const run = spawnSync("bun", [RUNNER, "--self-test"], {
        cwd: REPO,
        encoding: "utf8",
        timeout: 600_000,
        env: { ...process.env, REVIEW_VARIANTS_SELF_TEST_OUT: out },
      });
      const stderr = run.stderr ?? "";
      expect(run.status, stderr.slice(-2000)).toBe(0);
      const inProcessLaunches = launchesIn(stderr);
      const logPath = join(out, "self-test.log");
      expect(existsSync(logPath)).toBe(true);
      const log = readFileSync(logPath, "utf8");
      const spawnedLaunches = launchesIn(log);
      expect({ inProcessLaunches, spawnedLaunches }).toEqual({
        inProcessLaunches: 2,
        spawnedLaunches: 1,
      });
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
    // Exactly one case ran through the spawned CLI: every other case must
    // have run in-process, which the launch counts already prove.
  },
  620_000,
);

test(
  "a lane browser failure is reported once, not per case",
  () => {
    const run = spawnSync("bun", [RUNNER, "--self-test"], {
      cwd: REPO,
      encoding: "utf8",
      timeout: 120_000,
      env: { ...process.env, CDP_BROWSER_BINARY: "/nonexistent/browser/shared-test-browser" },
    });
    const stderr = run.stderr ?? "";
    expect(run.status).not.toBe(0);
    const reports = stderr.split("BROWSER_UNAVAILABLE").length - 1;
    expect({ reports, tail: stderr.slice(-1200) }).toMatchObject({ reports: 1 });
  },
  130_000,
);
