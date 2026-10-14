/**
 * favicon-marks library tests: catalog order and identity (criterion 3's
 * append stability), PNG determinism across fontconfig setups (criterion 9)
 * and distinct bytes for distinct marks/colours (criterion 10).
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { create as createFont, type Font } from "fontkitten";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
	ACCENTS,
	drawFaviconPng,
	drawFaviconSvg,
	FAVICON_SIZE,
	markCandidates,
	markId,
	SHAPES,
	type FaviconDrawInput,
} from "../../../shared/favicon-marks/draw";

const HERE = dirname(fileURLToPath(import.meta.url));
const HELPER = join(HERE, "favicon-draw.ts");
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

	test("FAVICON_SIZE is 96 and the committed font file exists", () => {
		expect(FAVICON_SIZE).toBe(96);
		const font = readFileSync(
			join(LIB_DIR, "fonts", "LiberationSans-Bold.ttf"),
		);
		expect(font.length).toBeGreaterThan(100_000);
	});
});

describe("drawFaviconPng", () => {
	test("same input gives the same bytes; PNG is 96x96", async () => {
		const input = drawInput("roundel", "ring", "A");
		const first = await drawFaviconPng(input);
		const second = await drawFaviconPng(input);
		expect(first.equals(second)).toBe(true);
		const { default: sharp } = await import("sharp");
		const meta = await sharp(first).metadata();
		expect(meta.format).toBe("png");
		expect(meta.width).toBe(96);
		expect(meta.height).toBe(96);
	});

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

	test("bytes do not depend on the host fontconfig (FONTCONFIG_FILE with no font dirs)", () => {
		const dir = mkdtempSync(join(tmpdir(), "favicon-font-"));
		const inputPath = join(dir, "input.json");
		writeFileSync(inputPath, JSON.stringify(drawInput("shield", "dot", "Q")));
		const fontconfigPath = join(dir, "empty-fonts.conf");
		writeFileSync(
			fontconfigPath,
			'<?xml version="1.0"?>\n<fontconfig></fontconfig>\n',
		);
		const normal = spawnSync("bun", [HELPER, inputPath], {
			encoding: "utf8",
		});
		const noFonts = spawnSync("bun", [HELPER, inputPath], {
			encoding: "utf8",
			env: { ...process.env, FONTCONFIG_FILE: fontconfigPath },
		});
		expect(normal.status).toBe(0);
		expect(noFonts.status).toBe(0);
		expect(noFonts.stdout.trim()).toMatch(/^[0-9a-f]{64}$/);
		expect(noFonts.stdout.trim()).toBe(normal.stdout.trim());
	});

	test("drawFaviconSvg returns path-only markup (no <text>)", async () => {
		const svg = await drawFaviconSvg(drawInput("diamond", "bar", "Z"));
		expect(svg).toContain("<svg");
		expect(svg).toContain("<path");
		expect(svg).not.toContain("<text");
		expect(svg).not.toContain("font-family");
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
