import { afterEach, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture } from "./helpers/index";

const HERE = import.meta.dir;
const SCRIPT_DIR = path.join(HERE, "..", "scripts");

const scratchRoots: string[] = [];

// Registered env values never printed by any script output.
const FOOTER_VALUE = "Banner Test Footer 9d1e";

afterEach(async () => {
  while (scratchRoots.length > 0) {
    const root = scratchRoots.pop() as string;
    await rm(root, { recursive: true, force: true });
  }
});

process.env["TEST_EMDASH_FOOTER_LABEL"] ??= FOOTER_VALUE;
process.env["TEST_EMDASH_SENDER_DOMAIN"] ??= "mail.banner-test.invalid";
// Peer worktrees share the default browser-core runtime profile; an
// isolated runtime dir keeps the script-execution gate's browser launch
// free of profile-lock collisions when suites run concurrently. Kept under
// /tmp because the daemon's Unix socket path must stay under Node's ~107 char
// limit, which a long TMPDIR (akrogon seats) exceeds.
const browserRuntimeDir: string = mkdtempSync("/tmp/bc-sb-");
scratchRoots.push(browserRuntimeDir);
process.env["BROWSER_CORE_RUNTIME_DIR"] ??= browserRuntimeDir;

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(script: string, args: string[], cwd: string): RunResult {
  const proc = Bun.spawnSync([process.execPath, path.join(SCRIPT_DIR, script), ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

// F4-remainder: a simple_banner build keeps its complete consent behavior
// through conversion — the visible accept/reject controls render from the
// layout on every EmDash page and the real chain plus all 16 gates pass.
test("simple_banner fixture converts with banner preserved and all gates green", async () => {
  const scratchRoot = await mkdtemp(path.join(os.tmpdir(), "banner-chain-"));
  scratchRoots.push(scratchRoot);
  const projectDir = await copyFixture("fixture-simple-banner", scratchRoot);
  const inputs = (name: string): string => path.join(projectDir, "inputs", name);

  const steps: Array<[string, string[]]> = [
    ["write-profile.ts", ["--project", projectDir, "--deploy-config", inputs("deploy.yaml"), "--analytics-config", inputs("analytics-config.yaml"), "--registry", inputs("deploy-registry.json")]],
    ["build-seed.ts", ["--project", projectDir, "--composition-maps", inputs("composition-maps"), "--redirect-map", inputs("approved-redirect-map.json")]],
    ["fill-local.ts", ["--project", projectDir]],
    ["crawl-compare.ts", ["--project", projectDir]],
    ["run-gates.ts", ["--project", projectDir, "--composition-maps-path", inputs("composition-maps"), "--analytics-config-path", inputs("analytics-config.yaml")]],
  ];
  const outputs: Record<string, RunResult> = {};
  for (const [script, args] of steps) {
    const result = run(script, args, projectDir);
    outputs[script] = result;
    expect(result.out).not.toContain(FOOTER_VALUE);
    expect(result.exitCode).toBe(0);
  }

  const layout = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  expect(layout).toContain('id=\\\"consent-banner\\\"');
  expect(layout).toContain("data-consent-accept");
  expect(layout).toContain("data-consent-reject");
  expect(layout).toContain("gtag('consent', 'default'");
  expect(layout).toContain("'analytics_storage': 'denied'");
  expect(layout).toContain("gtag('consent', 'update'");
  expect(layout).toContain("localStorage");
  expect(layout).toContain("GTM-BANN01");

  for (const rel of ["index.html", "locations/north-town.html", "404.html"]) {
    const html = readFileSync(path.join(projectDir, "dist-emdash", rel), "utf8");
    expect(html).toContain('id="consent-banner"');
    expect(html).toContain("data-consent-accept");
    expect(html).toContain("data-consent-reject");
  }

  const report = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".compare-report.json"), "utf8")) as { issues: unknown[] };
  expect(report.issues).toEqual([]);

  const gatesOut = (outputs["run-gates.ts"] as RunResult).out;
  expect(gatesOut).toContain("consent-lifecycle: pass");
  expect(gatesOut).toContain("analytics-id-presence: pass");
  expect(gatesOut).toContain("script-execution: pass");
  expect(gatesOut).toContain("16 pass, 0 fail");
}, 600000);
