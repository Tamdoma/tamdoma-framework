import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import {
  assertSiteDistRoot,
  readBuildOriginRoutes,
} from "../../_shared/libraries/finished-site-review/site-capture";

const cliPath = join(__dirname, "..", "scripts", "run-site-capture.ts");
const fixturesRoot = join(__dirname, "..", "kit", "fixtures", "finished-site-review");
const ACCEPTABLE_ROUTES = ["/", "/404.html", "/products/drain-jetter", "/services/drain-clearing", "/services/water-main-repair", "/thank-you"];

const writeHandoff = (dir: string, inputs: Record<string, string>): string => {
  const handoffPath = join(dir, "handoff.json");
  writeFileSync(handoffPath, JSON.stringify({ inputs, outputs: {} }));
  return handoffPath;
};

const runCli = (
  handoffPath: string,
  outDir: string,
  extraArgs: string[] = [],
): { status: number | null; stdout: string; stderr: string } =>
  spawnSync("bun", [cliPath, "--handoff", handoffPath, "--out", outDir, ...extraArgs], {
    encoding: "utf8",
    env: { ...process.env, SITE_REVIEW_CAPTURE_STUB: "1" },
  });

const fixtureInputs = (variant: "acceptable" | "unacceptable"): Record<string, string> => ({
  dist_root: join(fixturesRoot, variant, "dist"),
  project_path: join(fixturesRoot, variant, "project"),
});

test("stub capture writes the manifest and one PNG plus JSON per route per width", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-"));
  try {
    const handoffPath = writeHandoff(root, fixtureInputs("acceptable"));
    const outDir = join(root, "out");
    const result = runCli(handoffPath, outDir);

    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(
      "CAPTURED " + resolve(outDir) + "/capture-manifest.json 6 fresh=6 carried=0 light=0",
    );

    const manifest = JSON.parse(
      readFileSync(join(outDir, "capture-manifest.json"), "utf8"),
    ) as {
      _schema_version: string;
      dist_root: string;
      build_id: string;
      routes: { url_path: string; selection: string[]; render_key: string; captures: { png: string; measured_json: string; png_sha256: string; width: number; tiles: { png: string; scroll_y: number }[] }[] }[];
    };
    expect(manifest._schema_version).toBe("1.1.0");
    expect(manifest.dist_root).toBe(resolve(fixtureInputs("acceptable").dist_root));
    expect(manifest.routes.map((route) => route.url_path)).toEqual(ACCEPTABLE_ROUTES);
    for (const route of manifest.routes) {
      expect(route.selection.length).toBeGreaterThan(0);
      expect(route.render_key.length).toBe(64);
      expect(route.captures.map((capture) => capture.width)).toEqual([360, 1440]);
      expect(route.captures.every((capture) => capture.png_sha256.length === 64)).toBe(true);
      expect(route.captures.every((capture) => capture.tiles.length === 1)).toBe(true);
    }

    const files = readdirSync(outDir).sort();
    const expected = manifest.routes
      .flatMap((route) =>
        route.captures.flatMap((capture) =>
          capture.tiles.map((tile) => tile.png).concat(capture.measured_json),
        ),
      )
      .concat("capture-manifest.json")
      .sort();
    expect(files).toEqual(expected);
    expect(files).toContain("services-drain-clearing-360-tile-01.png");
    expect(files).toContain("services-drain-clearing-1440.json");
    expect(files).toContain("404-360-tile-01.png");
    expect(files).toContain("thank-you-1440-tile-01.png");

    const measured = JSON.parse(
      readFileSync(join(outDir, "home-360.json"), "utf8"),
    ) as Record<string, unknown>;
    expect(measured.url_path).toBe("/");
    expect(measured.width).toBe(360);
    expect(measured.stub).toBe(true);
    expect(measured).toHaveProperty("action_inventory");
    expect(measured).toHaveProperty("section_surfaces");
    expect(measured).toHaveProperty("structure_signature");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("stub capture is deterministic across runs", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-determinism-"));
  try {
    const handoffPath = writeHandoff(root, fixtureInputs("acceptable"));
    const outA = join(root, "out-a");
    const outB = join(root, "out-b");
    expect(runCli(handoffPath, outA).status).toBe(0);
    expect(runCli(handoffPath, outB).status).toBe(0);

    const manifestA = JSON.parse(readFileSync(join(outA, "capture-manifest.json"), "utf8")) as { routes: unknown[] };
    const manifestB = JSON.parse(readFileSync(join(outB, "capture-manifest.json"), "utf8")) as { routes: unknown[] };
    expect(manifestA).toEqual(manifestB);
    for (const name of readdirSync(outA)) {
      expect(readFileSync(join(outA, name))).toEqual(readFileSync(join(outB, name)));
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("DIST_ROOT_MISSING when inputs.dist_root is absent", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-missing-"));
  try {
    const handoffPath = writeHandoff(root, { project_path: fixtureInputs("acceptable").project_path });
    const result = runCli(handoffPath, join(root, "out"));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("DIST_ROOT_MISSING");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("DIST_ROOT_NOT_FOUND when inputs.dist_root does not exist", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-notfound-"));
  try {
    const handoffPath = writeHandoff(root, {
      dist_root: join(root, "no-such-dist"),
      project_path: fixtureInputs("acceptable").project_path,
    });
    const result = runCli(handoffPath, join(root, "out"));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("DIST_ROOT_NOT_FOUND");
    expect(result.stderr).toContain("no-such-dist");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("DIST_ROOT_NOT_DIRECTORY when inputs.dist_root is a file", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-notdir-"));
  try {
    const filePath = join(root, "dist-as-file");
    writeFileSync(filePath, "not a dir");
    const handoffPath = writeHandoff(root, {
      dist_root: filePath,
      project_path: fixtureInputs("acceptable").project_path,
    });
    const result = runCli(handoffPath, join(root, "out"));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("DIST_ROOT_NOT_DIRECTORY");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("DIST_ROOT_EMPTY when inputs.dist_root has no files", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-empty-"));
  try {
    const distPath = join(root, "dist");
    mkdirSync(join(distPath, "nested", "empty-subdir"), { recursive: true });
    const handoffPath = writeHandoff(root, {
      dist_root: distPath,
      project_path: fixtureInputs("acceptable").project_path,
    });
    const result = runCli(handoffPath, join(root, "out"));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("DIST_ROOT_EMPTY");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("DIST_ROOT_FOREIGN_BUILD when build_id differs from the published build", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-foreign-"));
  try {
    const foreign = join(fixturesRoot, "unacceptable", "dist");
    const projectPath = join(root, "project");
    mkdirSync(projectPath, { recursive: true });
    writeFileSync(
      join(projectPath, ".build-published.json"),
      JSON.stringify({ build_id: "different-build-id" }),
    );
    const handoffPath = writeHandoff(root, { dist_root: foreign, project_path: projectPath });
    const result = runCli(handoffPath, join(root, "out"));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("DIST_ROOT_FOREIGN_BUILD");
    expect(result.stderr).toContain("expected build_id different-build-id");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("DIST_ROOT_LEGACY_FLAG when --dist-dir is passed", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-legacy-"));
  try {
    const handoffPath = writeHandoff(root, fixtureInputs("acceptable"));
    const result = runCli(handoffPath, join(root, "out"), ["--dist-dir", "/tmp/whatever"]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("DIST_ROOT_LEGACY_FLAG");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project_path falls back to the producer handoff", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-producer-"));
  try {
    const producerPath = join(root, "producer-handoff.json");
    writeFileSync(
      producerPath,
      JSON.stringify({ inputs: { project_path: fixtureInputs("acceptable").project_path }, outputs: {} }),
    );
    const handoffPath = writeHandoff(root, {
      dist_root: fixtureInputs("acceptable").dist_root,
      phase_handoff_path: producerPath,
    });
    const result = runCli(handoffPath, join(root, "out"));
    expect(result.status).toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("readBuildOriginRoutes reads routes[] including /404.html", () => {
  const distRoot = join(fixturesRoot, "acceptable", "dist");
  expect(readBuildOriginRoutes(distRoot)).toEqual(ACCEPTABLE_ROUTES);
});

test("readBuildOriginRoutes normalizes slashes and rejects non-string routes", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-routes-"));
  try {
    writeFileSync(
      join(root, ".build-origin.json"),
      JSON.stringify({ build_id: "x", routes: ["about/", "/404.html", "/about", "/"] }),
    );
    expect(readBuildOriginRoutes(root)).toEqual(["/about", "/404.html", "/"]);

    writeFileSync(
      join(root, ".build-origin.json"),
      JSON.stringify({ build_id: "x", routes: ["/", 42] }),
    );
    expect(() => readBuildOriginRoutes(root)).toThrowError(/BUILD_ORIGIN_ROUTES_MISSING/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('readBuildOriginRoutes maps "" to "/" and dedupes', () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-root-"));
  try {
    writeFileSync(
      join(root, ".build-origin.json"),
      JSON.stringify({ build_id: "x", routes: ["", "/", "about/", "/about"] }),
    );
    expect(readBuildOriginRoutes(root)).toEqual(["/", "/about"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('readBuildOriginRoutes accepts the kit-emitted record whose root pathname is ""', () => {
  const require = createRequire(import.meta.url);
  const integration = require("../../dev-build-astro/kit/pattern-build-origin.cjs") as {
    hooks: Record<string, (args: Record<string, unknown>) => void>;
  };
  const root = mkdtempSync(join(tmpdir(), "site-capture-kit-"));
  try {
    const projectRoot = join(root, "project");
    const distDir = join(root, "dist");
    mkdirSync(projectRoot, { recursive: true });
    mkdirSync(distDir, { recursive: true });
    writeFileSync(join(distDir, "index.html"), "<html></html>");
    integration.hooks["astro:config:done"]({
      config: {
        site: "https://example.com",
        base: "/",
        build: { format: "directory" },
        trailingSlash: "never",
        root: pathToFileURL(projectRoot + "/"),
      },
    });
    integration.hooks["astro:build:done"]({
      dir: pathToFileURL(distDir + "/"),
      pages: [{ pathname: "" }, { pathname: "/about" }],
    });
    const record = JSON.parse(
      readFileSync(join(distDir, ".build-origin.json"), "utf8"),
    ) as { routes: string[] };
    expect(record.routes).toEqual(["", "/about"]);
    expect(readBuildOriginRoutes(distDir)).toEqual(["/", "/about"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("readBuildOriginRoutes still refuses non-string entries and missing or non-array routes", () => {
  const root = mkdtempSync(join(tmpdir(), "site-capture-refuse-"));
  try {
    writeFileSync(
      join(root, ".build-origin.json"),
      JSON.stringify({ build_id: "x", routes: ["/", 42] }),
    );
    expect(() => readBuildOriginRoutes(root)).toThrowError(/BUILD_ORIGIN_ROUTES_MISSING/);

    writeFileSync(
      join(root, ".build-origin.json"),
      JSON.stringify({ build_id: "x" }),
    );
    expect(() => readBuildOriginRoutes(root)).toThrowError(/BUILD_ORIGIN_ROUTES_MISSING/);

    writeFileSync(
      join(root, ".build-origin.json"),
      JSON.stringify({ build_id: "x", routes: "nope" }),
    );
    expect(() => readBuildOriginRoutes(root)).toThrowError(/BUILD_ORIGIN_ROUTES_MISSING/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("assertSiteDistRoot accepts the committed fixtures", () => {
  const projectPath = join(fixturesRoot, "acceptable", "project");
  const distRoot = join(fixturesRoot, "acceptable", "dist");
  expect(assertSiteDistRoot(projectPath, distRoot)).toEqual({ distRoot: resolve(distRoot) });
  const other = assertSiteDistRoot(
    join(fixturesRoot, "unacceptable", "project"),
    join(fixturesRoot, "unacceptable", "dist"),
  );
  expect(other).toEqual({ distRoot: resolve(join(fixturesRoot, "unacceptable", "dist")) });
});
