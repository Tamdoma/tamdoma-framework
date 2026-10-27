#!/usr/bin/env bun
/**
 * Homepage-directions gate (plan D7).
 *
 * Validates 00-network/homepage-directions.json against the network config
 * and each site's sitemap: set-exact site coverage, a direction and a
 * per-page-kind idea on every site, kinds matching the site's
 * <network_root>/<site_id>/03-ia/sitemap.json page kinds, distinct
 * normalized directions and per-kind ideas, and a denylist of name/domain
 * tokens a direction or idea may never carry.
 *
 * Usage:
 *   bun check-homepage-directions.ts <directions.json> <config.json> <network_root>
 *
 * Exit 0 silently on valid; exit 1 naming each violation on any refusal.
 * Parse errors exit 1 with the offending path.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface DirectionEntry {
	site_id: string;
	direction?: string;
	kinds?: Record<string, string>;
}

export interface ConfigSite {
	site_id: string;
	business_name_override?: string;
	domain?: { preferred_name?: string };
}

export interface DirectionsConfigLike {
	client?: { name?: string; industry?: string; primary_site?: string };
	sites?: ConfigSite[];
}

export interface ValidatedDirection {
	site_id: string;
	direction: string;
	kinds: Record<string, string>;
}

export type DirectionsValidation =
	| { valid: true; directions: ValidatedDirection[] }
	| { valid: false; violations: string[] };

const normalize = (text: string): string => text.toLowerCase().replace(/\s+/g, ' ').trim();

export function validateHomepageDirections(
	directions: unknown,
	config: DirectionsConfigLike,
	sitemapKindsBySite: Map<string, Set<string>>
): DirectionsValidation {
	const violations: string[] = [];

	if (!Array.isArray(directions)) {
		violations.push('expected an array of {site_id, direction, kinds}');
		return { valid: false, violations };
	}
	const entries = directions as DirectionEntry[];
	const configSites = config.sites ?? [];

	const configIds = new Set(configSites.map((site) => site.site_id));
	const directionIds = new Set(entries.map((entry) => entry.site_id));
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

	// Each site's idea set must name exactly the page kinds its sitemap uses.
	// Entries naming a site the config does not carry are skipped: nothing to
	// prefetch for them and the unknown-site violation is already recorded.
	const ideaBySiteKind = new Map<string, Map<string, string>>();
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
	// domain name; a direction or idea naming one is refused because directions
	// must derive from the industry only. Industry tokens the client name
	// shares stay allowed — the criterion requires industry-derived ideas, so
	// the industry's own vocabulary can never be denied (review-A F4).
	const tokenSources: string[] = [];
	if (typeof config.client?.name === 'string') tokenSources.push(config.client.name);
	if (typeof config.client?.primary_site === 'string') tokenSources.push(new URL(config.client.primary_site).hostname);
	for (const site of configSites) {
		if (typeof site.business_name_override === 'string') tokenSources.push(site.business_name_override);
		if (typeof site.domain?.preferred_name === 'string') tokenSources.push(site.domain.preferred_name);
	}
	const industryTokens = new Set(
		(typeof config.client?.industry === 'string' ? config.client.industry : '')
			.split(/[^A-Za-z0-9]+/)
			.filter((token) => token.length >= 2)
			.map((token) => token.toLowerCase())
	);
	const denylist = new Set(
		tokenSources
			.flatMap((source) => source.split(/[^A-Za-z0-9]+/))
			.filter((token) => token.length >= 2)
			.map((token) => token.toLowerCase())
			.filter((token) => !industryTokens.has(token))
	);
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
	}));
	return { valid: true, directions: validated };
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
}

if (import.meta.main) {
	main();
}
