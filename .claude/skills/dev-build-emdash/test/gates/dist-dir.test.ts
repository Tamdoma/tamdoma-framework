import { afterEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as distDir from "../../../dev-build-astro/scripts/lib/dist-dir.js";
import {
  assertDistRoot,
  DIST_ROOT_CODES,
  parseDistRoot,
  readPublishedBuild,
} from "../../../dev-build-astro/scripts/lib/dist-dir.js";

const roots: string[] = [];

function tmpRoot(): string {
  const dir = mkdtempSync(join(tmpdir(), "dist-root-"));
  roots.push(dir);
  return dir;
}

afterEach(() => {
  while (roots.length > 0) {
    rmSync(roots.pop() as string, { recursive: true, force: true });
  }
});

function writeJson(filePath: string, value: unknown): void {
  writeFileSync(filePath, JSON.stringify(value) + "\n");
}

function buildRecord(buildId: string): Record<string, unknown> {
  return {
    site: "https://example.com",
    base: "/",
    built_root: "/irrelevant",
    build_id: buildId,
    built_at: "2026-01-01T00:00:00.000Z",
    routes: ["/"],
  };
}

function makeProject(buildId: string): string {
  const project = join(tmpRoot(), "project");
  mkdirSync(project, { recursive: true });
  writeJson(join(project, ".build-published.json"), buildRecord(buildId));
  return project;
}

function makeDist(buildId: string, name = "dist-emdash"): { project: string; dist: string } {
  const project = makeProject(buildId);
  const dist = join(tmpRoot(), name);
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, "index.html"), "<html></html>");
  writeJson(join(dist, ".build-origin.json"), buildRecord(buildId));
  return { project, dist };
}

test("DIST_ROOT_CODES is a frozen list of the six codes", () => {
  expect(Object.isFrozen(DIST_ROOT_CODES)).toBe(true);
  expect([...DIST_ROOT_CODES].sort()).toEqual([
    "DIST_ROOT_EMPTY",
    "DIST_ROOT_FOREIGN_BUILD",
    "DIST_ROOT_LEGACY_FLAG",
    "DIST_ROOT_MISSING",
    "DIST_ROOT_NOT_DIRECTORY",
    "DIST_ROOT_NOT_FOUND",
  ]);
});

test("join/default API is deleted", () => {
  expect("DEFAULT_DIST_DIR" in distDir).toBe(false);
  expect("parseDistDirName" in distDir).toBe(false);
  expect("resolveDistDir" in distDir).toBe(false);
});

test("parseDistRoot returns the --dist-root value", () => {
  expect(parseDistRoot(["--dist-root", "/abs/dist"])).toEqual({ distRoot: "/abs/dist" });
  expect(parseDistRoot(["--verbose", "--dist-root", "/abs/dist", "extra"])).toEqual({
    distRoot: "/abs/dist",
  });
});

test("parseDistRoot reports DIST_ROOT_MISSING without a usable value", () => {
  for (const argv of [[], ["--verbose"], ["--dist-root"], ["--dist-root", ""], ["--dist-root", "--flag"]]) {
    const parsed = parseDistRoot(argv);
    expect(parsed.error?.code).toBe("DIST_ROOT_MISSING");
    expect(parsed.error?.message).toContain("--dist-root");
  }
});

test("parseDistRoot refuses --dist-dir anywhere in argv", () => {
  for (const argv of [
    ["--dist-dir"],
    ["--dist-dir", "dist-emdash"],
    ["--dist-root", "/abs/dist", "--dist-dir", "dist-emdash"],
    ["--dist-dir", "--dist-root", "/abs/dist"],
  ]) {
    const parsed = parseDistRoot(argv);
    expect(parsed.error?.code).toBe("DIST_ROOT_LEGACY_FLAG");
    expect(parsed.error?.message).toContain("--dist-dir");
  }
});

test("assertDistRoot accepts a matching nondefault dist root", () => {
  const { project, dist } = makeDist("build-1", "dist-emdash");
  expect(assertDistRoot(project, dist)).toEqual({ distRoot: dist });
});

test("assertDistRoot reports DIST_ROOT_NOT_FOUND for a nonexistent path", () => {
  const project = makeProject("build-1");
  const missing = join(tmpRoot(), "no-such-dist");
  const result = assertDistRoot(project, missing);
  expect(result.error?.code).toBe("DIST_ROOT_NOT_FOUND");
  expect(result.error?.message).toContain(missing);
});

test("assertDistRoot reports DIST_ROOT_NOT_DIRECTORY for a file", () => {
  const project = makeProject("build-1");
  const file = join(tmpRoot(), "file.html");
  writeFileSync(file, "<html></html>");
  const result = assertDistRoot(project, file);
  expect(result.error?.code).toBe("DIST_ROOT_NOT_DIRECTORY");
  expect(result.error?.message).toContain(file);
});

test("assertDistRoot reports DIST_ROOT_EMPTY for a dir with no files", () => {
  const project = makeProject("build-1");
  const dist = join(tmpRoot(), "empty-dist");
  mkdirSync(join(dist, "nested", "deeper"), { recursive: true });
  const result = assertDistRoot(project, dist);
  expect(result.error?.code).toBe("DIST_ROOT_EMPTY");
  expect(result.error?.message).toContain(dist);
});

test("assertDistRoot reports FOREIGN when the build record is missing", () => {
  const project = makeProject("build-1");
  const dist = join(tmpRoot(), "dist");
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, "index.html"), "<html></html>");
  const result = assertDistRoot(project, dist);
  expect(result.error?.code).toBe("DIST_ROOT_FOREIGN_BUILD");
  expect(result.error?.message).toContain(dist);
  expect(result.error?.message).toContain("build-1");
  expect(result.error?.message).toContain("no build record");
});

test("assertDistRoot reports FOREIGN when the record is unparseable", () => {
  const { project, dist } = makeDist("build-1");
  writeFileSync(join(dist, ".build-origin.json"), "{ not json");
  const result = assertDistRoot(project, dist);
  expect(result.error?.code).toBe("DIST_ROOT_FOREIGN_BUILD");
  expect(result.error?.message).toContain("no build record");
});

test("assertDistRoot reports FOREIGN when no build has been published", () => {
  const { dist } = makeDist("build-1");
  const bareProject = join(tmpRoot(), "bare-project");
  mkdirSync(bareProject, { recursive: true });
  const result = assertDistRoot(bareProject, dist);
  expect(result.error?.code).toBe("DIST_ROOT_FOREIGN_BUILD");
  expect(result.error?.message).toContain("no published build");
});

test("assertDistRoot reports FOREIGN when the pointer is unparseable", () => {
  const { project, dist } = makeDist("build-1");
  writeFileSync(join(project, ".build-published.json"), "not json");
  const result = assertDistRoot(project, dist);
  expect(result.error?.code).toBe("DIST_ROOT_FOREIGN_BUILD");
  expect(result.error?.message).toContain("no published build");
});

test("assertDistRoot rejects a dist from an older build", () => {
  const project = makeProject("build-new");
  const distA = join(tmpRoot(), "dist-a");
  mkdirSync(distA, { recursive: true });
  writeFileSync(join(distA, "index.html"), "<html></html>");
  writeJson(join(distA, ".build-origin.json"), buildRecord("build-new"));

  const distB = join(tmpRoot(), "dist-b");
  mkdirSync(distB, { recursive: true });
  writeFileSync(join(distB, "index.html"), "<html></html>");
  writeJson(join(distB, ".build-origin.json"), buildRecord("build-old"));

  expect(assertDistRoot(project, distA)).toEqual({ distRoot: distA });
  const result = assertDistRoot(project, distB);
  expect(result.error?.code).toBe("DIST_ROOT_FOREIGN_BUILD");
  expect(result.error?.message).toContain(distB);
  expect(result.error?.message).toContain("build-new");
  expect(result.error?.message).toContain("build-old");
});

test("check order: NOT_FOUND and EMPTY precede the foreign check", () => {
  const bareProject = join(tmpRoot(), "bare");
  mkdirSync(bareProject, { recursive: true });

  const missing = join(tmpRoot(), "gone");
  expect(assertDistRoot(bareProject, missing).error?.code).toBe("DIST_ROOT_NOT_FOUND");

  const empty = join(tmpRoot(), "empty");
  mkdirSync(empty, { recursive: true });
  expect(assertDistRoot(bareProject, empty).error?.code).toBe("DIST_ROOT_EMPTY");
});

test("readPublishedBuild returns the parsed pointer or null", () => {
  const project = makeProject("build-1");
  expect(readPublishedBuild(project)).toMatchObject({ build_id: "build-1" });

  const bare = join(tmpRoot(), "bare");
  mkdirSync(bare, { recursive: true });
  expect(readPublishedBuild(bare)).toBeNull();

  writeFileSync(join(bare, ".build-published.json"), "not json");
  expect(readPublishedBuild(bare)).toBeNull();
});
