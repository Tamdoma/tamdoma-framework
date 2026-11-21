// capture-review-reuse (#793): route-pass reuse at the captureFinishedSite
// boundary and through the real capture CLI. Synthetic temp dists carry
// .build-origin.json and the project carries .build-published.json, so the
// route-verdicts store lands under <project>/node_modules/.cache. The prior
// review lives at dirname(captureDir)/site-review.json — the same layout the
// finished-site-review subroutine writes (<log_dir>/site-review/).
//
// The stub capture is byte-deterministic, which is what criterion 5 needs: a
// checklist/design-input change with byte-identical captures must still mint
// a new capture_id, or the stale clean review binds again (C2).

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
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { captureFinishedSite } from "../../_shared/libraries/finished-site-review/site-capture";
import { managedChromiumPath } from "../../_shared/libraries/page-measure.mjs";

const REPO = resolve(import.meta.dir, "../../../..");
const require = createRequire(import.meta.url);
const { storePath } = require("../../_shared/libraries/route-verdicts/index.cjs") as {
  storePath: (projectPath: string, checker: string) => string;
};

const ROUTES = ["/", "/about", "/services/a", "/404.html"];
const ROUTE_RELS = {
  "/": "index.html",
  "/about": "about.html",
  "/services/a": "services/a/index.html",
  "/404.html": "404.html",
} as const;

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
  captures: { png: string; measured_json: string; png_sha256: string; width: number }[];
  reused?: boolean;
  prior_review?: { route: string; result: string; judgments: string[] };
}

interface Manifest {
  capture_id?: string;
  build_id: string;
  routes: ManifestRouteEntry[];
}

// A populated dist + project pair.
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
    siteDir: join(root, "site-review"),
    outDir: join(root, "site-review", "capture"),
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

const capture = (site: Site): Promise<Manifest> =>
  captureFinishedSite({
    distRoot: site.dist,
    projectPath: site.project,
    outDir: site.outDir,
    browser: null,
    dependsOn: site.dependsOn,
  }) as Promise<Manifest>;

// The reviewing model's artifact: site-review.json beside the capture dir.
// Defaults bind to the manifest's own capture_id with every route clean.
const writeReview = (
  site: Site,
  manifest: Manifest,
  opts: {
    captureId?: string;
    routes?: { route: string; result: string; judgments: string[] }[];
    findings?: { route: string; judgment: string; producer: string }[];
  } = {},
): void => {
  mkdirSync(site.siteDir, { recursive: true });
  writeFileSync(
    join(site.siteDir, "site-review.json"),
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

const storedIds = (site: Site, rel: string): string[] => {
  const store = JSON.parse(readFileSync(storePath(site.project, "site-capture"), "utf8")) as {
    routes: Record<string, { data: { capture_ids: string[] } }>;
  };
  return store.routes[rel].data.capture_ids;
};

const routeEntry = (manifest: Manifest, urlPath: string): ManifestRouteEntry => {
  const entry = manifest.routes.find((route) => route.url_path === urlPath);
  expect(entry, `manifest missing route ${urlPath}`).toBeTruthy();
  return entry as ManifestRouteEntry;
};

const withSite = (fn: (site: Site) => Promise<void>): (() => Promise<void>) => {
  return async () => {
    const root = mkdtempSync(join(tmpdir(), "capture-reuse-"));
    try {
      await fn(makeSite(root));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };
};

describe("capture reuse at the captureFinishedSite boundary", () => {
  test(
    "unchanged rebuild carries every route with prior_review, and the carried entry keeps both capture ids (criteria 1, 6)",
    withSite(async (site) => {
      const first = await capture(site);
      expect(first.capture_id).toMatch(/^[0-9a-f]{64}$/);
      for (const route of first.routes) {
        expect(route.reused).toBe(false);
        expect(route.prior_review).toBeUndefined();
      }

      writeReview(site, first);
      rebuild(site);
      const second = await capture(site);
      expect(second.capture_id).toMatch(/^[0-9a-f]{64}$/);
      expect(second.capture_id).not.toBe(first.capture_id);
      for (const route of second.routes) {
        expect(route.reused).toBe(true);
        expect(route.prior_review).toEqual({
          route: route.url_path,
          result: "pass",
          judgments: ["colors"],
        });
        expect(route.captures).toEqual(routeEntry(first, route.url_path).captures);
      }

      // The carried entry keeps the reviewed id plus the new run's id, so a
      // reviewer that dies before writing site-review.json loses no reuse.
      for (const rel of Object.values(ROUTE_RELS)) {
        expect(storedIds(site, rel).sort()).toEqual(
          [first.capture_id as string, second.capture_id as string].sort(),
        );
      }

      // Rebuild again and write no new review: the earlier clean review still
      // binds because run 2's capture_id stayed in the store.
      rebuild(site);
      const third = await capture(site);
      for (const route of third.routes) {
        expect(route.reused).toBe(true);
        expect(route.prior_review?.route).toBe(route.url_path);
      }
    }),
  );

  test(
    "an HTML-only change re-captures only that page (criterion 2)",
    withSite(async (site) => {
      writeReview(site, await capture(site));
      writeFileSync(join(site.dist, "about.html"), "<html><body>about edited</body></html>\n");
      rebuild(site);
      const manifest = await capture(site);
      expect(routeEntry(manifest, "/about").reused).toBe(false);
      for (const urlPath of ["/", "/services/a", "/404.html"]) {
        expect(routeEntry(manifest, urlPath).reused).toBe(true);
      }
    }),
  );

  test(
    "a non-HTML dist change re-captures every route (criterion 3, shared-output clause)",
    withSite(async (site) => {
      writeReview(site, await capture(site));
      writeFileSync(join(site.dist, "site.css"), "body { margin: 0; } a { color: red; }\n");
      rebuild(site);
      const manifest = await capture(site);
      for (const route of manifest.routes) {
        expect(route.reused).toBe(false);
      }
    }),
  );

  test(
    "a route is not reused when its review failed it, found it, lacks it, or its stored bytes moved (criterion 4)",
    withSite(async (site) => {
      let manifest = await capture(site);

      // fail verdict on one route; siblings stay carried.
      writeReview(site, manifest, {
        routes: manifest.routes.map((route) => ({
          route: route.url_path,
          result: route.url_path === "/about" ? "fail" : "pass",
          judgments: ["colors"],
        })),
      });
      rebuild(site);
      manifest = await capture(site);
      expect(routeEntry(manifest, "/about").reused).toBe(false);
      expect(routeEntry(manifest, "/").reused).toBe(true);

      // A finding on the route (operator findings included) refuses reuse.
      writeReview(site, manifest, {
        findings: [{ route: "/about", judgment: "status-page", producer: "operator" }],
      });
      rebuild(site);
      manifest = await capture(site);
      expect(routeEntry(manifest, "/about").reused).toBe(false);
      expect(routeEntry(manifest, "/").reused).toBe(true);

      // The review lacks the route entirely.
      writeReview(site, manifest, {
        routes: manifest.routes
          .filter((route) => route.url_path !== "/about")
          .map((route) => ({ route: route.url_path, result: "pass", judgments: ["colors"] })),
      });
      rebuild(site);
      manifest = await capture(site);
      expect(routeEntry(manifest, "/about").reused).toBe(false);
      expect(routeEntry(manifest, "/").reused).toBe(true);

      // A tampered stored PNG no longer matches its hash.
      const png = join(site.outDir, "about-360.png");
      const bytes = readFileSync(png);
      bytes[20] ^= 0xff;
      writeFileSync(png, bytes);
      writeReview(site, manifest);
      rebuild(site);
      manifest = await capture(site);
      expect(routeEntry(manifest, "/about").reused).toBe(false);
      expect(routeEntry(manifest, "/").reused).toBe(true);

      // A tampered stored measured JSON no longer matches its hash.
      const json = join(site.outDir, "about-360.json");
      const jsonBytes = readFileSync(json);
      jsonBytes[10] ^= 0xff;
      writeFileSync(json, jsonBytes);
      writeReview(site, manifest);
      rebuild(site);
      manifest = await capture(site);
      expect(routeEntry(manifest, "/about").reused).toBe(false);
      expect(routeEntry(manifest, "/").reused).toBe(true);
    }),
  );

  test(
    "a dependsOn change with byte-identical captures mints a new capture_id and no earlier review binds (criterion 5, C2)",
    withSite(async (site) => {
      const first = await capture(site);
      writeReview(site, first);

      // Same build, same bytes, changed design input: only the keys move.
      writeFileSync(site.checklist, "review rules v2\n");
      const second = await capture(site);
      for (const route of second.routes) {
        expect(route.reused).toBe(false);
      }
      expect(second.build_id).toBe(first.build_id);
      expect(second.capture_id).not.toBe(first.capture_id);

      // The next run still refuses the stale review: keys now match run 2's
      // store but the review file names the first capture_id, which no route
      // still carries.
      const third = await capture(site);
      for (const route of third.routes) {
        expect(route.reused).toBe(false);
      }
    }),
  );
});

// ---------------------------------------------------------------------------
// Criterion 3 end-to-end: the capture CLI plus every dependsOn member is
// mirrored into a tmp repo-relative tree, so editing a mirrored checker file,
// the mirrored MIME map or the mirrored checklist reruns every route against
// the real script (contrast-reuse D5 pattern).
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
  "integrations/lens/mockup-types.ts",
];

const MIRROR_CLI = ".claude/skills/test-verify/scripts/run-site-capture.ts";

test(
  "a changed browser at the same override path recaptures reviewed routes (criterion 3, C4)",
  withSite(async (site) => {
    const chromium: string | null = managedChromiumPath();
    if (chromium === null) throw new Error("Install the Playwright-managed Chromium for the capture test");
    writeFileSync(join(site.dist, ".build-origin.json"), JSON.stringify({ build_id: site.buildId, routes: ["/"] }));
    const handoff: string = join(site.project, "handoff.json");
    writeFileSync(handoff, JSON.stringify({ inputs: { dist_root: site.dist, project_path: site.project } }));
    const override: string = join(site.project, "chrome");
    const run = (userAgent: string): Manifest => {
      writeFileSync(override, `#!/bin/sh\nexec "$CAPTURE_TEST_CHROMIUM" --user-agent=${userAgent} "$@"\n`, { mode: 0o700 });
      const result = spawnSync("bun", [join(REPO, MIRROR_CLI), "--handoff", handoff, "--out", site.outDir], {
        encoding: "utf8",
        env: { ...process.env, CAPTURE_TEST_CHROMIUM: chromium, CDP_BROWSER_BINARY: override, SITE_REVIEW_CAPTURE_STUB: "0" },
      });
      expect(result.status, result.stderr).toBe(0);
      return JSON.parse(readFileSync(join(site.outDir, "capture-manifest.json"), "utf8")) as Manifest;
    };

    const first: Manifest = run("capture-test-first");
    writeReview(site, first);
    expect(routeEntry(run("capture-test-first"), "/").reused).toBe(true);

    const changed: Manifest = run("capture-test-second");
    expect(routeEntry(changed, "/").reused).toBe(false);
    expect(changed.capture_id).not.toBe(first.capture_id);
  }),
  120_000,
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

const ranReused = (stdout: string): { ran: number; reused: number } => {
  const match = /ran=(\d+) reused=(\d+)/.exec(stdout);
  expect(match, `no ran/reused counts in ${stdout}`).toBeTruthy();
  return { ran: Number(match![1]), reused: Number(match![2]) };
};

describe("capture reuse through the mirrored capture CLI", () => {
  test("a checker-code, MIME-map, checklist or design-input change re-runs every route (criterion 3)", async () => {
    const root = mkdtempSync(join(tmpdir(), "capture-reuse-mirror-"));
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

      const writeMirroredReview = (): void => {
        const manifest = JSON.parse(
          readFileSync(join(site.outDir, "capture-manifest.json"), "utf8"),
        ) as Manifest;
        writeReview(site, manifest);
      };

      const cold = runMirrorCli(mirror, handoff, site.outDir);
      expect(cold.status, cold.stderr).toBe(0);
      expect(ranReused(cold.stdout)).toEqual({ ran: 4, reused: 0 });
      writeMirroredReview();

      // A second capture of unchanged inputs carries every route; the stdout
      // counts come from the manifest.
      rebuild(site);
      const warm = runMirrorCli(mirror, handoff, site.outDir);
      expect(warm.status, warm.stderr).toBe(0);
      expect(ranReused(warm.stdout)).toEqual({ ran: 0, reused: 4 });

      // Each edit must be the reason for its recapture: refresh the clean
      // review after every rerun so a stale review cannot stand in for key
      // invalidation (review-B F1).
      const rerunsEverything = (label: string, edit: () => void): void => {
        edit();
        const run = runMirrorCli(mirror, handoff, site.outDir);
        expect(run.status, `${label}: ${run.stderr}`).toBe(0);
        expect(ranReused(run.stdout), label).toEqual({ ran: 4, reused: 0 });
        writeMirroredReview();
      };

      rerunsEverything("checker code", () =>
        writeFileSync(
          join(mirror, ".claude/skills/_shared/libraries/finished-site-review/site-capture.ts"),
          readFileSync(join(REPO, ".claude/skills/_shared/libraries/finished-site-review/site-capture.ts"), "utf8") + "\n// mirror touch\n",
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

describe("dependsOn and settings wiring", () => {
  test("the capture's key covers its code, browser owner, MIME map and launched browser", () => {
    const lib = readFileSync(
      join(REPO, ".claude/skills/_shared/libraries/finished-site-review/site-capture.ts"),
      "utf8",
    );
    // Scope assertions to the dependsOn array literal so a bare import cannot
    // satisfy the check (contrast-reuse F5 precedent).
    const dependsOn = /dependsOn:\s*\[([\s\S]*?)\]/.exec(lib);
    expect(dependsOn, "site-capture has no dependsOn array").toBeTruthy();
    for (const member of [
      "page-measure.mjs",
      "static-http.mjs",
      "browser-owner/index.mjs",
      "reaper.mjs",
      "mockup-types.ts",
      "opts.dependsOn",
    ]) {
      expect(dependsOn![1], `dependsOn missing ${member}`).toContain(member);
    }
    const settings = /settings:\s*\{([\s\S]*?)\}/.exec(lib);
    expect(settings, "site-capture has no settings object").toBeTruthy();
    expect(settings![1]).toContain("opts.browser.binaryPath");
    expect(settings![1]).toContain('"stub"');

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
  });
});
