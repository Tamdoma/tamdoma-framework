/**
 * favicon-marks catalog: the pure constants the frozen bundle needs
 * (FAVICON_SIZE) and the identity functions host-side code shares. No sharp,
 * no fontkitten, no node builtins so render.js can bundle this file whole.
 * Shape and accent lists are append-only in fixed order (fork Q5 5a).
 */

export const FAVICON_SIZE = 96;

export const SHAPES = [
	"roundel",
	"rounded-square",
	"hexagon",
	"shield",
	"diamond",
	"chamfer",
] as const;
export type ShapeName = (typeof SHAPES)[number];

export const ACCENTS = ["ring", "dot", "bar", "tick"] as const;
export type AccentName = (typeof ACCENTS)[number];

/** Canonical mark id: "<shape>:<accent>:<letter>". */
export function markId(
	shape: ShapeName,
	accent: AccentName,
	letter: string,
): string {
	return `${shape}:${accent}:${letter}`;
}

/** Every mark a letter owns, shape-major in fixed catalog order. */
export function markCandidates(letter: string): string[] {
	return SHAPES.flatMap((shape) =>
		ACCENTS.map((accent) => markId(shape, accent, letter)),
	);
}
