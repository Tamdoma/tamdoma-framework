/**
 * Consent ad-signals suite (consent-ad-signals, criteria 2 and 3).
 *
 * Runs verify-script-execution.js against built fixture pages with real
 * blepsis, the browser runtime isolated through mintBrowserRuntime the same
 * way dev-build-emdash/test/simple-banner.test.ts isolates it. Each fixture
 * dir holds analytics-config.yaml, a static dist/ served by the verifier on
 * loopback, and src/data/analytics.public.json; the only loader the page
 * references is the local /gtag/js stub.
 *
 * Fixtures are copied to a mkdtemp scratch per run so the verifier's
 * .script-execution-report.json never lands inside the checkout.
 *
 * ads-on fixtures set privacy.consent.ad_signals: true. The verifier walks
 * the consent cases in a fixed order (accept, accept_saved, reject,
 * reject_saved, reject_scope_expand, accept_scope_change, legacy_granted);
 * a *-fail fixture breaks one case and the run must fail naming it.
 *
 * ads-off fixtures omit or false the key: accept must queue an update
 * granting analytics_storage with all ad signals denied, and an
 * installed-style banner without a reject marker or restore call passes.
 *
 * mode-none fixtures (no banner, default granted) check the emitted default
 * grants the offered scope: all four signals with ad_signals: true,
 * analytics_storage only with ad_signals: false. A mismatch either way
 * fails naming the "default" case.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, readdirSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { mintBrowserRuntime, removeBrowserRuntime } from "../../_shared/libraries/browser-owner/index.mjs";

const HERE: string = import.meta.dir;
const VERIFY_SCRIPT: string = path.join(HERE, "..", "scripts", "verify-script-execution.js");
const FIXTURE_ROOT: string = path.join(HERE, "consent-ad-signals");
const REPORT_NAME = ".script-execution-report.json";
const GOOGLE_HOST = /googletagmanager\.com|google-analytics\.com|googlesyndication|doubleclick/i;
const SLOW = { timeout: 240_000 };

const scratchRoots: string[] = [];

// Isolated runtime pair so concurrent suites never share a browser profile;
// same contract as dev-build-emdash simple-banner.test.ts.
let browserRuntime: { link: string; dir: string };
let priorBlepsisRuntime: string | undefined;
let priorProfileDir: string | undefined;

beforeAll(() => {
  browserRuntime = mintBrowserRuntime("cas-");
  priorBlepsisRuntime = process.env["BLEPSIS_RUNTIME_DIR"];
  priorProfileDir = process.env["CDP_PROFILE_DIR"];
  process.env["BLEPSIS_RUNTIME_DIR"] = browserRuntime.link;
  process.env["CDP_PROFILE_DIR"] = path.join(browserRuntime.dir, "browser-profile");
});

afterAll(() => {
  if (priorBlepsisRuntime === undefined) delete process.env["BLEPSIS_RUNTIME_DIR"];
  else process.env["BLEPSIS_RUNTIME_DIR"] = priorBlepsisRuntime;
  if (priorProfileDir === undefined) delete process.env["CDP_PROFILE_DIR"];
  else process.env["CDP_PROFILE_DIR"] = priorProfileDir;
  removeBrowserRuntime(browserRuntime);
  while (scratchRoots.length > 0) {
    rmSync(scratchRoots.pop() as string, { recursive: true, force: true });
  }
});

interface Case {
  fixture: string;
  exit: 0 | 1;
  verdict: "pass" | "fail";
  /** Case token a fail run must name on stderr. */
  token?: string;
}

const CASES: Case[] = [
  // Criterion 3: ads-off (key absent / false)
  { fixture: "adsoff-pass", exit: 0, verdict: "pass" },
  { fixture: "adsoff-fail", exit: 1, verdict: "fail", token: "accept" },
  // Criterion 2: ad_signals: true
  { fixture: "accept-pass", exit: 0, verdict: "pass" },
  { fixture: "accept-fail", exit: 1, verdict: "fail", token: "accept" },
  { fixture: "reject-pass", exit: 0, verdict: "pass" },
  { fixture: "reject-fail", exit: 1, verdict: "fail", token: "reject_saved" },
  { fixture: "reject-expand-pass", exit: 0, verdict: "pass" },
  { fixture: "reject-expand-fail", exit: 1, verdict: "fail", token: "reject_scope_expand" },
  { fixture: "accept-scope-pass", exit: 0, verdict: "pass" },
  { fixture: "accept-scope-fail", exit: 1, verdict: "fail", token: "accept_scope_change" },
  { fixture: "legacy-pass", exit: 0, verdict: "pass" },
  { fixture: "legacy-fail", exit: 1, verdict: "fail", token: "legacy_granted" },
  // mode none + default granted: the default grants the offered scope
  { fixture: "mode-none-ads-granted-pass", exit: 0, verdict: "pass" },
  { fixture: "mode-none-ads-denied-fail", exit: 1, verdict: "fail", token: "SCRIPT_EXECUTION_CONSENT_CASE_FAIL: default" },
  { fixture: "adsoff-granted-fail", exit: 1, verdict: "fail", token: "SCRIPT_EXECUTION_CONSENT_CASE_FAIL: default" },
];

function fixtureFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry: string): string[] => {
    const entryPath = path.join(dir, entry);
    return statSync(entryPath).isDirectory() ? fixtureFiles(entryPath) : [entryPath];
  });
}

interface GateRun {
  exitCode: number | null;
  stderr: string;
  report: { verdict?: string; gate?: string; reason?: string } | null;
}

function runGate(fixture: string, rewritePage: (html: string) => string = (html: string): string => html): GateRun {
  const src: string = path.resolve(FIXTURE_ROOT, fixture);
  const name: string = path.basename(src);
  const scratch = mkdtempSync(path.join(os.tmpdir(), `cas-${name}-`));
  scratchRoots.push(scratch);
  const projectDir = path.join(scratch, name);
  cpSync(src, projectDir, { recursive: true });
  const pagePath: string = path.join(projectDir, "dist", "index.html");
  writeFileSync(pagePath, rewritePage(readFileSync(pagePath, "utf8")));
  const proc = spawnSync(
    process.execPath,
    [
      VERIFY_SCRIPT,
      projectDir,
      "--analytics-config-path",
      path.join(projectDir, "analytics-config.yaml"),
      "--dist-root",
      path.join(projectDir, "dist"),
    ],
    { encoding: "utf8", env: { ...process.env }, timeout: 180_000 },
  );
  const reportPath = path.join(projectDir, REPORT_NAME);
  const report = existsSync(reportPath)
    ? (JSON.parse(readFileSync(reportPath, "utf8")) as { verdict?: string; gate?: string; reason?: string })
    : null;
  return { exitCode: proc.status, stderr: proc.stderr ?? "", report };
}

test("external_cmp refuses a document bridge even when the provider loads on first paint", () => {
  const fixture: string = path.join(
    HERE, "..", "scripts", "fixtures", "script-execution-gate", "external-cmp-document-listener-fail",
  );
  const run: GateRun = runGate(fixture);
  expect(run.exitCode, run.stderr).toBe(1);
  expect(run.report?.reason).toBe("SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge");
}, SLOW);

describe("consent-ad-signals", () => {
  test("fixtures reference no Google host", () => {
    for (const { fixture } of CASES) {
      const dir = path.join(FIXTURE_ROOT, fixture);
      for (const file of fixtureFiles(dir)) {
        const text = readFileSync(file, "utf8");
        expect(GOOGLE_HOST.test(text), `${path.relative(FIXTURE_ROOT, file)} references a Google host`).toBe(false);
      }
    }
  });

  for (const fixture of ["adsoff-pass", "accept-pass"]) {
    test(`${fixture}: accept must queue an update`, () => {
      const run: GateRun = runGate(fixture, (html: string): string => {
        const script: string = html.slice(html.indexOf("<script>"), html.indexOf("</script>") + "</script>".length);
        const page: string = html.replace(script, "").replace("</body>", script + "\n</body>");
        return fixture === "adsoff-pass"
          ? page.replace("gtag('consent', 'update', {", "gtag('consent', 'default', {")
          : page.replace("    apply(signals(OFFERED));", "    gtag('consent', 'default', signals(OFFERED)); load();");
      });
      expect(run.exitCode, run.stderr).toBe(1);
      expect(run.report?.verdict).toBe("fail");
      expect(run.report?.reason).toBe("SCRIPT_EXECUTION_CONSENT_CASE_FAIL: accept");
    }, SLOW);
  }

  // Criterion 1: the accept-pass banner wires reject through
  // closest('[data-consent-reject]'); the gate run must pass with no
  // "lacks data-consent-reject marker" advisory on stderr.
  test("accept-pass: no reject-marker advisory on stderr", () => {
    const run: GateRun = runGate("accept-pass");
    expect(run.exitCode, run.stderr).toBe(0);
    expect(run.report?.verdict).toBe("pass");
    expect(run.stderr).not.toContain("lacks data-consent-reject marker");
  }, SLOW);

  // Criterion 3: the installed ads-off banner carries no reject marker and
  // still passes, with the same silence on stderr.
  test("adsoff-pass: no reject-marker advisory on stderr", () => {
    const run: GateRun = runGate("adsoff-pass");
    expect(run.exitCode, run.stderr).toBe(0);
    expect(run.report?.verdict).toBe("pass");
    expect(run.stderr).not.toContain("lacks data-consent-reject marker");
  }, SLOW);

  // Saved-choice closure: a restored accept leaves the banner visible when
  // the page keeps prompting after a stored choice.
  test("accept-pass: saved accept keeps the banner visible", () => {
    const run: GateRun = runGate("accept-pass", (html: string): string =>
      html.replace(
        "    apply(stored.choice === 'accept' ? signals(OFFERED) : denied());\n    banner(false);",
        "    apply(stored.choice === 'accept' ? signals(OFFERED) : denied());\n    banner(true);",
      ),
    );
    expect(run.exitCode, run.stderr).toBe(1);
    expect(run.report?.verdict).toBe("fail");
    expect(run.report?.reason).toBe("SCRIPT_EXECUTION_CONSENT_CASE_FAIL: accept_saved");
  }, SLOW);

  for (const gateCase of CASES) {
    test(`${gateCase.fixture}: ${gateCase.verdict}`, () => {
      const run = runGate(gateCase.fixture);
      expect(run.exitCode, `${gateCase.fixture} exit\n${run.stderr}`).toBe(gateCase.exit);
      expect(run.report?.verdict, `${gateCase.fixture} report verdict`).toBe(gateCase.verdict);
      if (gateCase.token !== undefined) {
        expect(run.stderr, `${gateCase.fixture} names failing case`).toContain(gateCase.token);
      }
    }, SLOW);
  }
});
