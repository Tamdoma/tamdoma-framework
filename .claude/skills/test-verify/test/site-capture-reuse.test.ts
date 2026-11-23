// review-capture-by-unit: carry-by-render-key at the captureFinishedSite
// boundary and through the real capture CLI. Synthetic temp dists carry
// .build-origin.json; the project carries .build-published.json. The prior
// product state lives in sibling run directories beside the run's review
// dir: <run>/capture/capture-manifest.json plus <run>/site-review.json —
// the layout gate runs produce beside gateRunDir.
//
// The stub capture is byte-deterministic, which the judging-inputs case
// needs: a checklist/design-input change with byte-identical captures must
// still mint a new capture_id, or the stale clean review binds again.

import { describe, expect, test } from "bun:test";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { captureFinishedSite } from "../../_shared/libraries/finished-site-review/site-capture";
import { managedChromiumPath } from "../../_shared/libraries/page-measure.mjs";

const REPO = resolve(import.meta.dir, "../../../..");

const ROUTES = ["/", "/about", "/services/a", "/404.html"];

interface Site {
  dist: string;
  project: string;
  siteDir: string;
  outDir: string;
  dependsOn: string[];
  checklist: string;
  buildId: string;
  buildN: number;
}

interface ManifestRouteEntry {
  url_path: string;
  selection: string[];
  render_key: string;
  captures: { png: string; measured_json: string; png_sha256: string; width: number; tiles: { png: string; png_sha256: string; scroll_y: number }[] }[];
  reused?: boolean;
  prior_review?: { route: string; result: string; judgments: string[] };
  prior_findings?: { route: string; judgment: string; producer: string }[];
}

interface Manifest {
  _schema_version: string;
  capture_id?: string;
  build_id: string;
  routes: ManifestRouteEntry[];
}

// A populated dist + project pair. Routes are static files (every route is
// looked at), so the whole manifest is selected each run.
const makeSite = (root: string): Site => {
  const design = join(root, "design");
  mkdirSync(join(root, "dist", "services", "a"), { recursive: true });
  mkdirSync(join(root, "project"), { recursive: true });
  mkdirSync(design, { recursive: true });
  const dist = join(root, "dist");
  writeFileSync(join(dist, "index.html"), "<html><body>home</body></html>\n");
  writeFileSync(join(dist, "about.html"), "<html><body>about</body></html>\n");
  writeFileSync(join(dist, "services", "a", "index.html"), "<html><body>svc</body></html>\n");
  writeFileSync(join(dist, "404.html"), "<html><body>404</body></html>\n");
  writeFileSync(join(dist, "site.css"), "body { margin: 0; }\n");
  writeFileSync(join(design, "system.md"), "design v1\n");
  writeFileSync(join(design, "checklist.md"), "review rules v1\n");
  const site: Site = {
    dist,
    project: join(root, "project"),
    siteDir: join(root, "run-1"),
    outDir: join(root, "run-1", "capture"),
    dependsOn: [join(design, "system.md"), join(design, "checklist.md")],
    checklist: join(design, "checklist.md"),
    buildId: "",
    buildN: 0,
  };
  rebuild(site);
  return site;
};

// A rebuild with no content change: .build-origin.json and
// .build-published.json advance together, dist bytes stay put.
const rebuild = (site: Site): void => {
  site.buildN += 1;
  site.buildId = `build-${site.buildN}`;
  writeFileSync(
    join(site.dist, ".build-origin.json"),
    JSON.stringify({ build_id: site.buildId, built_at: `2026-01-01T00:${String(site.buildN).padStart(2, "0")}:00Z`, routes: ROUTES }),
  );
  writeFileSync(join(site.project, ".build-published.json"), JSON.stringify({ build_id: site.buildId }));
};

const capture = (
  site: Site,
  outDir?: string,
  light?: (urlPath: string) => import("../../_shared/libraries/finished-site-review/site-capture").LightMeasurement,
): Promise<Manifest> =>
  captureFinishedSite({
    distRoot: site.dist,
    projectPath: site.project,
    outDir: outDir ?? site.outDir,
    browser: null,
    dependsOn: site.dependsOn,
    ...(light === undefined ? {} : { light }),
  }) as Promise<Manifest>;

// The reviewing model's artifact: site-review.json beside the run's capture
// dir, bound by capture_id. Routes default to every manifest route passed;
// opts.dir overrides the run dir (default run-1) so later runs can be bound.
const writeReview = (
  site: Site,
  manifest: Manifest,
  opts: {
    captureId?: string;
    dir?: string;
    routes?: { route: string; result: string; judgments: string[] }[];
    findings?: { route: string; judgment: string; producer: string }[];
  } = {},
): void => {
  const dir = opts.dir ?? site.siteDir;
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "site-review.json"),
    JSON.stringify({
      schema_version: "1.0.0",
      capture_id: opts.captureId ?? manifest.capture_id,
      dist_tree_hash: "0".repeat(64),
      build_record_hash: "0".repeat(64),
      routes:
        opts.routes ??
        manifest.routes.map((route) => ({
          route: route.url_path,
          result: "pass",
          judgments: ["colors"],
        })),
      findings: opts.findings ?? [],
      unproven: ["form coverage is not exhaustive"],
      result: "pass",
    }),
  );
};

const routeEntry = (manifest: Manifest, urlPath: string): ManifestRouteEntry => {
  const entry = manifest.routes.find((route) => route.url_path === urlPath);
  expect(entry, `manifest missing route ${urlPath}`).toBeTruthy();
  return entry as ManifestRouteEntry;
};

const withSite = (fn: (site: Site) => Promise<void>): (() => Promise<void>) => {
  return async () => {
    const root = mkdtempSync(join(tmpdir(), "capture-carry-"));
    try {
      await fn(makeSite(root));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };
};

describe("carry by render key at the captureFinishedSite boundary", () => {
  test(
    "unchanged rebuild carries every route with prior_review and prior findings",
    withSite(async (site) => {
      const first = await capture(site);
      expect(first._schema_version).toBe("1.1.0");
      expect(first.capture_id).toMatch(/^[0-9a-f]{64}$/);
      for (const route of first.routes) {
        expect(route.reused).toBe(false);
        expect(route.prior_review).toBeUndefined();
        expect(route.render_key).toMatch(/^[0-9a-f]{64}$/);
        expect(route.selection.length).toBeGreaterThan(0);
      }

      writeReview(site, first, {
        findings: [{ route: "/about", judgment: "colors", producer: "dev-assemble-batch" }],
      });
      rebuild(site);
      const second = await capture(site, join(site.siteDir, "..", "run-2", "capture"));
      expect(second.capture_id).toMatch(/^[0-9a-f]{64}$/);
      for (const route of second.routes) {
        expect(route.reused).toBe(true);
        expect(route.prior_review).toEqual({
          route: route.url_path,
          result: "pass",
          judgments: ["colors"],
        });
        expect(route.captures.map((c) => c.png)).toEqual(routeEntry(first, route.url_path).captures.map((c) => c.png));
      }
      // The finding travels with its carried route.
      expect(routeEntry(second, "/about").prior_findings).toEqual([
        { route: "/about", judgment: "colors", producer: "dev-assemble-batch" },
      ]);
      expect(routeEntry(second, "/").prior_findings ?? []).toEqual([]);
    }),
  );

  test(
    "a measured-evidence change on one looked-at page re-captures only that page",
    withSite(async (site) => {
      const first = await capture(site);
      writeReview(site, first);
      // The stub never measures HTML, so the change a rebuilt page would
      // make is injected through the light seam: /about's
      // structure_signature (a REVIEW_EVIDENCE_FIELDS member) gains a
      // section, siblings' measurements are unchanged.
      const changed = (urlPath: string) =>
        urlPath === "/about"
          ? {
              structure_signature: {
                section_order: ["extra"],
                sections: [{ section: "extra", layout_shape: "block" }],
              },
              overflow_x_px: 0,
              first_screen: { status: "stub", scroll_y: 0, vw: 360, vh: 800, actions: [] },
            }
          : {
              structure_signature: { section_order: [], sections: [] },
              overflow_x_px: 0,
              first_screen: { status: "stub", scroll_y: 0, vw: 360, vh: 800, actions: [] },
            };
      rebuild(site);
      const manifest = await capture(site, join(site.siteDir, "..", "run-2", "capture"), changed);
      const about = routeEntry(manifest, "/about");
      expect(about.reused).toBe(false);
      expect(about.render_key).not.toBe(routeEntry(first, "/about").render_key);
      expect(about.prior_review).toBeUndefined();
      // /404.html and /services/a were not edited: they carry.
      for (const urlPath of ["/", "/services/a", "/404.html"]) {
        expect(routeEntry(manifest, urlPath).reused).toBe(true);
      }
    }),
  );

  test(
    "a data-state-only signature change on one looked-at page re-captures only that page (thin-state-in-capture criterion 3)",
    withSite(async (site) => {
      const base = {
        structure_signature: {
          section_order: ["services"],
          sections: [{ section: "services", layout_shape: "block" }],
        },
        overflow_x_px: 0,
        first_screen: { status: "stub", scroll_y: 0, vw: 360, vh: 800, actions: [] },
      };
      const light = (state?: string) => (urlPath: string) =>
        urlPath === "/about" && state !== undefined
          ? {
              structure_signature: {
                section_order: ["services"],
                sections: [{ section: "services", layout_shape: "block", state }],
              },
              overflow_x_px: 0,
              first_screen: { status: "stub", scroll_y: 0, vw: 360, vh: 800, actions: [] },
            }
          : base;
      const first = await capture(site, undefined, light());
      writeReview(site, first);
      rebuild(site);
      // /about's services section flipped from no declared state to
      // "single": same section set, only the state value changed.
      const manifest = await capture(site, join(site.siteDir, "..", "run-2", "capture"), light("single"));
      const about = routeEntry(manifest, "/about");
      expect(about.reused).toBe(false);
      expect(about.render_key).not.toBe(routeEntry(first, "/about").render_key);
      expect(about.prior_review).toBeUndefined();
      for (const urlPath of ["/", "/services/a", "/404.html"]) {
        expect(routeEntry(manifest, urlPath).reused).toBe(true);
      }
    }),
  );

  test(
    "a shared dist asset change carries every looked-at page whose render is unchanged",
    withSite(async (site) => {
      writeReview(site, await capture(site));
      writeFileSync(join(site.dist, "site.css"), "body { margin: 0; } a { color: red; }\n");
      rebuild(site);
      const manifest = await capture(site, join(site.siteDir, "..", "run-2", "capture"));
      // Under the stub, bytes and JSON are unchanged, so every route's
      // render key is unchanged and everything carries — the leaf's stated
      // fix for the shared-CSS-everything-reruns bug.
      for (const route of manifest.routes) {
        expect(route.reused, `${route.url_path} did not carry`).toBe(true);
      }
    }),
  );

  test(
    "a route is not carried when the prior review lacks it, the prior manifest lacks it, or lacks a render key",
    withSite(async (site) => {
      const manifest = await capture(site);
      writeReview(site, manifest);

      // Prior manifest keeps /about's render key but the bound review has
      // no routes[] entry for it: carry needs both (plan N10).
      writeReview(site, manifest, {
        routes: manifest.routes
          .filter((route) => route.url_path !== "/about")
          .map((route) => ({ route: route.url_path, result: "pass", judgments: ["colors"] })),
      });
      rebuild(site);
      let next = await capture(site, join(site.siteDir, "..", "run-2", "capture"));
      expect(routeEntry(next, "/about").reused).toBe(false);
      expect(routeEntry(next, "/").reused).toBe(true);

      // Prior manifest without /about's route entry: no prior key, no carry.
      const priorManifestPath = join(site.outDir, "capture-manifest.json");
      const prior = JSON.parse(readFileSync(priorManifestPath, "utf8")) as Manifest;
      prior.routes = prior.routes.filter((route) => route.url_path !== "/about");
      writeFileSync(priorManifestPath, JSON.stringify(prior));
      // The review keeps /about's entry: only the manifest entry is gone.
      writeReview(site, prior, {
        routes: manifest.routes.map((route) => ({
          route: route.url_path,
          result: "pass",
          judgments: ["colors"],
        })),
      });
      rebuild(site);
      next = await capture(site, join(site.siteDir, "..", "run-3", "capture"));
      expect(routeEntry(next, "/about").reused).toBe(false);
      expect(routeEntry(next, "/").reused).toBe(true);

      // A 1.0.0-shape prior manifest (no render_key) carries nothing even
      // with a bound review: the run-3 manifest mutated in place, its
      // review written to run-3 so the pair binds.
      const run3 = join(site.siteDir, "..", "run-3");
      const prior2 = JSON.parse(readFileSync(join(run3, "capture", "capture-manifest.json"), "utf8")) as Manifest;
      delete (prior2 as any)._schema_version;
      for (const route of prior2.routes) delete (route as any).render_key;
      writeFileSync(join(run3, "capture", "capture-manifest.json"), JSON.stringify(prior2));
      writeReview(site, prior2, { dir: run3 });
      rebuild(site);
      next = await capture(site, join(site.siteDir, "..", "run-4", "capture"));
      for (const route of next.routes) {
        expect(route.reused, `${route.url_path} carried a 1.0.0 prior`).toBe(false);
      }
    }),
  );

  test(
    "a dependsOn change with byte-identical captures mints a new capture_id and no earlier review binds",
    withSite(async (site) => {
      const first = await capture(site);
      writeReview(site, first);

      // Same build, same bytes, changed design input: only the judging hash moves.
      writeFileSync(site.checklist, "review rules v2\n");
      const second = await capture(site, join(site.siteDir, "..", "run-2", "capture"));
      for (const route of second.routes) {
        expect(route.reused).toBe(false);
      }
      expect(second.build_id).toBe(first.build_id);
      expect(second.capture_id).not.toBe(first.capture_id);
    }),
  );
});

// ---------------------------------------------------------------------------
// Judging-input coverage end-to-end: the capture CLI plus every input file is
// mirrored into a tmp repo-relative tree, so editing a mirrored checker file,
// the mirrored MIME map or the mirrored checklist re-runs every route against
// the real script.
// ---------------------------------------------------------------------------

const MIRROR_FILES = [
  ".claude/skills/test-verify/scripts/run-site-capture.ts",
  ".claude/skills/test-verify/subroutines/verify/finished-site-review.md",
  ".claude/skills/_shared/libraries/finished-site-review/site-capture.ts",
  ".claude/skills/_shared/libraries/route-verdicts/index.cjs",
  ".claude/skills/_shared/libraries/atomic-write/index.ts",
  ".claude/skills/_shared/libraries/page-measure.mjs",
  ".claude/skills/_shared/libraries/static-http.mjs",
  ".claude/skills/_shared/libraries/browser-owner/index.mjs",
  ".claude/skills/_shared/libraries/browser-owner/reaper.mjs",
  ".claude/skills/_shared/libraries/repo-paths/index.ts",
  ".claude/skills/_shared/libraries/page-map/index.ts",
  ".claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js",
  ".claude/skills/dev-build-astro/scripts/lib/walk-files.js",
  "integrations/lens/mockup-types.ts",
];

const MIRROR_CLI = ".claude/skills/test-verify/scripts/run-site-capture.ts";

test(
  "a changed browser at the same override path recaptures reviewed routes",
  withSite(async (site) => {
    const chromium: string | null = managedChromiumPath();
    if (chromium === null) throw new Error("Install the Playwright-managed Chromium for the capture test");
    writeFileSync(join(site.dist, ".build-origin.json"), JSON.stringify({ build_id: site.buildId, routes: ["/"] }));
    const handoff: string = join(site.project, "handoff.json");
    writeFileSync(handoff, JSON.stringify({ inputs: { dist_root: site.dist, project_path: site.project } }));
    const override: string = join(site.project, "chrome");
    const run = (userAgent: string, outDir: string): Manifest => {
      writeFileSync(override, `#!/bin/sh\nexec "$CAPTURE_TEST_CHROMIUM" --user-agent=${userAgent} "$@"\n`, { mode: 0o700 });
      const result = spawnSync("bun", [join(REPO, MIRROR_CLI), "--handoff", handoff, "--out", outDir], {
        encoding: "utf8",
        env: { ...process.env, CAPTURE_TEST_CHROMIUM: chromium, CDP_BROWSER_BINARY: override, SITE_REVIEW_CAPTURE_STUB: "0" },
      });
      expect(result.status, result.stderr).toBe(0);
      return JSON.parse(readFileSync(join(outDir, "capture-manifest.json"), "utf8")) as Manifest;
    };

    const first: Manifest = run("capture-test-first", join(site.siteDir, "capture"));
    writeReview(site, first);
    expect(routeEntry(run("capture-test-first", join(site.siteDir, "..", "run-2", "capture")), "/").reused).toBe(true);

    const changed: Manifest = run("capture-test-second", join(site.siteDir, "..", "run-3", "capture"));
    expect(routeEntry(changed, "/").reused).toBe(false);
    expect(changed.capture_id).not.toBe(first.capture_id);
  }),
  180_000,
);

const runMirrorCli = (
  mirror: string,
  handoff: string,
  outDir: string,
): { status: number | null; stdout: string; stderr: string } =>
  spawnSync("bun", [join(mirror, MIRROR_CLI), "--handoff", handoff, "--out", outDir], {
    encoding: "utf8",
    env: { ...process.env, SITE_REVIEW_CAPTURE_STUB: "1" },
  });

const freshCarried = (stdout: string): { fresh: number; carried: number } => {
  const match = /fresh=(\d+) carried=(\d+)/.exec(stdout);
  expect(match, `no fresh/carried counts in ${stdout}`).toBeTruthy();
  return { fresh: Number(match![1]), carried: Number(match![2]) };
};

describe("carry through the mirrored capture CLI", () => {
  test("a checker-code, MIME-map, checklist or design-input change re-runs every route", async () => {
    const root = mkdtempSync(join(tmpdir(), "capture-carry-mirror-"));
    try {
      const mirror = join(root, "mirror");
      for (const rel of MIRROR_FILES) {
        const target = join(mirror, rel);
        mkdirSync(dirname(target), { recursive: true });
        cpSync(join(REPO, rel), target);
      }
      // atomic-write imports ajv/js-yaml; resolve them through the repo's
      // node_modules so the mirror needs no install.
      symlinkSync(join(REPO, "node_modules"), join(mirror, "node_modules"), "dir");

      const site = makeSite(root);
      // The handoff names a design input the CLI hashes into every key.
      const libraryDir = join(root, "component-library");
      mkdirSync(libraryDir, { recursive: true });
      writeFileSync(join(libraryDir, "map.json"), '{"components":1}\n');
      const handoff = join(root, "handoff.json");
      writeFileSync(
        handoff,
        JSON.stringify({
          inputs: {
            dist_root: site.dist,
            project_path: site.project,
            component_library_path: libraryDir,
          },
          outputs: {},
        }),
      );

      const writeMirroredReview = (runDir: string): void => {
        const manifest = JSON.parse(
          readFileSync(join(runDir, "capture", "capture-manifest.json"), "utf8"),
        ) as Manifest;
        mkdirSync(runDir, { recursive: true });
        writeFileSync(join(runDir, "site-review.json"), JSON.stringify({
          schema_version: "1.0.0",
          capture_id: manifest.capture_id,
          routes: manifest.routes.map((route) => ({ route: route.url_path, result: "pass", judgments: ["colors"] })),
          findings: [],
          unproven: ["x"],
          result: "pass",
        }));
      };

      const cold = runMirrorCli(mirror, handoff, site.outDir);
      expect(cold.status, cold.stderr).toBe(0);
      expect(freshCarried(cold.stdout)).toEqual({ fresh: 4, carried: 0 });
      writeMirroredReview(site.siteDir);

      // A second capture of unchanged inputs carries every route; the stdout
      // counts come from the manifest.
      rebuild(site);
      const run2Dir = join(site.siteDir, "..", "run-2");
      const warm = runMirrorCli(mirror, handoff, join(run2Dir, "capture"));
      expect(warm.status, warm.stderr).toBe(0);
      expect(freshCarried(warm.stdout)).toEqual({ fresh: 0, carried: 4 });

      // Each edit must be the reason for its recapture: refresh the clean
      // review after every rerun so a stale review cannot stand in for hash
      // invalidation.
      let runN = 3;
      const rerunsEverything = (label: string, edit: () => void): void => {
        edit();
        const runDir = join(site.siteDir, "..", `run-${runN++}`);
        const run = runMirrorCli(mirror, handoff, join(runDir, "capture"));
        expect(run.status, `${label}: ${run.stderr}`).toBe(0);
        expect(freshCarried(run.stdout), label).toEqual({ fresh: 4, carried: 0 });
        writeMirroredReview(runDir);
      };

      rerunsEverything("checker code", () =>
        writeFileSync(
          join(mirror, ".claude/skills/_shared/libraries/finished-site-review/site-capture.ts"),
          readFileSync(join(REPO, ".claude/skills/_shared/libraries/finished-site-review/site-capture.ts"), "utf8") + "\n// mirror touch\n",
        ));
      rerunsEverything("capture CLI code", () =>
        writeFileSync(
          join(mirror, MIRROR_CLI),
          readFileSync(join(REPO, MIRROR_CLI), "utf8") + "\n// mirror touch\n",
        ));
      rerunsEverything("mockup-types MIME map", () =>
        writeFileSync(
          join(mirror, "integrations/lens/mockup-types.ts"),
          readFileSync(join(REPO, "integrations/lens/mockup-types.ts"), "utf8") + "\n// mirror touch\n",
        ));
      rerunsEverything("review checklist", () =>
        writeFileSync(
          join(mirror, ".claude/skills/test-verify/subroutines/verify/finished-site-review.md"),
          readFileSync(join(REPO, ".claude/skills/test-verify/subroutines/verify/finished-site-review.md"), "utf8") + "\nmirror touch\n",
        ));
      rerunsEverything("design input", () =>
        writeFileSync(join(libraryDir, "map.json"), '{"components":2}\n'));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("judging inputs and settings wiring", () => {
  test("the render key covers capture code, browser owner, MIME map and launched browser", () => {
    const lib = readFileSync(
      join(REPO, ".claude/skills/_shared/libraries/finished-site-review/site-capture.ts"),
      "utf8",
    );
    // Scope assertions to the capture-code list literal so a bare import
    // cannot satisfy the check.
    const captureCode = /captureDependsOn:\s*(?:readonly\s+)?\[([\s\S]*?)\]|CAPTURE_DEPENDS_ON\s*=\s*\[([\s\S]*?)\]/.exec(lib);
    expect(captureCode, "site-capture has no capture-code list").toBeTruthy();
    const listText = captureCode![1] ?? captureCode![2];
    for (const member of [
      "page-measure.mjs",
      "static-http.mjs",
      "browser-owner/index.mjs",
      "reaper.mjs",
      "mockup-types.ts",
    ]) {
      expect(listText, `capture-code list missing ${member}`).toContain(member);
    }
    expect(lib).toContain("REVIEW_EVIDENCE_FIELDS");
    expect(lib).toContain("SITE_REVIEW_ANIM_HOLD_MS");
    expect(lib).not.toContain("openRouteVerdicts");

    const cli = readFileSync(join(REPO, ".claude/skills/test-verify/scripts/run-site-capture.ts"), "utf8");
    const designInputs = /designInputs[^=]*=\s*\[([\s\S]*?)\]/.exec(cli);
    expect(designInputs, "run-site-capture builds no design-input list").toBeTruthy();
    for (const key of [
      "component_library_path",
      "page_mockups_path",
      "composition_maps_path",
      "design_system_path",
      "writer_content_path",
    ]) {
      expect(designInputs![1], `design inputs missing ${key}`).toContain(key);
    }
    expect(cli).toContain("finished-site-review.md");
    expect(cli).toMatch(/dependsOn:\s*designInputs/);
    expect(cli).toContain("compositionMapsPath");
    // .page-map.json resolves at projectPath inside captureFinishedSite; the
    // CLI passes no separate path for it.
    expect(cli).not.toContain("pageMapPath");
  });
});
