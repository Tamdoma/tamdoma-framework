import { expect, test } from "bun:test";
import { join } from "node:path";

import {
  DEFAULT_DIST_DIR,
  parseDistDirName,
  resolveDistDir,
} from "../../../dev-build-astro/scripts/lib/dist-dir.js";

test("default dist dir is dist", () => {
  expect(DEFAULT_DIST_DIR).toBe("dist");
  expect(parseDistDirName([])).toBe("dist");
  expect(parseDistDirName(["/proj"])).toBe("dist");
});

test("--dist-dir value wins", () => {
  expect(parseDistDirName(["/proj", "--dist-dir", "dist-emdash"])).toBe("dist-emdash");
});

test("--dist-dir without a value falls back to dist", () => {
  expect(parseDistDirName(["--dist-dir"])).toBe("dist");
  expect(parseDistDirName(["--dist-dir", "--runtime"])) .toBe("dist");
});

test("resolveDistDir joins the flag value onto the project", () => {
  expect(resolveDistDir([], "/proj")).toBe(join("/proj", "dist"));
  expect(resolveDistDir(["/proj", "--dist-dir", "dist-emdash"], "/proj")).toBe(
    join("/proj", "dist-emdash"),
  );
});

test("resolveDistDir accepts a plain dir name", () => {
  expect(resolveDistDir("dist-emdash", "/proj")).toBe(join("/proj", "dist-emdash"));
  expect(resolveDistDir("", "/proj")).toBe(join("/proj", "dist"));
});
