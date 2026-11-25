#!/usr/bin/env bun
/**
 * Homepage-directions gate (plan D7).
 *
 * Validates 00-network/homepage-directions.json against the network config
 * and each site's sitemap: set-exact site coverage, a direction and a
 * per-page-kind idea on every site, kinds matching the site's
 * <network_root>/<site_id>/03-ia/sitemap.json page kinds, a declared
 * arrangement per sitemap kind spread across the sites using each kind,
 * distinct normalized directions and per-kind ideas, and a denylist of
 * name/domain tokens a direction or idea may never carry. Coverage is
 * evidence, not a refusal: a valid file prints each axis's and each
 * kind's value counts on stdout.
 *
 * Usage:
 *   bun check-homepage-directions.ts <directions.json> <config.json> <network_root>
 *
 * Exit 0 and print the coverage counts on valid; exit 1 naming each
 * violation on any refusal. Parse errors exit 1 with the offending path.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface DirectionEntry {
	site_id: string;
	direction?: string;
	kinds?: Record<string, string>;
	arrangements?: Record<string, string>;
	lockup?: string;
	pinning?: string;
}

export interface ConfigSite {
	site_id: string;
	business_name_override?: string;
	domain?: { preferred_name?: string };
	persona_angle?: string;
	target_keywords?: string[];
}

export interface DirectionsConfigLike {
	client?: { name?: string; industry?: string; primary_site?: string };
	sites?: ConfigSite[];
	per_site_overrides?: { site_id: string; overrides: { target_keywords?: string[] } }[];
}

export interface ValidatedDirection {
	site_id: string;
	direction: string;
	kinds: Record<string, string>;
	arrangements: Record<string, (typeof ARRANGEMENT_VALUES)[number]>;
	lockup: 'integrated' | 'separate';
	pinning: 'sticky' | 'static';
}

// The spread note the network-plan subroutine carries verbatim;
// check-design-instructions.ts refuses a network-plan.md whose note text
// differs. satellite-spread-copy: coverage stopped refusing — the gate
// prints each axis's value counts and the designer judges variety.
export const DIRECTION_SPREAD_NOTE =
	'the gate prints each axis\'s value counts as coverage evidence; variety across the axes is a design judgment, not a refusal';

export const LOCKUP_VALUES = ['integrated', 'separate'] as const;
export const PINNING_VALUES = ['sticky', 'static'] as const;

// Container arrangements a page kind may declare (kind-arrangement-spread
// 3a); the spread note is held verbatim in network-plan.md and
// check-design-instructions.ts refuses a network-plan.md missing it.
export const ARRANGEMENT_VALUES = ['one-column', 'two-column', 'grid', 'stepped', 'split'] as const;

export const ARRANGEMENT_SPREAD_NOTE =
	'the gate prints each kind\'s arrangement counts across its participating sites as coverage evidence; variety is a design judgment, not a refusal';

export type DirectionsValidation =
	| { valid: true; directions: ValidatedDirection[]; coverage: string[] }
	| { valid: false; violations: string[] };

const normalize = (text: string): string => text.toLowerCase().replace(/\s+/g, ' ').trim();

export function validateHomepageDirections(
	directions: unknown,
	config: DirectionsConfigLike,
	sitemapKindsBySite: Map<string, Set<string>>
): DirectionsValidation {
	const violations: string[] = [];

	if (!Array.isArray(directions)) {
		violations.push('expected an array of {site_id, direction, kinds, lockup, pinning}');
		return { valid: false, violations };
	}
	const entries = directions as DirectionEntry[];
	const configSites = config.sites ?? [];

	const configIds = new Set(configSites.map((site) => site.site_id));
	const directionIds = new Set<string>();
	// A configured site_id seen again adds one violation per extra row
	// (directions-repeat-refusal D1); unconfigured ids keep only their
	// unknown-site line below — "keep one row" is wrong advice for a site
	// that should have no row.
	for (const entry of entries) {
		if (directionIds.has(entry.site_id) && configIds.has(entry.site_id)) {
			violations.push('site ' + entry.site_id + ' is listed more than once; delete the extra row so one complete row remains');
		}
		directionIds.add(entry.site_id);
	}
	for (const id of directionIds) {
		if (!configIds.has(id)) violations.push('direction for unknown site ' + id);
	}
	for (const id of configIds) {
		if (!directionIds.has(id)) violations.push('missing direction for site ' + id);
	}

	const directionTexts: { site_id: string; direction: string }[] = [];
	for (const entry of entries) {
		if (typeof entry.direction !== 'string' || normalize(entry.direction) === '') {
			violations.push('site ' + entry.site_id + ' missing a non-empty direction');
		} else {
			directionTexts.push({ site_id: entry.site_id, direction: entry.direction });
		}
	}

	// Declared variety axes (D1): every entry declares lockup and pinning;
	// the refusal is per-entry for unknown values only.
	for (const entry of entries) {
		if (typeof entry.lockup !== 'string' || !(LOCKUP_VALUES as readonly string[]).includes(entry.lockup)) {
			violations.push(
				'site ' + entry.site_id + ' lockup: ' +
				(entry.lockup === undefined ? 'missing' : 'unknown value ' + JSON.stringify(entry.lockup) + '; expected ' + LOCKUP_VALUES.join('|'))
			);
		}
		if (typeof entry.pinning !== 'string' || !(PINNING_VALUES as readonly string[]).includes(entry.pinning)) {
			violations.push(
				'site ' + entry.site_id + ' pinning: ' +
				(entry.pinning === undefined ? 'missing' : 'unknown value ' + JSON.stringify(entry.pinning) + '; expected ' + PINNING_VALUES.join('|'))
			);
		}
	}

	// Coverage counts (satellite-spread-copy): the spread refusal is gone;
	// each axis's value counts print as evidence for the designer's
	// judgment. Counts cover every declared value, valid or not, so the
	// evidence stands even when an enum violation also fails the file.
	const coverage: string[] = [];
	for (const axis of ['lockup', 'pinning'] as const) {
		const counts = new Map<string, number>();
		for (const entry of entries) {
			const value = entry[axis];
			if (typeof value === 'string') counts.set(value, (counts.get(value) ?? 0) + 1);
		}
		coverage.push(
			'axis ' + axis + ': ' +
			[...counts.entries()].map(([value, count]) => value + '=' + String(count)).join(', ')
		);
	}

	// Each site's idea set must name exactly the page kinds its sitemap uses.
	// Entries naming a site the config does not carry are skipped: nothing to
	// prefetch for them and the unknown-site violation is already recorded.
	const ideaBySiteKind = new Map<string, Map<string, string>>();
	const arrangementBySiteKind = new Map<string, Map<string, string>>();
	for (const entry of entries) {
		if (!configIds.has(entry.site_id)) continue;
		const sitemapKinds = sitemapKindsBySite.get(entry.site_id) ?? new Set<string>();
		const kinds = entry.kinds ?? {};
		const ideas = new Map<string, string>();
		for (const [kind, idea] of Object.entries(kinds)) {
			if (!sitemapKinds.has(kind)) {
				violations.push('site ' + entry.site_id + ' kinds names page kind ' + kind + ' its sitemap does not use');
			}
			if (typeof idea === 'string' && normalize(idea) !== '') ideas.set(kind, idea);
		}
		for (const kind of sitemapKinds) {
			if (!ideas.has(kind)) {
				violations.push('site ' + entry.site_id + ' missing an idea for sitemap page kind ' + kind);
			}
		}
		ideaBySiteKind.set(entry.site_id, ideas);

		// Each site declares one arrangement per sitemap page kind
		// (kind-arrangement-spread 3a): the keys must be exactly the
		// sitemap kinds and every value a member of ARRANGEMENT_VALUES.
		const arrangements = entry.arrangements ?? {};
		const siteArrangements = new Map<string, string>();
		for (const [kind, value] of Object.entries(arrangements)) {
			if (!sitemapKinds.has(kind)) {
				violations.push('site ' + entry.site_id + ' arrangements names page kind ' + kind + ' its sitemap does not use');
			}
			if (typeof value === 'string') siteArrangements.set(kind, value);
		}
		for (const kind of sitemapKinds) {
			const value = arrangements[kind];
			if (value === undefined) {
				violations.push('site ' + entry.site_id + ' arrangements missing a value for sitemap page kind ' + kind);
			} else if (typeof value !== 'string' || !(ARRANGEMENT_VALUES as readonly string[]).includes(value)) {
				violations.push(
					'site ' + entry.site_id + ' arrangements for ' + kind + ': unknown value ' + JSON.stringify(value) +
					'; expected ' + ARRANGEMENT_VALUES.join('|')
				);
			}
		}
		arrangementBySiteKind.set(entry.site_id, siteArrangements);
	}

	// Kind arrangement coverage (satellite-spread-copy): the spread refusal
	// is gone; each kind's arrangement counts across its participating
	// sites print as evidence for the designer's judgment. The denominator
	// is the sites using the kind, not the config count.
	const kindSites = new Map<string, string[]>();
	for (const [siteId, kinds] of sitemapKindsBySite) {
		for (const kind of kinds) {
			const sites = kindSites.get(kind) ?? [];
			sites.push(siteId);
			kindSites.set(kind, sites);
		}
	}
	for (const [kind, sites] of kindSites) {
		const counts = new Map<string, number>();
		for (const siteId of sites) {
			const value = arrangementBySiteKind.get(siteId)?.get(kind);
			if (value !== undefined) counts.set(value, (counts.get(value) ?? 0) + 1);
		}
		coverage.push(
			'kind ' + kind + ' arrangements (' + String(sites.length) + ' sites): ' +
			[...counts.entries()].map(([value, count]) => value + '=' + String(count)).join(', ')
		);
	}

	const normalized = new Map<string, string[]>();
	for (const entry of directionTexts) {
		const key = normalize(entry.direction);
		const sites = normalized.get(key) ?? [];
		sites.push(entry.site_id);
		normalized.set(key, sites);
	}
	for (const [direction, sites] of normalized) {
		if (sites.length > 1) {
			violations.push('duplicate direction ' + JSON.stringify(direction) + ' on sites ' + sites.join(', '));
		}
	}

	// Ideas repeat within a site freely (one kind's idea may cover a sibling's),
	// but two sites may never share an idea for the same page kind.
	const ideaOwners = new Map<string, Map<string, string>>();
	for (const [siteId, ideas] of ideaBySiteKind) {
		for (const [kind, idea] of ideas) {
			const key = normalize(idea);
			const owners = ideaOwners.get(kind) ?? new Map<string, string>();
			const holder = owners.get(key);
			if (holder !== undefined && holder !== siteId) {
				violations.push('duplicate idea ' + JSON.stringify(key) + ' for page kind ' + kind + ' on sites ' + holder + ', ' + siteId);
			}
			owners.set(key, siteId);
			ideaOwners.set(kind, owners);
		}
	}

	// Denylist: every >=2-char token of the client name, the client
	// primary-site hostname, each business_name_override and each preferred
	// domain name; a direction or idea naming one is refused. Subject tokens
	// stay allowed even when a name or domain shares them: network-plan rule 3
	// makes art depict the site's subject, read from client.industry and every
	// site's persona_angle and target_keywords (overrides included), so that
	// vocabulary can never be denied (homepage-art-fits-subject).
	const tokensOf = (sources: string[]): string[] =>
		sources
			.flatMap((source) => source.split(/[^A-Za-z0-9]+/))
			.filter((token) => token.length >= 2)
			.map((token) => token.toLowerCase());
	const tokenSources: string[] = [];
	if (typeof config.client?.name === 'string') tokenSources.push(config.client.name);
	if (typeof config.client?.primary_site === 'string') tokenSources.push(new URL(config.client.primary_site).hostname);
	for (const site of configSites) {
		if (typeof site.business_name_override === 'string') tokenSources.push(site.business_name_override);
		if (typeof site.domain?.preferred_name === 'string') tokenSources.push(site.domain.preferred_name);
	}
	const subjectTokens = new Set(
		tokensOf([
			config.client?.industry ?? '',
			...configSites.flatMap((site) => [site.persona_angle ?? '', ...(site.target_keywords ?? [])]),
			...(config.per_site_overrides ?? []).flatMap((override) => override.overrides.target_keywords ?? []),
		])
	);
	const denylist = new Set(tokensOf(tokenSources).filter((token) => !subjectTokens.has(token)));
	const deny = (text: string, entry: DirectionEntry, label: string): void => {
		for (const token of denylist) {
			if (new RegExp('\\b' + token + '\\b', 'i').test(text)) {
				violations.push('site ' + entry.site_id + ' ' + label + ' carries denied token ' + JSON.stringify(token));
			}
		}
	};
	for (const entry of directionTexts) {
		deny(entry.direction.toLowerCase(), entry, 'direction');
	}
	for (const entry of entries) {
		for (const [kind, idea] of ideaBySiteKind.get(entry.site_id) ?? []) {
			deny(idea.toLowerCase(), entry, 'idea for ' + kind);
		}
	}

	if (violations.length > 0) return { valid: false, violations };
	const validated: ValidatedDirection[] = entries.map((entry) => ({
		site_id: entry.site_id,
		direction: entry.direction as string,
		kinds: Object.fromEntries(ideaBySiteKind.get(entry.site_id) ?? []),
		arrangements: Object.fromEntries(arrangementBySiteKind.get(entry.site_id) ?? []) as ValidatedDirection['arrangements'],
		lockup: entry.lockup as ValidatedDirection['lockup'],
		pinning: entry.pinning as ValidatedDirection['pinning'],
	}));
	return { valid: true, directions: validated, coverage };
}

function refuse(detail: string): never {
	console.error(detail);
	process.exit(1);
}

function parseJson(path: string): unknown {
	try {
		return JSON.parse(readFileSync(path, 'utf8')) as unknown;
	} catch (error) {
		refuse(path + ': ' + (error instanceof Error ? error.message : String(error)));
	}
}

function main(): void {
	const args = process.argv.slice(2);
	if (args.length !== 3) {
		console.error('usage: bun check-homepage-directions.ts <directions.json> <config.json> <network_root>');
		process.exit(2);
	}
	const [directionsPath, configPath, networkRoot] = args;

	const directionsRaw = parseJson(directionsPath);
	const config = parseJson(configPath) as DirectionsConfigLike;

	// Prefetch each config site's sitemap so the validator stays pure I/O-free.
	const sitemapKindsBySite = new Map<string, Set<string>>();
	for (const site of config.sites ?? []) {
		const sitemapPath = join(networkRoot, site.site_id, '03-ia', 'sitemap.json');
		const sitemap = parseJson(sitemapPath) as { pages?: { page_kind?: string }[] };
		sitemapKindsBySite.set(
			site.site_id,
			new Set((sitemap.pages ?? []).map((page) => page.page_kind).filter((kind): kind is string => typeof kind === 'string'))
		);
	}

	const result = validateHomepageDirections(directionsRaw, config, sitemapKindsBySite);
	if (!result.valid) {
		for (const violation of result.violations) {
			console.error(directionsPath + ': ' + violation);
		}
		process.exit(1);
	}
	for (const line of result.coverage) {
		console.log(line);
	}
}

if (import.meta.main) {
	main();
}
