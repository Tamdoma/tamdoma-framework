import { afterAll, afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture } from "./helpers/index";
import { mintBrowserRuntime, removeBrowserRuntime } from "../../_shared/libraries/browser-owner/index.mjs";

const HERE = import.meta.dir;
const SCRIPT_DIR = path.join(HERE, "..", "scripts");
const GATES_PATH = path.join(HERE, "..", "verification-gates.json");

const scratchRoots: string[] = [];

const CARD_TOKENS = `meta:
  project: "Fixture Banner Site"
  theme_mode: "light"
semantic:
  colors:
    light:
      brand:
        accent: "#985304"
        onAccent: "#FFFFFF"
`;

// Registered env values never printed by any script output.
const FOOTER_VALUE = "Banner Test Footer 9d1e";

afterEach(async () => {
  while (scratchRoots.length > 0) {
    const root = scratchRoots.pop() as string;
    detachRm(root);
  }
});

process.env["TEST_EMDASH_FOOTER_LABEL"] ??= FOOTER_VALUE;
process.env["TEST_EMDASH_SENDER_DOMAIN"] ??= "mail.banner-test.invalid";
// Peer worktrees share the default blepsis runtime profile; an isolated
// runtime pair keeps the script-execution gate's browser launch free of
// profile-lock collisions when suites run concurrently. The daemon socket
// binds under the short $XDG_RUNTIME_DIR/pm- link while every byte stays in
// the run TMPDIR (browser-socket-runtime). BLEPSIS_RUNTIME_DIR and
// CDP_PROFILE_DIR are always set as a pair: pairing a foreign runtime with
// this profile makes blepsis pin a profile it did not launch.
const browserRuntime: { link: string; dir: string } = mintBrowserRuntime("bc-sb-");
const priorBlepsisRuntime: string | undefined = process.env["BLEPSIS_RUNTIME_DIR"];
const priorProfileDir: string | undefined = process.env["CDP_PROFILE_DIR"];
process.env["BLEPSIS_RUNTIME_DIR"] = browserRuntime.link;
process.env["CDP_PROFILE_DIR"] = path.join(browserRuntime.dir, "browser-profile");

afterAll(() => {
  if (priorBlepsisRuntime === undefined) delete process.env["BLEPSIS_RUNTIME_DIR"];
  else process.env["BLEPSIS_RUNTIME_DIR"] = priorBlepsisRuntime;
  if (priorProfileDir === undefined) delete process.env["CDP_PROFILE_DIR"];
  else process.env["CDP_PROFILE_DIR"] = priorProfileDir;
  removeBrowserRuntime(browserRuntime);
});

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
    ["write-profile.ts", ["--project", projectDir, "--deploy-config", inputs("deploy.yaml"), "--analytics-config", inputs("analytics-config.yaml"), "--registry", inputs("deploy-registry.json"), "--composition-maps", inputs("composition-maps")]],
    ["build-seed.ts", ["--project", projectDir, "--composition-maps", inputs("composition-maps"), "--redirect-map", inputs("approved-redirect-map.json")]],
    ["fill-local.ts", ["--project", projectDir]],
    ["crawl-compare.ts", ["--project", projectDir]],
  ];
  const outputs: Record<string, RunResult> = {};
  for (const [script, args] of steps) {
    const result = run(script, args, projectDir);
    outputs[script] = result;
    expect(result.out).not.toContain(FOOTER_VALUE);
    expect(result.exitCode).toBe(0);
    if (script === "fill-local.ts") {
      // Converted pages tag /og-image.jpg and crawl-compare fails on an
      // unserved same-site social image, so the card must exist first
      // (same contract as crawl-compare.test.ts setupFilledProject).
      const designDir = path.join(projectDir, "design-system");
      await mkdir(designDir, { recursive: true });
      writeFileSync(path.join(designDir, "tokens.yaml"), CARD_TOKENS);
      const card = run(path.join("..", "..", "dev-build-astro", "scripts", "social-card.ts"), ["--project-path", projectDir, "--design-system", designDir], projectDir);
      expect(card.exitCode).toBe(0);
    }
  }

  // Transient shared-machine Chrome failures are retryable by contract;
  // same retry shape as route-fidelity's runWithBrowserRetry.
  const published: { built_root: string } = JSON.parse(readFileSync(path.join(projectDir, ".build-published.json"), "utf8"));
  const gatesArgs = ["--project", projectDir, "--dist-root", published.built_root, "--composition-maps-path", inputs("composition-maps"), "--analytics-config-path", inputs("analytics-config.yaml")];
  let gates = run("run-gates.ts", gatesArgs, projectDir);
  for (let i = 0; i < 2 && (gates.out.includes("browser_launch_failed") || gates.out.includes("daemon_start_failed")); i++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    gates = run("run-gates.ts", gatesArgs, projectDir);
  }
  outputs["run-gates.ts"] = gates;
  expect(gates.out).not.toContain(FOOTER_VALUE);
  expect(gates.exitCode).toBe(0);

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
  const summary = /\[run-gates\] (\d+) pass, (\d+) fail, (\d+) skip/.exec(gatesOut);
  expect(summary).not.toBeNull();
  const blocking = (JSON.parse(readFileSync(GATES_PATH, "utf8")) as { gates: Array<{ blocking?: boolean }> })
    .gates.filter((g) => g.blocking === true).length;
  expect(Number((summary as RegExpExecArray)[2])).toBe(0);
  expect(Number((summary as RegExpExecArray)[1])).toBe(blocking);
}, 600000);
