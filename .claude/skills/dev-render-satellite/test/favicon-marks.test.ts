import { describe, expect, test } from "bun:test";
import { create as createFont, type Font } from "fontkitten";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { drawFaviconSvg, type FaviconDrawInput } from "../../../shared/favicon-marks/draw";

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

describe("drawFaviconPng", () => {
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
