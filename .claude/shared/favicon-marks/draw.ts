/**
 * favicon-marks: container shape + accent + first-letter mark catalog and the
 * deterministic SVG/PNG drawing behind 07-build/favicon-assignment.json.
 *
 * Writer (render-sites) and checker (favicon-audit) share these exports, so a
 * mark is always the same {shape, accent, letter, recipe} tuple. Identity is
 * container + accent + letter only: radius and chamfer variants and no-accent
 * are not distinct marks (fork Q5 5a). Colours and the letter come from the
 * site's record recipe; re-renders redraw from the record, never tokens.
 *
 * The letter is drawn as a glyph outline of the committed LiberationSans-Bold
 * (2.1.5, OFL-1.1, fonts/) via fontkitten, never <text>, so PNG bytes cannot
 * depend on host fonts. sharp/libvips versions are recorded in the recipe.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { create as createFont, type Font } from "fontkitten";
import sharp from "sharp";
import {
	ACCENTS,
	type AccentName,
	FAVICON_SIZE,
	markCandidates,
	markId,
	SHAPES,
	type ShapeName,
} from "./catalog";

export {
	ACCENTS,
	type AccentName,
	FAVICON_SIZE,
	markCandidates,
	markId,
	SHAPES,
	type ShapeName,
};

export interface FaviconColors {
	bg: string;
	ink: string;
	accent: string;
}

export interface FaviconRecipe {
	catalog_version: string;
	library_version: string;
	size: number;
	colors: FaviconColors;
	font_file: string;
	font_sha256: string;
	sharp_version: string;
	libvips_version: string;
}

export interface FaviconDrawInput {
	shape: ShapeName;
	accent: AccentName;
	letter: string;
	recipe: FaviconRecipe;
}

const LIB_DIR = dirname(fileURLToPath(import.meta.url));
const FONT_PATH = join(LIB_DIR, "fonts", "LiberationSans-Bold.ttf");

/** sha256 of the committed font file; recorded in the recipe. */
export function faviconFontSha256(): string {
	return createHash("sha256").update(readFileSync(FONT_PATH)).digest("hex");
}

/** sharp and libvips versions of the running host; recorded in the recipe. */
export function faviconToolVersions(): { sharp: string; libvips: string } {
	return { sharp: sharp.versions.sharp ?? "0.0.0", libvips: sharp.versions.vips ?? "0.0.0" };
}

const num = (n: number): string => n.toFixed(3).replace(/\.?0+$/, "") || "0";

function containerSvg(shape: ShapeName, size: number, fill: string): string {
	const half = size / 2;
	const p = Math.round(size * 0.08333); // 8px pad at 96
	const inner = size - 2 * p;
	const corner = Math.round(inner * 0.24);
	switch (shape) {
		case "roundel":
			return `<circle cx="${num(half)}" cy="${num(half)}" r="${num(half - p)}" fill="${fill}"/>`;
		case "rounded-square":
			return `<rect x="${p}" y="${p}" width="${inner}" height="${inner}" rx="${corner}" fill="${fill}"/>`;
		case "hexagon": {
			const r = half - p;
			const pts = [0, 1, 2, 3, 4, 5]
				.map((i) => {
					const ang = -Math.PI / 2 + (i * Math.PI) / 3;
					return `${num(half + r * Math.cos(ang))},${num(half + r * Math.sin(ang))}`;
				})
				.join(" ");
			return `<polygon points="${pts}" fill="${fill}"/>`;
		}
		case "shield": {
			const top = p;
			const curve = Math.round(inner * 0.28);
			const bottom = size - p;
			return `<path d="M${p} ${top}L${size - p} ${top}L${size - p} ${num(half + 4)}Q${size - p} ${num(bottom - curve)} ${num(half)} ${bottom}Q${p} ${num(bottom - curve)} ${p} ${num(half + 4)}Z" fill="${fill}"/>`;
		}
		case "diamond": {
			const mid = half;
			const r = half - p;
			return `<polygon points="${num(mid)},${num(mid - r)} ${num(mid + r)},${num(mid)} ${num(mid)},${num(mid + r)} ${num(mid - r)},${num(mid)}" fill="${fill}"/>`;
		}
		case "chamfer": {
			const c = Math.round(inner * 0.24);
			return `<path d="M${p + c} ${p}L${size - p} ${p}L${size - p} ${size - p - c}L${size - p - c} ${size - p}L${p} ${size - p}L${p} ${p + c}Z" fill="${fill}"/>`;
		}
	}
}

function accentSvg(accent: AccentName, size: number, color: string): string {
	const half = size / 2;
	const inset = Math.round(size * 0.14583); // ~14px from edge at 96
	switch (accent) {
		case "ring":
			return `<circle cx="${num(half)}" cy="${num(half)}" r="${num(size * 0.34375)}" fill="none" stroke="${color}" stroke-width="${num(size * 0.0625)}"/>`;
		case "dot":
			return `<circle cx="${num(size * 0.79167)}" cy="${num(size * 0.20833)}" r="${num(size * 0.08333)}" fill="${color}"/>`;
		case "bar":
			return `<rect x="${num(size * 0.25)}" y="${num(size * 0.8125)}" width="${num(size * 0.5)}" height="${num(size * 0.07292)}" rx="${num(size * 0.03646)}" fill="${color}"/>`;
		case "tick":
			return `<path d="M${num(inset + 6)} ${num(size * 0.8333)}L${num(size * 0.4167)} ${num(size * 0.8333)}L${num(size - inset)} ${num(size * 0.625)}" fill="none" stroke="${color}" stroke-width="${num(size * 0.07292)}" stroke-linecap="round"/>`;
	}
}

/** The letter as an outlined glyph path centred in the mark. */
function letterSvg(
	font: Font,
	letter: string,
	size: number,
	fill: string,
): string {
	const codePoint = letter.codePointAt(0) as number;
	const glyph = font.glyphForCodePoint(codePoint);
	const width = glyph.bbox.maxX - glyph.bbox.minX;
	const height = glyph.bbox.maxY - glyph.bbox.minY;
	const target = size * 0.45;
	const scale = target / Math.max(width, height);
	const cx = (glyph.bbox.minX + glyph.bbox.maxX) / 2;
	const cy = (glyph.bbox.minY + glyph.bbox.maxY) / 2;
	const half = size / 2;
	const tx = half - cx * scale;
	const ty = half + cy * scale; // font coords are y-up
	return `<path d="${glyph.path.toSVG()}" fill="${fill}" transform="translate(${num(tx)} ${num(ty)}) scale(${num(scale)} ${num(-scale)})"/>`;
}

/** Full SVG document for the mark. Deterministic given shape, accent, letter, recipe. */
export function drawFaviconSvg(input: FaviconDrawInput): string {
	const size = input.recipe.size;
	const { bg, ink, accent } = input.recipe.colors;
	// .ttf always parses to a single Font; FontCollection only covers .ttc.
	const font = createFont(readFileSync(FONT_PATH)) as Font;
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
		containerSvg(input.shape, size, bg) +
		accentSvg(input.accent, size, accent) +
		letterSvg(font, input.letter, size, ink) +
		`</svg>`
	);
}

/** Rasterise the mark to PNG bytes via sharp; no text, so host fonts cannot matter. */
export async function drawFaviconPng(input: FaviconDrawInput): Promise<Buffer> {
	const svg = Buffer.from(drawFaviconSvg(input), "utf8");
	return sharp(svg, { density: 72 }).png({ compressionLevel: 9 }).toBuffer();
}
