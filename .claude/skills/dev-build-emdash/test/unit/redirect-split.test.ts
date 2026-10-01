import { expect, test } from "bun:test";
import { FILE_LIKE_SOURCE_PATTERN, isFileLikeSource, isOffSiteTarget, splitRedirects, type RedirectEntry } from "../../scripts/lib/redirect-split";

test("split constant uses the file-like regex", function (): void {
  expect(FILE_LIKE_SOURCE_PATTERN.source).toBe("\\.\\w{1,10}$");
  expect(isFileLikeSource("/old.html")).toBe(true);
  expect(isFileLikeSource("/old")).toBe(false);
  expect(isFileLikeSource("/a.css")).toBe(true);
});

test("off-site detection is scheme based", function (): void {
  expect(isOffSiteTarget("https://other.test/new")).toBe(true);
  expect(isOffSiteTarget("http://other.test/new")).toBe(true);
  expect(isOffSiteTarget("/new")).toBe(false);
  expect(isOffSiteTarget(undefined)).toBe(false);
});

test("redirect on-site non-file-like goes to seed", function (): void {
  const entries: RedirectEntry[] = [{ source: "/old", disposition: "redirect", target: "/new" }];
  const split = splitRedirects(entries);
  expect(split.seed).toEqual(entries);
  expect(split.worker).toEqual([]);
});

test("merged on-site non-file-like goes to seed", function (): void {
  const entries: RedirectEntry[] = [{ source: "/merged-old", disposition: "merged", target: "/merged-new" }];
  const split = splitRedirects(entries);
  expect(split.seed).toEqual(entries);
  expect(split.worker).toEqual([]);
});

test("file-like source goes to worker", function (): void {
  const entries: RedirectEntry[] = [{ source: "/old.html", disposition: "redirect", target: "/new" }];
  const split = splitRedirects(entries);
  expect(split.seed).toEqual([]);
  expect(split.worker).toEqual(entries);
});

test("off-site target goes to worker", function (): void {
  const entries: RedirectEntry[] = [{ source: "/old", disposition: "redirect", target: "https://other.test/new" }];
  const split = splitRedirects(entries);
  expect(split.seed).toEqual([]);
  expect(split.worker).toEqual(entries);
});

test("external rows go to worker", function (): void {
  const entries: RedirectEntry[] = [{ source: "/ext", disposition: "external", target: "https://other.test/landing" }];
  const split = splitRedirects(entries);
  expect(split.seed).toEqual([]);
  expect(split.worker).toEqual(entries);
});

test("live-route and excluded are skipped", function (): void {
  const entries: RedirectEntry[] = [
    { source: "/", disposition: "live-route" },
    { source: "/gone", disposition: "excluded", target: "/elsewhere" },
  ];
  const split = splitRedirects(entries);
  expect(split.seed).toEqual([]);
  expect(split.worker).toEqual([]);
});

test("independent table covers every disposition", function (): void {
  const entries: RedirectEntry[] = [
    { source: "/", disposition: "live-route" },
    { source: "/a", disposition: "redirect", target: "/b" },
    { source: "/c", disposition: "merged", target: "/d" },
    { source: "/e.html", disposition: "redirect", target: "/f" },
    { source: "/g", disposition: "redirect", target: "https://off.test/h" },
    { source: "/i", disposition: "external", target: "https://off.test/j" },
    { source: "/k", disposition: "excluded", target: "/l" },
  ];
  const expectedSeed: RedirectEntry[] = [
    { source: "/a", disposition: "redirect", target: "/b" },
    { source: "/c", disposition: "merged", target: "/d" },
  ];
  const expectedWorker: RedirectEntry[] = [
    { source: "/e.html", disposition: "redirect", target: "/f" },
    { source: "/g", disposition: "redirect", target: "https://off.test/h" },
    { source: "/i", disposition: "external", target: "https://off.test/j" },
  ];
  const split = splitRedirects(entries);
  expect(split.seed).toEqual(expectedSeed);
  expect(split.worker).toEqual(expectedWorker);
});

test("duplicate sources throw REDIRECT_DUPLICATE_SOURCE", function (): void {
  const entries: RedirectEntry[] = [
    { source: "/dup", disposition: "redirect", target: "/one" },
    { source: "/dup", disposition: "redirect", target: "/two" },
  ];
  expect(function (): void {
    splitRedirects(entries);
  }).toThrow("REDIRECT_DUPLICATE_SOURCE");
});

test("self loop throws REDIRECT_LOOP", function (): void {
  const entries: RedirectEntry[] = [{ source: "/loop", disposition: "redirect", target: "/loop" }];
  expect(function (): void {
    splitRedirects(entries);
  }).toThrow("REDIRECT_LOOP");
});

test("two-node cycle throws REDIRECT_LOOP", function (): void {
  const entries: RedirectEntry[] = [
    { source: "/x", disposition: "redirect", target: "/y" },
    { source: "/y", disposition: "redirect", target: "/x" },
  ];
  expect(function (): void {
    splitRedirects(entries);
  }).toThrow("REDIRECT_LOOP");
});

test("chain target that is itself a source throws REDIRECT_CHAIN", function (): void {
  const entries: RedirectEntry[] = [
    { source: "/one", disposition: "redirect", target: "/two" },
    { source: "/two", disposition: "redirect", target: "/three" },
  ];
  expect(function (): void {
    splitRedirects(entries);
  }).toThrow("REDIRECT_CHAIN");
});
