/**
 * Design-profile pool and font manifest for the satellite renderer
 * (design-profiles leaf, brief §1-2, design Q1/Q2). Profiles live in
 * profiles.json at the skill root and freeze into renderers/<v>/ beside
 * modules.json; fonts.json plus fonts/*.woff2 freeze the same way. A profile
 * records one complete visual axis set per id; assertPoolDistinct refuses a
 * pool where two ids share every axis (review-teeth layer 1). Pools are
 * append-only per renderer line: a recorded site profile must still resolve
 * after later entries are added.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ThemeMode } from "../../test-audit-satellite-network/scripts/contrast-core";
import { loadVariantModuleFile, ownModulesPath, VariantAssignmentHalt } from "./variant-assignment";

const SELF_DIR = path.dirname(fileURLToPath(import.meta.url));

function halt(code: string, message: string): never {
	throw new VariantAssignmentHalt(code, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type SurfaceRhythm = "card" | "elevated" | "flat";

export interface ProfileFontRef {
	family: string;
	package: string;
}

export interface DesignProfile {
	id: string;
	fonts: { heading: ProfileFontRef; body: ProfileFontRef };
	typeScale: { baseRem: string; ratio: string };
	lineHeight: string;
	spacingRem: { sm: string; md: string; lg: string; xl: string };
	radiusRem: string;
	border: { style: string; width: string };
	shadow: string;
	surfaceRhythm: SurfaceRhythm;
	section: { padYRem: string };
	card: { padRem: string; borderStyle: string };
	hero: { padYRem: string; align: "left" | "center" };
	themeModes: ThemeMode[];
	/** Manifest faces this profile's fonts resolve to; hydrated at load. */
	fontFaces: FontFace[];
}

export interface FontFace {
	family: string;
	package: string; // '<name>@<version>' provenance
	weight: number;
	file: string; // basename under fonts/
	license: string;
	licenseFile: string;
	subset: string;
	unicodeRange: string;
	sha256: string;
}

/** A face plus the href the emitted stylesheet references. */
export type FontFaceSrc = FontFace & { href: string };

export interface FontsManifest {
	_schema_version: string;
	faces: FontFace[];
}

/**
 * Locate a per-version data file (profiles.json, fonts.json or a fonts/ path):
 * renderers/<version>/<rel> for frozen versions, else <version>/<rel> beside
 * this file's bundle position inside a frozen dir. null when the version has
 * no such file.
 */
export function rendererFileFor(version: string, rel: string): string | null {
	const sourceLayout = path.join(SELF_DIR, "..", "renderers", version, rel);
	if (existsSync(sourceLayout)) return sourceLayout;
	const bundleLayout = path.join(SELF_DIR, "..", version, rel);
	if (existsSync(bundleLayout)) return bundleLayout;
	return null;
}

/** The running renderer's version, resolved the modules.json way. */
export function ownRendererVersion(): string {
	return loadVariantModuleFile(ownModulesPath()).rendererVersion;
}

/**
 * The running version when a modules.json names it, else null: the
 * package-line surface ships no module table in source or bundle, so "the
 * running version's data files live at the skill root" has no referent there.
 */
function ownVersionOrNull(): string | null {
	try {
		return loadVariantModuleFile(ownModulesPath()).rendererVersion;
	} catch (error) {
		if (error instanceof VariantAssignmentHalt) return null;
		throw error;
	}
}

/**
 * Data file for a version: the frozen copy under renderers/<version>/, or the
 * skill-root copy when <version> is the renderer actually running (unfrozen
 * or source layout). null otherwise — a version that never carried the file
 * resolves to nothing rather than borrowing the running pool.
 */
export function versionedFileFor(version: string, rel: string): string | null {
	const frozen = rendererFileFor(version, rel);
	if (frozen !== null) return frozen;
	if (version === ownVersionOrNull()) {
		const sourceFile = path.join(SELF_DIR, "..", rel);
		if (existsSync(sourceFile)) return sourceFile;
	}
	return null;
}

/** The pool's visual axes as a comparable tuple; id and themeModes excluded. */
function visualAxes(profile: DesignProfile): string {
	return JSON.stringify({
		fonts: profile.fonts,
		typeScale: profile.typeScale,
		lineHeight: profile.lineHeight,
		spacingRem: profile.spacingRem,
		radiusRem: profile.radiusRem,
		border: profile.border,
		shadow: profile.shadow,
		surfaceRhythm: profile.surfaceRhythm,
		section: profile.section,
		card: profile.card,
		hero: profile.hero,
	});
}

/**
 * Layer-1 pool check: halts PROFILE_POOL_DUPLICATE when two ids match on
 * every visual axis — modes are declared support, not an axis of difference.
 */
export function assertPoolDistinct(pool: readonly DesignProfile[]): void {
	const seen = new Map<string, string>();
	for (const profile of pool) {
		const axes = visualAxes(profile);
		const other = seen.get(axes);
		if (other !== undefined) {
			halt(
				"PROFILE_POOL_DUPLICATE",
				"profiles " + other + " and " + profile.id + " match on every visual axis",
			);
		}
		seen.set(axes, profile.id);
	}
}

const REQUIRED_AXIS_KEYS = [
	"fonts",
	"typeScale",
	"lineHeight",
	"spacingRem",
	"radiusRem",
	"border",
	"shadow",
	"surfaceRhythm",
	"section",
	"card",
	"hero",
	"themeModes",
] as const;

function parseProfile(value: unknown, label: string): DesignProfile {
	if (!isRecord(value)) halt("PROFILES_MALFORMED", label + " is not an object");
	if (typeof value.id !== "string" || value.id.length === 0) {
		halt("PROFILES_MALFORMED", label + " missing id");
	}
	for (const key of REQUIRED_AXIS_KEYS) {
		if (value[key] === undefined) halt("PROFILES_MALFORMED", label + " missing axis " + key);
	}
	const modes = value.themeModes;
	if (
		!Array.isArray(modes) ||
		modes.length === 0 ||
		modes.some((mode) => mode !== "light" && mode !== "dark" && mode !== "both")
	) {
		halt("PROFILES_MALFORMED", label + " themeModes must be a non-empty list of light|dark|both");
	}
	return value as unknown as DesignProfile;
}

/**
 * The profile pool for a renderer version: the frozen renderers/<v>/
 * profiles.json, or the skill-root pool when <v> is the running version. A
 * version with no pool file returns []. Loaded pools are checked distinct.
 */
export function loadProfilePool(version?: string): DesignProfile[] {
	const rel = "profiles.json";
	const ownVersion = ownVersionOrNull();
	const filePath =
		version === undefined ? (ownVersion === null ? null : versionedFileFor(ownVersion, rel)) : versionedFileFor(version, rel);
	if (filePath === null) return [];
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(filePath, "utf8"));
	} catch (error) {
		halt("PROFILES_MALFORMED", filePath + ": " + (error as Error).message);
	}
	if (!isRecord(parsed) || !Array.isArray(parsed.profiles)) {
		halt("PROFILES_MALFORMED", filePath + " missing profiles array");
	}
	const pool = parsed.profiles.map((entry, index) =>
		parseProfile(entry, filePath + " profiles[" + String(index) + "]"),
	);
	const ids = new Set<string>();
	for (const profile of pool) {
		if (ids.has(profile.id)) halt("PROFILES_MALFORMED", "duplicate profile id " + profile.id);
		ids.add(profile.id);
	}
	assertPoolDistinct(pool);
	// Hydrate the manifest faces each profile's fonts resolve to so callers
	// never re-derive the mapping (loaded pools are self-describing).
	for (const profile of pool) {
		profile.fontFaces = fontFacesFor(profile, version ?? ownVersion ?? undefined);
	}
	return pool;
}

/** One profile by id, or VARIANT_PROFILE_UNKNOWN naming version and id. */
export function profileById(version: string, id: string): DesignProfile {
	const found = loadProfilePool(version).find((profile) => profile.id === id);
	if (found === undefined) {
		halt(
			"VARIANT_PROFILE_UNKNOWN",
			"profile " + id + " is unknown to renderer " + version,
		);
	}
	return found;
}

/** fonts.json for a version; empty manifest when the version carries none. */
export function loadFontsManifest(version?: string): FontsManifest {
	const rel = "fonts.json";
	const ownVersion = ownVersionOrNull();
	const filePath =
		version === undefined ? (ownVersion === null ? null : versionedFileFor(ownVersion, rel)) : versionedFileFor(version, rel);
	if (filePath === null) return { _schema_version: "1.0.0", faces: [] };
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(filePath, "utf8"));
	} catch (error) {
		halt("FONTS_MANIFEST_MALFORMED", filePath + ": " + (error as Error).message);
	}
	if (!isRecord(parsed) || !Array.isArray(parsed.faces)) {
		halt("FONTS_MANIFEST_MALFORMED", filePath + " missing faces array");
	}
	return parsed as unknown as FontsManifest;
}

/** The woff2 faces a profile uses (regular + bold per family). */
export function fontFacesFor(profile: DesignProfile, version?: string): FontFace[] {
	const v = version ?? ownVersionOrNull();
	const manifest = v === null ? { _schema_version: "1.0.0", faces: [] } : loadFontsManifest(v);
	const families = new Set([profile.fonts.heading.family, profile.fonts.body.family]);
	const faces = manifest.faces.filter((face) => families.has(face.family));
	if (faces.length === 0 && manifest.faces.length > 0) {
		halt(
			"FONTS_MANIFEST_MALFORMED",
			"fonts.json has no faces for profile " + profile.id + " families " + [...families].join(","),
		);
	}
	return faces;
}

/** Directory holding a version's woff2 files: renderers/<v>/fonts/ or fonts/. */
export function fontsDirFor(version?: string): string | null {
	const v = version ?? ownVersionOrNull();
	if (v === null) return null;
	const frozen = rendererFileFor(v, "fonts");
	if (frozen !== null) return frozen;
	const sourceDir = path.join(SELF_DIR, "..", "fonts");
	return existsSync(sourceDir) ? sourceDir : null;
}

export interface HeaderMeasurements {
	_schema_version: string;
	// [profileId][phone|desktop] -> behaviour|variant key -> rem offset string.
	profiles: Record<string, Record<"phone" | "desktop", Record<string, string>>>;
}

/** header-measurements.json for a version; empty when the file is absent. */
export function loadHeaderMeasurements(version?: string): HeaderMeasurements {
	const rel = "header-measurements.json";
	const ownVersion = ownVersionOrNull();
	const filePath =
		version === undefined ? (ownVersion === null ? null : versionedFileFor(ownVersion, rel)) : versionedFileFor(version, rel);
	if (filePath === null) return { _schema_version: "1.0.0", profiles: {} };
	try {
		return JSON.parse(readFileSync(filePath, "utf8")) as HeaderMeasurements;
	} catch (error) {
		halt("HEADER_MEASUREMENTS_MALFORMED", filePath + ": " + (error as Error).message);
	}
}
