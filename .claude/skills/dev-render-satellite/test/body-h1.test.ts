/**
 * body-h1 detector tests: findBodyH1s returns exactly the h1s markdown-it
 * renders (ATX, setext, nested in lists and blockquotes) with 1-based
 * body-relative lines and inline text, and returns nothing for headings
 * inside fenced or indented code, h2+ headings, or headless bodies.
 * Also pins the module boundary: the module imports only markdown-it and
 * performs no file read at import time.
 */

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findBodyH1s } from "../../../shared/satellite-markdown/body-h1";

const HERE = dirname(fileURLToPath(import.meta.url));
const MODULE_PATH = join(HERE, "..", "..", "..", "shared", "satellite-markdown", "body-h1.ts");

describe("findBodyH1s", () => {
	test("finds ATX, setext, list and blockquote h1s with body-relative lines and text", () => {
		const markdown = [
			"intro paragraph",
			"",
			"# ATX Title",
			"",
			"- # Listed Title",
			"",
			"> # Quoted Title",
			"",
			"Setext Title",
			"============",
		].join("\n");
		expect(findBodyH1s(markdown)).toEqual([
			{ line: 3, text: "ATX Title" },
			{ line: 5, text: "Listed Title" },
			{ line: 7, text: "Quoted Title" },
			{ line: 9, text: "Setext Title" },
		]);
	});

	test("returns nothing for h1-shaped lines inside fenced and indented code", () => {
		const fenced = ["```", "# Not A Heading", "```"].join("\n");
		const indented = ["a paragraph", "", "    # Not A Heading"].join("\n");
		expect(findBodyH1s(fenced)).toEqual([]);
		expect(findBodyH1s(indented)).toEqual([]);
	});

	test("returns nothing for h2 and deeper headings and for bodies with no headings", () => {
		expect(findBodyH1s("## Deeper\n\n### Deepest")).toEqual([]);
		expect(findBodyH1s("just a paragraph\n\nanother one")).toEqual([]);
	});
});

test("module imports only markdown-it and reads no file at import", () => {
	const source = readFileSync(MODULE_PATH, "utf8");
	const specifiers = [...source.matchAll(/import\s+(?:type\s+)?[^"']*from\s+["']([^"']+)["']/g)].map(
		(match) => match[1],
	);
	expect(specifiers.length).toBeGreaterThan(0);
	expect(specifiers).toEqual(["markdown-it"]);
	expect(source).not.toMatch(/readFile|Bun\.file|import\s*\(|require\s*\(|spawn/);
});
