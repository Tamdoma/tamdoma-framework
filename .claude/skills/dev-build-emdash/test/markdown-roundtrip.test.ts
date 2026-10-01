import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  markdownToPortableText as emdashToPortableText,
  portableTextToMarkdown as emdashToMarkdown,
} from "emdash/client";
import { EMDASH_BASELINE } from "../../dev-build-astro/kit/astro-baseline.mjs";
import {
  assertMarkdownRoundTrip,
  markdownToPortableText,
  normalizeMarkdown,
  portableTextToMarkdown,
} from "../scripts/lib/markdown-roundtrip";

const ROOT_PKG = path.join(import.meta.dir, "..", "..", "..", "..", "package.json");

test("root emdash devDependency is exact and equals EMDASH_BASELINE.emdash", () => {
  const pkg = JSON.parse(readFileSync(ROOT_PKG, "utf8")) as {
    devDependencies?: Record<string, string>;
  };
  expect(pkg.devDependencies?.["emdash"]).toBe(EMDASH_BASELINE.emdash);
  expect(pkg.devDependencies?.["emdash"]).toMatch(/^[0-9]+\.[0-9]+\.[0-9]+$/);
});

test("wrappers match emdash/client output", () => {
  const md = "Hello\n\nSecond para with [link](/about).";
  expect(portableTextToMarkdown(markdownToPortableText(md))).toBe(
    portableTextToMarkdown(emdashToPortableText(md)),
  );
  const pt = emdashToPortableText(md);
  expect(portableTextToMarkdown(pt)).toBe(emdashToMarkdown(pt));
  expect(markdownToPortableText(md)).toHaveLength(emdashToPortableText(md).length);
});

test("multi-line paragraphs round-trip", () => {
  assertMarkdownRoundTrip(
    "Hero body first paragraph.\n\nHero body second paragraph with [about link](/about).",
    "test:multi",
  );
});

test("table round-trips", () => {
  assertMarkdownRoundTrip("| Col1 | Col2 |\n| --- | --- |\n| A | B |\n| C | D |", "test:table");
});

test("non-ascii text round-trips", () => {
  assertMarkdownRoundTrip(
    "Prvi odlomak s dijakritikom: \u010D\u0107\u017E\u0161\u0111 \u0106\u010C\u017D\u0160\u0110.\n\nDrugi odlomak s [poveznicom](/about).",
    "test:unicode",
  );
});

test("nested list round-trips", () => {
  assertMarkdownRoundTrip("- Item 1\n  - Nested 1a\n  - Nested 1b\n- Item 2\n  - Nested 2a", "test:list");
});

test("empty and blank values pass", () => {
  assertMarkdownRoundTrip("", "test:empty");
  assertMarkdownRoundTrip("   \n  ", "test:blank");
});

test("normalize drops blank lines and trailing spaces", () => {
  expect(normalizeMarkdown("a  \n\nb\r\n")).toBe("a\nb\n");
  expect(normalizeMarkdown("")).toBe("");
});

test("ordered-list renumbering fires LOSSY_MARKDOWN", () => {
  expect(() => assertMarkdownRoundTrip("1. one\n2. two\n3. three", "test:ordered")).toThrow(
    "LOSSY_MARKDOWN",
  );
});

test("star bullets firing LOSSY_MARKDOWN", () => {
  expect(() => assertMarkdownRoundTrip("* a\n* b", "test:star")).toThrow("LOSSY_MARKDOWN");
});
