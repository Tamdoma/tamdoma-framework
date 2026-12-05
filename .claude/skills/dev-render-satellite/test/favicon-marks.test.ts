/**
 * favicon-marks library tests: catalog order and identity (criterion 3's
 * append stability), and distinct bytes for distinct marks/colours (criterion 10).
 */

import { describe, expect, test } from "bun:test";
import { create as createFont, type Font } from "fontkitten";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
	ACCENTS,
	drawFaviconPng,
	drawFaviconSvg,
	markCandidates,
	markId,
	SHAPES,
	type FaviconDrawInput,
} from "../../../shared/favicon-marks/draw";

const HERE = dirname(fileURLToPath(import.meta.url));
const LIB_DIR = join(HERE, "..", "..", "..", "shared", "favicon-marks");

const recipe = (overrides: Partial<FaviconDrawInput["recipe"]> = {}) => ({
	catalog_version: "1.0.0",
	library_version: "1.0.0",
	size: 96,
	colors: { bg: "#112233", ink: "#eeeeee", accent: "#446688" },
	font_file: "fonts/LiberationSans-Bold.ttf",
	font_sha256: "",
	sharp_version: "0.35.4",
	libvips_version: "8.18.6",
	...overrides,
});

const drawInput = (
	shape: string,
	accent: string,
	letter: string,
	recipeOverrides: Partial<FaviconDrawInput["recipe"]> = {},
): FaviconDrawInput => ({
	shape: shape as FaviconDrawInput["shape"],
	accent: accent as FaviconDrawInput["accent"],
	letter,
	recipe: recipe(recipeOverrides),
});

describe("favicon-marks catalog", () => {
	test("catalog is 6 shapes x 4 accents in fixed shape-major order", () => {
		expect(SHAPES).toEqual([
			"roundel",
			"rounded-square",
			"hexagon",
			"shield",
			"diamond",
			"chamfer",
		]);
		expect(ACCENTS).toEqual(["ring", "dot", "bar", "tick"]);
		const candidates = markCandidates("A");
		expect(candidates.length).toBe(24);
		expect(candidates[0]).toBe("roundel:ring:A");
		expect(candidates[1]).toBe("roundel:dot:A");
		expect(candidates[23]).toBe("chamfer:tick:A");
		expect(markId("roundel", "ring", "A")).toBe("roundel:ring:A");
	});
});

describe("drawFaviconPng", () => {
	test("different shape, accent, letter or colours give different bytes", async () => {
		const base = await drawFaviconPng(drawInput("roundel", "ring", "A"));
		const variants = [
			drawInput("hexagon", "ring", "A"),
			drawInput("roundel", "tick", "A"),
			drawInput("roundel", "ring", "B"),
			drawInput("roundel", "ring", "A", {
				colors: { bg: "#332211", ink: "#eeeeee", accent: "#446688" },
			}),
		];
		for (const variant of variants) {
			const bytes = await drawFaviconPng(variant);
			expect(bytes.equals(base)).toBe(false);
		}
	});

	test("the letter is drawn from the character's cmap glyph, not a glyph id", () => {
		const font = createFont(
			readFileSync(join(LIB_DIR, "fonts", "LiberationSans-Bold.ttf")),
		) as Font;
		for (const letter of ["T", "A", "B", "Q", "Z"]) {
			const expected = font.glyphForCodePoint(
				letter.codePointAt(0) as number,
			).path.toSVG();
			const wrongId = font.getGlyph(
				letter.codePointAt(0) as number,
			).path.toSVG();
			expect(expected).not.toBe(wrongId);
			const svg = drawFaviconSvg(drawInput("roundel", "ring", letter));
			expect(svg).toContain(`d="${expected}"`);
		}
	});
});
