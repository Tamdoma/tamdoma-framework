/**
 * body-h1 detector tests: findBodyH1s returns exactly the h1s markdown-it
 * renders (ATX, setext, nested in lists and blockquotes) with 1-based
 * body-relative lines and inline text, and returns nothing for headings
 * inside fenced or indented code, h2+ headings, or headless bodies.
 */

import { describe, expect, test } from "bun:test";
import { findBodyH1s } from "../../../shared/satellite-markdown/body-h1";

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

