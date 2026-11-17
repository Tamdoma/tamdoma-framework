// network-design-draw: the single rule definition for the per-site design
// constraint. One site draws a deterministic constraint from (network_id,
// site_id, rule version): a 4-family heading shortlist, a 4-family body
// shortlist and an accent hue interval (centre ±15°, wrapping at 360°) with
// a 35% HSL saturation floor. Each axis uses its own hash domain and each
// site draws alone, so adding, removing or reordering other sites never
// changes a site's draw.
//
// Fonts come from font-catalog.json, a committed Fontsource snapshot
// (capture-font-catalog.ts): Google families, licence OFL-1.1 or Apache-2.0
// (the same set fetch-font.ts accepts), latin subset, weights 400 and 700.
// A new snapshot is a new rule version, so RULE_VERSION is bumped by hand
// beside every re-capture.
//
// The writer-facing rule text and its override clause are authored once here
// (DIRECTION_SPREAD_NOTE precedent): the site-design, site-design-repair and
// network-plan subroutines carry them verbatim and check-design-instructions
// refuses a subroutine whose text differs.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { SitePackage } from './site-design';
import { SitePackageViolation } from './site-design';

export const RULE_VERSION = '1';
export const ACCENT_HUE_HALFWIDTH = 15;
export const ACCENT_SATURATION_MIN = 35;
export const SHORTLIST_SIZE = 4;
const HEADING_CATEGORIES = ['serif', 'sans-serif', 'display'] as const;
const BODY_CATEGORIES = ['serif', 'sans-serif'] as const;
const FONT_ROLES = ['heading', 'body'] as const;
type FontRole = (typeof FONT_ROLES)[number];

export const SITE_DESIGN_CONSTRAINT_RULE =
	'Every site carries a drawn design constraint resolved from its network_id and site_id: the heading and body font families are picked from the spec\'s 4-family role shortlists and brand.accent/brand.accentHover in every palette scheme keep their hue inside the drawn interval (hue_centre ± hue_halfwidth degrees, wrapping at 360°) with HSL saturation at or above saturation_min%.';

export const SITE_DESIGN_CONSTRAINT_OVERRIDE =
	'The resolved constraint overrides conflicting font or colour wording in an existing direction or kind idea.';

export class SiteDesignCatalogError extends Error {
	constructor(detail: string) {
		super('SITE_DESIGN_CATALOG: ' + detail);
		this.name = 'SiteDesignCatalogError';
	}
}

export interface FontCatalogFamily {
	id: string;
	family: string;
	category: string;
	license: string;
}

export interface FontCatalog {
	captured_at: string;
	source: string;
	filter: string;
	families: FontCatalogFamily[];
}

export interface ConstraintFontEntry {
	id: string;
	family: string;
}

export interface SiteDesignConstraint {
	rule_version: string;
	heading: string[];
	body: string[];
	accent: { hue_centre: number; hue_halfwidth: number; saturation_min: number };
}

export interface ConstraintSpec {
	rule_version: string;
	heading: ConstraintFontEntry[];
	body: ConstraintFontEntry[];
	accent: { hue_centre: number; hue_halfwidth: number; saturation_min: number };
}

const CATALOG_PATH = join(import.meta.dir, 'font-catalog.json');
let cached: FontCatalog | null = null;

export function loadFontCatalog(): FontCatalog {
	if (cached === null) {
		cached = JSON.parse(readFileSync(CATALOG_PATH, 'utf8')) as FontCatalog;
	}
	return cached;
}

const digestInt = (parts: string): bigint =>
	BigInt('0x' + createHash('sha256').update(parts).digest('hex'));

const draw = (networkId: string, siteId: string, domain: string, i: number): bigint =>
	digestInt(RULE_VERSION + ':' + networkId + ':' + siteId + ':' + domain + ':' + String(i));

function shortlist(
	pool: FontCatalogFamily[],
	domain: FontRole,
	networkId: string,
	siteId: string,
): string[] {
	if (pool.length < SHORTLIST_SIZE) {
		throw new SiteDesignCatalogError(
			domain + ' pool holds ' + String(pool.length) + ' families; a shortlist needs ' + String(SHORTLIST_SIZE),
		);
	}
	const picked: string[] = [];
	for (let i = 0; picked.length < SHORTLIST_SIZE; i += 1) {
		const index = Number(draw(networkId, siteId, domain, i) % BigInt(pool.length));
		if (!picked.includes(pool[index].id)) picked.push(pool[index].id);
	}
	return picked;
}

export function drawSiteConstraint(
	networkId: string,
	siteId: string,
	opts?: { catalog?: FontCatalog },
): SiteDesignConstraint {
	const catalog = opts?.catalog ?? loadFontCatalog();
	const headingPool = catalog.families.filter((entry) =>
		(HEADING_CATEGORIES as readonly string[]).includes(entry.category));
	const bodyPool = catalog.families.filter((entry) =>
		(BODY_CATEGORIES as readonly string[]).includes(entry.category));
	return {
		rule_version: RULE_VERSION,
		heading: shortlist(headingPool, 'heading', networkId, siteId),
		body: shortlist(bodyPool, 'body', networkId, siteId),
		accent: {
			hue_centre: Number(draw(networkId, siteId, 'accent', 0) % 360n),
			hue_halfwidth: ACCENT_HUE_HALFWIDTH,
			saturation_min: ACCENT_SATURATION_MIN,
		},
	};
}

// The spec carries ids (fetch-font's <family_id> argument) beside display
// names (the manifest fonts[].family field), both from the same draw.
export function constraintSpec(
	constraint: SiteDesignConstraint,
	opts?: { catalog?: FontCatalog },
): ConstraintSpec {
	const catalog = opts?.catalog ?? loadFontCatalog();
	const familyOf = (id: string): ConstraintFontEntry => ({
		id,
		family: catalog.families.find((entry) => entry.id === id)?.family ?? id,
	});
	return {
		rule_version: constraint.rule_version,
		heading: constraint.heading.map(familyOf),
		body: constraint.body.map(familyOf),
		accent: constraint.accent,
	};
}

// Interval membership on the 0–359 hue circle: a value is inside when the
// circular distance to the centre does not exceed the halfwidth.
export function hueInInterval(hue: number, centre: number, halfwidth: number): boolean {
	const distance = Math.abs(((hue - centre) % 360 + 360) % 360);
	return Math.min(distance, 360 - distance) <= halfwidth;
}

export function hslOfHex(hex: string): { h: number; s: number; l: number } {
	const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
	const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
	const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const l = (max + min) / 2;
	if (max === min) return { h: 0, s: 0, l };
	const d = max - min;
	const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
	const h = max === r
		? ((g - b) / d + (g < b ? 6 : 0))
		: max === g
			? (b - r) / d + 2
			: (r - g) / d + 4;
	return { h: h * 60, s, l };
}

const HEX = /^#[0-9a-fA-F]{6}$/;

const detail = (siteId: string, expected: string, actual: string): string =>
	'site ' + siteId + ': expected ' + expected + ', actual ' + actual + ', rerun site-design';

/**
 * network_id for a site root's save check: network.json at the artifact
 * root when present (fixture layout), else the artifact root's directory
 * name — production roots are <networkArtifactRoot>/<site_id>. A present
 * but unreadable or mis-shaped network.json is a violation, never a silent
 * fallback: a fallback would let a corrupt file re-key the site.
 */
export function resolveNetworkId(
	artifactRoot: string,
	siteId: string,
): { networkId: string } | { violation: SitePackageViolation } {
	const networkJson = join(artifactRoot, 'network.json');
	if (!existsSync(networkJson)) {
		return { networkId: basename(artifactRoot) };
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(networkJson, 'utf8'));
	} catch (error) {
		return {
			violation: new SitePackageViolation(
				'SITE_PACKAGE_CONSTRAINT_IDENTITY',
				'site ' + siteId + ': ' + networkJson + ' unreadable: '
					+ (error instanceof Error ? error.message : String(error)),
			),
		};
	}
	const id = (parsed as { network_id?: unknown }).network_id;
	if (typeof id !== 'string' || id === '') {
		return {
			violation: new SitePackageViolation(
				'SITE_PACKAGE_CONSTRAINT_IDENTITY',
				'site ' + siteId + ': ' + networkJson + ' carries no network_id string',
			),
		};
	}
	return { networkId: id };
}

/**
 * The constraint check the save pass runs (criterion 4). Role shape first —
 * an empty fonts, a missing heading or body role, an unsupported role, or a
 * role with no font face — then role shortlist membership, then accent
 * hue/saturation across every declared scheme. Every violation names the
 * site, the expected value, the actual value and the unit to rerun.
 */
export function checkPackageConstraint(
	pkg: SitePackage,
	constraint: SiteDesignConstraint,
	siteId: string,
	catalog?: FontCatalog,
): SitePackageViolation[] {
	const violations: SitePackageViolation[] = [];
	const push = (rule: string, message: string): void => {
		violations.push(new SitePackageViolation(rule, message));
	};
	const shortlistFamilies = (ids: string[]): string[] => {
		const cat = catalog ?? loadFontCatalog();
		return ids.map((id) => cat.families.find((entry) => entry.id === id)?.family ?? id);
	};

	// Role shape: exactly the roles heading and body, each carrying at least
	// one declared font face. A fonts array that is empty, substitutes one
	// role for the other, or adds an unsupported role refuses here before
	// membership is judged.
	const roles = pkg.fonts.map((font) => font.role);
	const heading = pkg.fonts.filter((font) => font.role === 'heading');
	const body = pkg.fonts.filter((font) => font.role === 'body');
	const unsupported = [...new Set(roles.filter((role) => !(FONT_ROLES as readonly string[]).includes(role)))];
	if (pkg.fonts.length === 0) {
		push('SITE_PACKAGE_FONT_ROLE', detail(siteId, 'fonts with roles heading and body', 'empty fonts'));
	} else {
		if (heading.length === 0) {
			push('SITE_PACKAGE_FONT_ROLE', detail(siteId, 'a heading role', 'roles ' + JSON.stringify(roles)));
		}
		if (body.length === 0) {
			push('SITE_PACKAGE_FONT_ROLE', detail(siteId, 'a body role', 'roles ' + JSON.stringify(roles)));
		}
		if (unsupported.length > 0) {
			push('SITE_PACKAGE_FONT_ROLE', detail(siteId, 'roles heading and body only', 'unsupported role ' + unsupported.join(', ')));
		}
		for (const font of pkg.fonts) {
			if ((FONT_ROLES as readonly string[]).includes(font.role) && font.files.length === 0) {
				push('SITE_PACKAGE_FONT_ROLE', detail(siteId, 'role ' + font.role + ' with at least one font face', 'role ' + font.role + ' declares no faces'));
			}
		}
	}

	// Membership: the manifest family is the Fontsource display name; the
	// shortlist's ids resolve to display names through the same catalog.
	if (heading.length > 0) {
		const allowed = shortlistFamilies(constraint.heading);
		for (const font of heading) {
			if (!allowed.includes(font.family)) {
				push('SITE_PACKAGE_FONT_CONSTRAINT', detail(siteId, 'heading family one of ' + allowed.join(', '), font.family));
			}
		}
	}
	if (body.length > 0) {
		const allowed = shortlistFamilies(constraint.body);
		for (const font of body) {
			if (!allowed.includes(font.family)) {
				push('SITE_PACKAGE_FONT_CONSTRAINT', detail(siteId, 'body family one of ' + allowed.join(', '), font.family));
			}
		}
	}

	const { hue_centre, hue_halfwidth, saturation_min } = constraint.accent;
	for (const [scheme, row] of Object.entries(pkg.palette)) {
		const brand = (row as { brand?: unknown }).brand;
		if (brand === null || typeof brand !== 'object') continue;
		for (const key of ['accent', 'accentHover'] as const) {
			const hex = (brand as Record<string, unknown>)[key];
			if (typeof hex !== 'string' || !HEX.test(hex)) continue;
			const { h, s } = hslOfHex(hex);
			if (!hueInInterval(h, hue_centre, hue_halfwidth)) {
				push('SITE_PACKAGE_ACCENT_CONSTRAINT', detail(
					siteId,
					scheme + '.brand.' + key + ' hue inside ' + String((hue_centre - hue_halfwidth + 360) % 360) + '°–' + String((hue_centre + hue_halfwidth) % 360) + '° (wrap-aware)',
					hex + ' hue ' + String(Math.round(h)) + '°',
				));
			} else if (s * 100 < saturation_min) {
				push('SITE_PACKAGE_ACCENT_CONSTRAINT', detail(
					siteId,
					scheme + '.brand.' + key + ' HSL saturation ≥ ' + String(saturation_min) + '%',
					hex + ' saturation ' + String(Math.round(s * 100)) + '%',
				));
			}
		}
	}
	return violations;
}
