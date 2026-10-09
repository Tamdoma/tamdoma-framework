import { expect, test } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// bun test also discovers *.spec.ts; the Playwright API cannot register under
// Bun, so the suite below is skipped there (same guard as emdash-kit).
const underBun = (globalThis as { Bun?: unknown }).Bun !== undefined;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../../../../..");
const MEASURE_SCRIPT = path.join(
  REPO_ROOT,
  ".claude/skills/test-verify/scripts/measure-text-contrast.ts",
);
const DIST_DECLARED = path.join(HERE, "dist-declared");
const DIST_DECOY = path.join(HERE, "dist");
const TOKENS_SEEDED = path.join(HERE, "src/seeded/tokens.yaml");
const REPORT_PATH = path.join(HERE, ".text-contrast-report.json");
const EXPECTED_ROUTES = ["/", "/404", "/about", "/form-error", "/surface", "/thank-you"];
// .build-origin.json carries astro's bare pathnames; the report normalizes them.
const EXPECTED_ORIGIN_ROUTES = ["", "404", "about", "form-error", "surface", "thank-you"];
// The only use of --color-text-inverse is the /surface/ caption; retargeting
// this seeded leaf is the fail-fix proof's fix.
const FIX_FROM = 'inverse: "#020617"';
const FIX_TO = 'inverse: "#FFFFFF"';

interface Finding {
  route: string;
  viewport: number;
  scheme: string;
  selector: string;
  ratio?: number;
  threshold?: number;
  state: "fail" | "unresolved";
  reason?: string;
  excerpt: string;
  producer: string;
}

interface ContrastReport {
  gate: string;
  verdict: "pass" | "fail";
  dist_root: string;
  report: { routes: string[]; viewports: number[]; schemes: string[]; measured_elements: number };
  findings: Finding[];
  coverage_basis: { scope: string; surface: string; renditions: string[] };
}

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

function run(cmd: string, args: string[]): RunResult {
  const res = spawnSync(cmd, args, { cwd: HERE, encoding: "utf8" });
  return { code: res.status ?? 1, stdout: res.stdout ?? "", stderr: res.stderr ?? "" };
}

function measure(distRoot: string): RunResult {
  return run("bun", [
    MEASURE_SCRIPT,
    HERE,
    "--dist-root",
    distRoot,
    "--composition-maps-path",
    path.join(HERE, "composition-maps"),
  ]);
}

function readReport(): ContrastReport {
  return JSON.parse(readFileSync(REPORT_PATH, "utf8")) as ContrastReport;
}

if (!underBun) {
  test.describe.configure({ timeout: 600_000 });

  test.describe("declared-surfaces e2e", () => {
    // biome-ignore lint/correctness/noEmptyPattern: hook testInfo is the second parameter; no fixtures needed.
    test.beforeAll(async ({}, testInfo) => {
      testInfo.setTimeout(600_000);
      if (!existsSync(path.join(HERE, "node_modules"))) {
        const install = run("bun", ["install"]);
        expect(install.code, install.stdout + install.stderr).toBe(0);
      }
      const seed = run("bun", [path.join(HERE, "seed.ts")]);
      expect(seed.code, seed.stdout + seed.stderr).toBe(0);
      const build = run("bunx", ["astro", "build"]);
      expect(build.code, build.stdout + build.stderr).toBe(0);
      // Planted decoy: a verifier ignoring --dist-root for project/dist lands
      // here; it has files but no .build-origin.json.
      mkdirSync(DIST_DECOY, { recursive: true });
      writeFileSync(
        path.join(DIST_DECOY, "index.html"),
        "<!doctype html><html><body>decoy</body></html>\n",
      );
    });

    test("seed wrote provenance for every seeded file", () => {
      const provenance = JSON.parse(readFileSync(path.join(HERE, "provenance.json"), "utf8")) as {
        files: Record<string, { recording: string; output_path: string; sha256: string }>;
      };
      expect(Object.keys(provenance.files).sort()).toEqual([
        "composition-maps/custom/home.json",
        "src/seeded/component-library.html",
        "src/seeded/component-map.json",
        "src/seeded/design-system.md",
        "src/seeded/tokens.yaml",
      ]);
      for (const entry of Object.values(provenance.files)) {
        expect(entry.sha256).toMatch(/^[0-9a-f]{64}$/);
      }
    });

    test("build emitted origin record, dist tree, and surface css", () => {
      const origin = JSON.parse(
        readFileSync(path.join(DIST_DECLARED, ".build-origin.json"), "utf8"),
      ) as { build_id?: string; routes?: string[] };
      const published = JSON.parse(
        readFileSync(path.join(HERE, ".build-published.json"), "utf8"),
      ) as { build_id?: string };
      expect(origin.build_id).toBe(published.build_id);
      expect([...(origin.routes ?? [])].sort()).toEqual(EXPECTED_ORIGIN_ROUTES);

      const surfacesCss = readFileSync(path.join(HERE, "src/styles/surfaces.css"), "utf8");
      for (const name of ["canvas", "paper", "ink", "hero"]) {
        expect(surfacesCss).toContain(".bg-surface-" + name);
      }

      const indexHtml = readFileSync(path.join(DIST_DECLARED, "index.html"), "utf8");
      // Three-state contract on the custom page: declared names emit a
      // bg-surface class; the component-owned stats band keeps its inline
      // gradient and carries no added background class.
      expect(indexHtml).toContain("bg-surface-paper");
      expect(indexHtml).toContain("bg-surface-hero");
      const statsTag = /<section[^>]*data-section="stats"[^>]*>/.exec(indexHtml);
      expect(statsTag?.[0]).toContain("linear-gradient");
      expect(statsTag?.[0]).not.toContain("bg-surface");
    });

    test("decoy dist-root fails with named errors, real root accepted", () => {
      const missingFlag = run("bun", [MEASURE_SCRIPT, HERE]);
      expect(missingFlag.code).toBe(1);
      expect(missingFlag.stderr).toContain("DIST_ROOT_MISSING");

      const decoy = measure(DIST_DECOY);
      expect(decoy.code).toBe(1);
      expect(decoy.stderr).toContain("DIST_ROOT_FOREIGN_BUILD");

      const absent = measure(path.join(HERE, "dist-absent"));
      expect(absent.code).toBe(1);
      expect(absent.stderr).toContain("DIST_ROOT_NOT_FOUND");
    });

    test("measurement: fail names template route+producer, unresolved on gradient, coverage census", () => {
      const first = measure(DIST_DECLARED);
      expect(first.code, first.stdout + first.stderr).toBe(1);
      const report = readReport();

      expect(report.verdict).toBe("fail");
      expect([...report.report.routes].sort()).toEqual(EXPECTED_ROUTES);
      expect(report.report.viewports).toEqual([360, 1440]);
      expect(report.report.schemes).toEqual(["light"]);
      expect(report.report.measured_elements).toBeGreaterThan(0);
      expect(report.coverage_basis.scope).toBe("census");
      expect(report.coverage_basis.renditions).toEqual([
        "light scheme at 360px viewport",
        "light scheme at 1440px viewport",
      ]);

      const fails = report.findings.filter((finding) => finding.state === "fail");
      expect(fails.length).toBeGreaterThan(0);
      for (const finding of fails) {
        expect(finding.route).toBe("/surface");
        expect(finding.producer).toBe("dev-build-astro");
        expect(finding.selector).toContain(".surface-caption");
        expect(finding.ratio).toBeLessThan(finding.threshold ?? 0);
      }

      const unresolved = report.findings.filter((finding) => finding.state === "unresolved");
      const statsUnresolved = unresolved.filter(
        (finding) => finding.route === "/" && finding.producer === "comp-section-stats",
      );
      expect(statsUnresolved.length).toBeGreaterThan(0);
      for (const finding of statsUnresolved) {
        expect(finding.reason ?? "").toMatch(/image or gradient/);
      }
      // Both viewports measured the failing and unresolved elements.
      expect(new Set(fails.map((finding) => finding.viewport))).toEqual(new Set([360, 1440]));
      expect(new Set(statsUnresolved.map((finding) => finding.viewport))).toEqual(
        new Set([360, 1440]),
      );
    });

    test("fix seeded token, rebuild, zero fail findings", () => {
      const tokens = readFileSync(TOKENS_SEEDED, "utf8");
      expect(tokens).toContain(FIX_FROM);
      writeFileSync(TOKENS_SEEDED, tokens.replace(FIX_FROM, FIX_TO));

      const build = run("bunx", ["astro", "build"]);
      expect(build.code, build.stdout + build.stderr).toBe(0);

      const second = measure(DIST_DECLARED);
      expect(second.code, second.stdout + second.stderr).toBe(0);
      const report = readReport();
      expect(report.verdict).toBe("pass");
      expect(report.findings.every((finding) => finding.state !== "fail")).toBe(true);
      // The gradient stats band still reports unresolved, not pass/fail.
      expect(
        report.findings.some(
          (finding) => finding.state === "unresolved" && finding.route === "/",
        ),
      ).toBe(true);
    });
  });
}
