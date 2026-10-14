import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// shared-test-browser criterion 1 for the variant-parity lane:
// verify-variant-parity's self-test must run every fixture on one injected
// browser, so the module must export its run entry points for the caller to
// hold the launch. Importing the module must not run the CLI main (which
// exits 2 for missing args under an import).
//
// Proof the seam is real: a passing fixture is reviewed with an injected
// browser while the module's own launch path is made unreachable. If
// runParity ignores the injected browser and launches its own, the run
// fails and this test goes red.

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const MODULE = join(REPO, ".claude/skills/dev-build-astro/scripts/verify-variant-parity.ts");
const FIXTURES_DIR = join(
  REPO,
  ".claude/skills/dev-build-astro/test/variant-parity-fixtures",
);
const FIXTURE = join(FIXTURES_DIR, "plain-css");
const HELPER = join(REPO, ".claude/skills/_shared/libraries/browser-owner/index.mjs");

const CHILD = `
const mod = await import(${JSON.stringify(MODULE)});
if (typeof mod.runParity !== "function") { console.error("runParity not exported"); process.exit(9); }
const { chromium } = await import("@playwright/test");
const { launchTestBrowser } = await import(${JSON.stringify(HELPER)});
const browser = await launchTestBrowser(chromium, { headless: true });
const out = process.env.PARITY_OUT;
const failLaunch = async () => { throw new Error("launch must not be called: browser is injected"); };
const { code } = await mod.runParity(
  { variant: ${JSON.stringify(join(FIXTURE, "variant.html"))},
    dist: ${JSON.stringify(join(FIXTURE, "dist"))},
    code: ${JSON.stringify(join(FIXTURE, "manifest.json"))},
    record: ${JSON.stringify(join(FIXTURE, "record.json"))},
    out },
  { browser, launch: failLaunch },
);
await browser.close();
process.exit(code === 0 ? 0 : 11);
`;

test(
  "runParity is importable, injects one browser, and never launches its own",
  () => {
    const out = mkdtempSync(join(tmpdir(), "parity-seam-"));
    const run = spawnSync("bun", ["-e", CHILD], {
      cwd: REPO,
      encoding: "utf8",
      timeout: 120_000,
      env: { ...process.env, PARITY_OUT: out },
    });
    expect({ status: run.status, stderr: (run.stderr ?? "").slice(-1500) }).toMatchObject({ status: 0 });
  },
  130_000,
);

// Criterion 1's whole-lane launch budget for variant-parity: --self-test must
// launch exactly one browser for the entire fixture loop. The injection test
// above proves runParity honors an injected browser, but a selfTest that
// stopped passing it would still pass that test while launching one browser
// per fixture. This case counts chromium.launch calls across the real
// self-test loop: the shared launch inside selfTest plus any per-fixture
// fallback launch inside runParity's own default.
const CHILD_LANE = `
const { chromium } = await import("@playwright/test");
let launches = 0;
const orig = chromium.launch.bind(chromium);
chromium.launch = async (opts) => { launches += 1; return orig(opts); };
const mod = await import(${JSON.stringify(MODULE)});
if (typeof mod.selfTest !== "function") { console.error("selfTest not exported"); process.exit(9); }
const code = await mod.selfTest(${JSON.stringify(FIXTURES_DIR)});
console.log("launches=" + launches + " code=" + code);
if (code !== 0) process.exit(11);
process.exit(launches === 1 ? 0 : 12);
`;

test(
  "self-test launches exactly one browser across the whole fixture loop",
  () => {
    const run = spawnSync("bun", ["-e", CHILD_LANE], {
      cwd: REPO,
      encoding: "utf8",
      timeout: 600_000,
    });
    expect({ status: run.status, stdout: (run.stdout ?? "").slice(-600), stderr: (run.stderr ?? "").slice(-1200) }).toMatchObject({ status: 0 });
  },
  620_000,
);
