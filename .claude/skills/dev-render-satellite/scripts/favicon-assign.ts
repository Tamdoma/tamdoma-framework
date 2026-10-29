/**
 * Favicon plan/verify/commit for render-sites.ts: the favicon marks the site
 * keeps forever (07-build/favicon-assignment.json) plus the PNG it ships at
 * /favicon.png. Planning runs before any write so exhaustion and bad
 * --favicon-reassign flags halt a clean tree; verification redraws a recorded
 * recipe before the bundle runs so drift halts before output moves; commit
 * writes the PNG into the dist tree hash.
 *
 * The held set is every config site whose ledger row is not archived (a site
 * with no ledger row counts as live). Held marks come only from committed
 * records, so fabricated or future sites hold marks without being renderable.
 * New marks are letter-indexed: first free candidate in catalog order, the
 * reassigned site's own mark excluded. Archived sites release their marks.
 */

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import {
	type AccentName,
	drawFaviconPng,
	drawFaviconSvg,
	type FaviconDrawInput,
	type FaviconRecipe,
	faviconFontSha256,
	faviconToolVersions,
	markCandidates,
	type ShapeName,
} from "../../../shared/favicon-marks/draw";
import { siteArtifactRoot } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import type {
	NetworkLedger,
	SatelliteNetworkConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import {
	writeAtomic,
	writeJsonAtomic,
} from "../../_shared/libraries/atomic-write";
import {
	hasSitePackage,
	parseSitePackage,
	SITE_PACKAGE_DIR,
} from "../../_shared/libraries/site-design";
import {
	PACKAGE_MIN_RENDERER,
	RenderNetworkHalt,
	RENDERER_VERSION,
	versionLt,
} from "./render-sites";
import { parseTokensYaml } from "./tokens-css";

/** Lowest frozen renderer whose pages link /favicon.png (satellite-pinned-favicons). */
export const FAVICON_MIN_VERSION = "1.7.0";

export interface FaviconPlanEntry {
	siteId: string;
	markId: string;
	shape: ShapeName;
	accent: AccentName;
	letter: string;
}

export interface FaviconVerification {
	kind: "new" | "recorded";
	png: Buffer;
}

export interface FaviconCommitResult {
	href: string;
	sha256: string;
}

export interface FaviconRecord {
	schema_version: "1.0.0";
	site_id: string;
	// 'package' records rasterize the site's mark.svg and carry no catalog
	// recipe; the catalog fields stay required here so existing readers keep
	// their shape — package records parse through PackageFaviconRecord.
	source?: "catalog" | "package";
	mark_svg_path?: string;
	shape: ShapeName;
	accent: AccentName;
	letter: string;
	mark_id: string;
	recipe: FaviconRecipe;
	svg_sha256: string;
	png_href: string;
	png_sha256: string;
	png_size: number;
}

/** The source:'package' record commitPackageFavicon writes (plan D7). */
export interface PackageFaviconRecord {
	schema_version: "1.0.0";
	site_id: string;
	source: "package";
	mark_id: string;
	mark_svg_path: string;
	svg_sha256: string;
	png_href: string;
	png_sha256: string;
	png_size: number;
}

const SKILL_DIR = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);
const MARKS_DIR = path.resolve(
	SKILL_DIR,
	"..",
	"..",
	"shared",
	"favicon-marks",
);
const ASSIGNMENT_SCHEMA = JSON.parse(
	readFileSync(path.join(MARKS_DIR, "favicon-assignment.schema.json"), "utf8"),
) as object;
const MARKS_VERSION = (
	JSON.parse(readFileSync(path.join(MARKS_DIR, "version.json"), "utf8")) as {
		version: string;
	}
).version;

export const faviconRecordPath = (siteRoot: string): string =>
	path.join(siteRoot, "07-build", "favicon-assignment.json");

const tokensPath = (siteRoot: string): string =>
	path.join(siteRoot, "05-design-system", "tokens.yaml");

const personaPath = (siteRoot: string): string =>
	path.join(siteRoot, "01-persona", "persona.json");

const parseMarkId = (
	markId: string,
): { shape: ShapeName; accent: AccentName; letter: string } => {
	const [shape, accent, letter] = markId.split(":");
	return { shape: shape as ShapeName, accent: accent as AccentName, letter };
};

/** First letter of persona.business_name, upper-cased (design Q5 5b). */
function letterFor(siteId: string, siteRoot: string): string {
	if (!existsSync(personaPath(siteRoot)))
		throw new RenderNetworkHalt(
			"INPUT_MISSING",
			siteId,
			`required input missing: ${personaPath(siteRoot)}`,
		);
	const persona = JSON.parse(readFileSync(personaPath(siteRoot), "utf8")) as {
		business_name?: unknown;
	};
	const name = persona.business_name;
	if (typeof name !== "string" || name.length === 0)
		throw new RenderNetworkHalt(
			"INPUT_MISSING",
			siteId,
			`persona.business_name missing or empty: ${personaPath(siteRoot)}`,
		);
	return name.slice(0, 1).toUpperCase();
}

interface RecordedMark {
	mark_id: string;
	letter: string;
}

// null when absent, "corrupt" when present but unreadable: a damaged record
// must halt as drift, never be silently re-assigned over.
function readRecordedMark(recordPath: string): RecordedMark | "corrupt" | null {
	if (!existsSync(recordPath)) return null;
	try {
		const record = JSON.parse(readFileSync(recordPath, "utf8")) as {
			mark_id?: unknown;
			letter?: unknown;
		};
		if (typeof record.mark_id === "string" && typeof record.letter === "string")
			return { mark_id: record.mark_id, letter: record.letter };
		return "corrupt";
	} catch {
		return "corrupt";
	}
}

// The resolved renderer for a non-target site: the recorded renderer_version
// or undefined when the build record is absent, unparseable or fieldless —
// recordless sites resolve to RENDERER_VERSION and are package-era.
function readRecordedRendererVersion(siteRoot: string): string | undefined {
	const recordPath = path.join(siteRoot, "07-build", "build-record.json");
	if (!existsSync(recordPath)) return undefined;
	try {
		const record = JSON.parse(readFileSync(recordPath, "utf8")) as {
			renderer_version?: unknown;
		};
		return typeof record.renderer_version === "string"
			? record.renderer_version
			: undefined;
	} catch {
		return undefined;
	}
}

/**
 * The marks this run must produce: every live held site's recorded mark, plus
 * one entry per render target that needs a mark (no record yet or operator
 * reassign). Halts before any write on FAVICON_MARKS_EXHAUSTED or
 * FAVICON_REASSIGN_NOT_TARGET.
 */
export function planFavicons(input: {
	networkId: string;
	config: SatelliteNetworkConfig;
	ledger: NetworkLedger;
	targets: Map<string, string>; // site_id -> resolved renderer version
	favicon_reassign: string[];
}): Map<string, FaviconPlanEntry> {
	const siteRoot = (siteId: string): string =>
		siteArtifactRoot(input.networkId, siteId);
	// The bundle a site is pinned to decides whether its pages link
	// /favicon.png: every frozen bundle from 1.7.0 onward emits the link, so
	// eligibility follows that floor rather than the live renderer version.
	// Catalog favicon planning is pooled-renderer-only: package sites draw
	// their mark from the package and sites resolved at or above
	// PACKAGE_MIN_RENDERER never consume a catalog mark, so held catalog
	// marks they carry stay excluded from the held set.
	const catalogEligible = (siteId: string, version: string): boolean =>
		!hasSitePackage(siteRoot(siteId)) && versionLt(version, PACKAGE_MIN_RENDERER);
	const faviconTargets = new Set(
		[...input.targets.entries()]
			.filter(
				([siteId, version]) =>
					!versionLt(version, FAVICON_MIN_VERSION) &&
					catalogEligible(siteId, version),
			)
			.map(([siteId]) => siteId),
	);
	const archivedIds = new Set(
		input.ledger.sites
			.filter((site) => site.current_state === "archived")
			.map((site) => site.site_id),
	);

	// Live held sites and the marks their records hold.
	const heldMarks = new Set<string>();
	const recordedMark = new Map<string, RecordedMark>();
	const liveIds: string[] = [];
	const corruptIds: string[] = [];
	for (const site of input.config.sites) {
		if (archivedIds.has(site.site_id)) continue;
		liveIds.push(site.site_id);
		if (hasSitePackage(siteRoot(site.site_id))) continue;
		const resolved =
			input.targets.get(site.site_id) ??
			readRecordedRendererVersion(siteRoot(site.site_id)) ??
			RENDERER_VERSION;
		if (!versionLt(resolved, PACKAGE_MIN_RENDERER)) continue;
		const recorded = readRecordedMark(
			faviconRecordPath(siteRoot(site.site_id)),
		);
		if (recorded === "corrupt") {
			corruptIds.push(site.site_id);
		} else if (recorded !== null) {
			recordedMark.set(site.site_id, recorded);
			heldMarks.add(recorded.mark_id);
		}
	}
	if (corruptIds.length > 0)
		throw new RenderNetworkHalt(
			"FAVICON_RECORD_MISMATCH",
			corruptIds[0] ?? null,
			`site(s) ${corruptIds.join(", ")} carry unreadable favicon-assignment.json records`,
		);

	// --favicon-reassign: only a live held site rendered on a bundle at or
	// above the favicon floor and carrying a record is eligible; anything
	// else halts.
	const reassignSet = new Set(input.favicon_reassign);
	for (const siteId of reassignSet) {
		if (
			!liveIds.includes(siteId) ||
			!faviconTargets.has(siteId) ||
			!recordedMark.has(siteId)
		)
			throw new RenderNetworkHalt(
				"FAVICON_REASSIGN_NOT_TARGET",
				siteId,
				`site ${siteId} is not an eligible favicon reassignment target (live config site, render target on renderer ${FAVICON_MIN_VERSION} or newer, recorded mark required)`,
			);
	}

	const plan = new Map<string, FaviconPlanEntry>();
	const blocked: string[] = [];
	const remainingByLetter = new Map<string, number>();
	for (const siteId of liveIds) {
		const isTarget = faviconTargets.has(siteId);
		const isReassign = reassignSet.has(siteId);
		if (!isTarget && !isReassign) continue;
		const recorded = recordedMark.get(siteId);
		if (recorded !== undefined && !isReassign) continue; // keeps its mark
		const letter =
			recorded !== undefined
				? recorded.letter
				: letterFor(siteId, siteRoot(siteId));
		const exclude = isReassign ? (recorded?.mark_id ?? "") : "";
		const pick = markCandidates(letter).find(
			(mark) => !heldMarks.has(mark) && mark !== exclude,
		);
		if (pick === undefined) {
			blocked.push(siteId);
			remainingByLetter.set(letter, 0);
			continue;
		}
		heldMarks.add(pick);
		plan.set(siteId, { siteId, markId: pick, ...parseMarkId(pick) });
	}
	if (blocked.length > 0)
		throw new RenderNetworkHalt(
			"FAVICON_MARKS_EXHAUSTED",
			blocked[0] ?? null,
			`no free favicon mark for site(s) ${blocked.join(", ")} (remaining capacity for their letters: ${[...remainingByLetter.entries()].map(([letter, n]) => `${letter}=${n}`).join(", ")})`,
		);
	return plan;
}

/**
 * Redraw an existing record's recipe before the bundle runs. Identical bytes
 * pass silently; any drift halts FAVICON_RECORD_MISMATCH before the dist
 * moves. Sites with a fresh plan entry skip verification: their record is
 * written at commit. Returns null for non-record sites.
 */
export async function verifyFaviconRecord(input: {
	siteId: string;
	siteRoot: string;
	favicon: FaviconPlanEntry | undefined;
}): Promise<FaviconVerification | null> {
	if (input.favicon !== undefined) return null;
	const recordPath = faviconRecordPath(input.siteRoot);
	if (!existsSync(recordPath)) return null;
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(recordPath, "utf8"));
	} catch (error) {
		throw new RenderNetworkHalt(
			"FAVICON_RECORD_MISMATCH",
			input.siteId,
			`site ${input.siteId} favicon-assignment.json is unparseable: ${(error as Error).message}`,
		);
	}
	if ((parsed as { source?: unknown }).source === "package") {
		const pkgRecord = parsed as PackageFaviconRecord;
		// Package records verify against the package mark and the committed
		// PNG; the renderer rewrites both at commit, so drift only halts on an
		// edited record, a moved mark file or a tampered dist PNG.
		const svgPath = path.join(
			input.siteRoot,
			pkgRecord.mark_svg_path ?? path.join(SITE_PACKAGE_DIR, "mark.svg"),
		);
		const pngPath = path.join(
			input.siteRoot,
			"07-build",
			"dist",
			"favicon.png",
		);
		if (!existsSync(svgPath) || !existsSync(pngPath))
			throw new RenderNetworkHalt(
				"FAVICON_RECORD_MISMATCH",
				input.siteId,
				`site ${input.siteId} package favicon record names files that no longer exist`,
			);
		if (
			sha256Hex(readFileSync(svgPath)) !== pkgRecord.svg_sha256 ||
			sha256Hex(readFileSync(pngPath)) !== pkgRecord.png_sha256 ||
			pkgRecord.png_href !== "/favicon.png"
		)
			throw new RenderNetworkHalt(
				"FAVICON_RECORD_MISMATCH",
				input.siteId,
				`site ${input.siteId} package favicon record no longer matches mark.svg or dist/favicon.png`,
			);
		return { kind: "recorded", png: readFileSync(pngPath) };
	}
	const record = parsed as FaviconRecord;
	const drawInput: FaviconDrawInput = {
		shape: record.shape,
		accent: record.accent,
		letter: record.letter,
		recipe: record.recipe,
	};
	let svg: string;
	let png: Buffer;
	try {
		svg = drawFaviconSvg(drawInput);
		png = await drawFaviconPng(drawInput);
	} catch (error) {
		throw new RenderNetworkHalt(
			"FAVICON_RENDER_FAILED",
			input.siteId,
			`site ${input.siteId} favicon redraw failed: ${(error as Error).message}`,
		);
	}
	if (
		sha256Hex(svg) !== record.svg_sha256 ||
		sha256Hex(png) !== record.png_sha256 ||
		record.png_size !== record.recipe.size ||
		record.png_href !== "/favicon.png"
	)
		throw new RenderNetworkHalt(
			"FAVICON_RECORD_MISMATCH",
			input.siteId,
			`site ${input.siteId} favicon-assignment.json no longer matches a redraw of its recorded recipe`,
		);
	return { kind: "recorded", png };
}

/**
 * Write favicon.png into the dist before treeHash; for a fresh plan entry,
 * build the recipe from the bundle-stamped tokens.yaml and write the record
 * first (record exists even if a later step fails). Returns the public href
 * and PNG sha for the build record inputs.
 */
export async function commitFavicon(input: {
	siteId: string;
	siteRoot: string;
	distDir: string;
	favicon: FaviconPlanEntry | undefined;
	verified: FaviconVerification | null;
}): Promise<FaviconCommitResult | null> {
	const recordPath = faviconRecordPath(input.siteRoot);
	if (input.favicon === undefined) {
		if (!existsSync(recordPath)) return null; // no record: no favicon
		const png = input.verified?.png;
		if (png === undefined)
			throw new RenderNetworkHalt(
				"FAVICON_RENDER_FAILED",
				input.siteId,
				`site ${input.siteId} has a favicon record but no verified bytes to commit`,
			);
		mkdirSync(input.distDir, { recursive: true });
		await writeAtomic(path.join(input.distDir, "favicon.png"), png);
		return { href: "/favicon.png", sha256: sha256Hex(png) };
	}
	const tokens = parseTokensYaml(
		readFileSync(tokensPath(input.siteRoot), "utf8"),
	);
	const palette =
		tokens.schemes[tokens.themeMode === "both" ? "light" : tokens.themeMode];
	const tools = faviconToolVersions();
	const recipe: FaviconRecipe = {
		catalog_version: MARKS_VERSION,
		library_version: MARKS_VERSION,
		size: 96,
		colors: {
			bg: palette.surface.base,
			ink: palette.text.primary,
			accent: palette.brand.accent,
		},
		font_file: ".claude/shared/favicon-marks/fonts/LiberationSans-Bold.ttf",
		font_sha256: faviconFontSha256(),
		sharp_version: tools.sharp,
		libvips_version: tools.libvips,
	};
	const drawInput: FaviconDrawInput = {
		shape: input.favicon.shape,
		accent: input.favicon.accent,
		letter: input.favicon.letter,
		recipe,
	};
	let svg: string;
	let png: Buffer;
	try {
		svg = drawFaviconSvg(drawInput);
		png = await drawFaviconPng(drawInput);
	} catch (error) {
		throw new RenderNetworkHalt(
			"FAVICON_RENDER_FAILED",
			input.siteId,
			`site ${input.siteId} favicon draw failed: ${(error as Error).message}`,
		);
	}
	const record: FaviconRecord = {
		schema_version: "1.0.0",
		site_id: input.siteId,
		source: "catalog",
		shape: input.favicon.shape,
		accent: input.favicon.accent,
		letter: input.favicon.letter,
		mark_id: input.favicon.markId,
		recipe,
		svg_sha256: sha256Hex(svg),
		png_href: "/favicon.png",
		png_sha256: sha256Hex(png),
		png_size: recipe.size,
	};
	await writeJsonAtomic(recordPath, record, ASSIGNMENT_SCHEMA);
	mkdirSync(input.distDir, { recursive: true });
	await writeAtomic(path.join(input.distDir, "favicon.png"), png);
	return { href: "/favicon.png", sha256: sha256Hex(png) };
}

/**
 * The package favicon commit (renderer-package-cutover D7): rasterize
 * <package>/<pkg.mark> to the 96px PNG the renderer's icon link expects,
 * write it into distDir/favicon.png, then write the source:'package' record
 * whose mark_id can never collide with a catalog id. Runs host-side only —
 * sharp never enters the frozen bundle.
 */
export async function commitPackageFavicon(input: {
	siteId: string;
	siteRoot: string;
	distDir: string;
}): Promise<FaviconCommitResult | null> {
	const packageDir = path.join(input.siteRoot, SITE_PACKAGE_DIR);
	const manifestPath = path.join(packageDir, "manifest.json");
	if (!existsSync(manifestPath)) return null;
	let mark: string;
	try {
		mark = parseSitePackage(readFileSync(manifestPath, "utf8")).mark;
	} catch (error) {
		throw new RenderNetworkHalt(
			"SITE_PACKAGE_INVALID",
			input.siteId,
			`site ${input.siteId} site-design manifest: ${(error as Error).message}`,
		);
	}
	const svgPath = path.join(packageDir, mark);
	if (!existsSync(svgPath))
		throw new RenderNetworkHalt(
			"SITE_PACKAGE_INVALID",
			input.siteId,
			`site ${input.siteId} package mark ${mark} declared but missing`,
		);
	const svg = readFileSync(svgPath);
	const svgSha = sha256Hex(svg);
	let png: Buffer;
	try {
		png = await sharp(svg).resize(96, 96).png({ compressionLevel: 9 }).toBuffer();
	} catch (error) {
		throw new RenderNetworkHalt(
			"FAVICON_RENDER_FAILED",
			input.siteId,
			`site ${input.siteId} mark.svg rasterize failed: ${(error as Error).message}`,
		);
	}
	const recordPath = faviconRecordPath(input.siteRoot);
	const record: PackageFaviconRecord = {
		schema_version: "1.0.0",
		site_id: input.siteId,
		source: "package",
		mark_id: "pkg-" + svgSha.slice(0, 16),
		mark_svg_path: SITE_PACKAGE_DIR.split(path.sep).join("/") + "/" + mark,
		svg_sha256: svgSha,
		png_href: "/favicon.png",
		png_sha256: sha256Hex(png),
		png_size: png.length,
	};
	await writeJsonAtomic(recordPath, record, ASSIGNMENT_SCHEMA);
	mkdirSync(input.distDir, { recursive: true });
	await writeAtomic(path.join(input.distDir, "favicon.png"), png);
	return { href: "/favicon.png", sha256: sha256Hex(png) };
}
