import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// shared-test-browser criterion 4 at the real lane boundary: a browser
// launch failure is reported once for the whole review-variants self-test
// lane, not per case. The launch budget (criteria 1 and 2) is asserted by the
// self-test itself.

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const RUNNER = join(
  REPO,
  ".claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs",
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
