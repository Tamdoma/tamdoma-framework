#!/usr/bin/env bun
/**
 * Homepage-directions gate (plan D7).
 *
 * Validates 00-network/homepage-directions.json against the network config:
 * set-exact site coverage, distinct normalized directions, and a denylist of
 * name/domain tokens a direction may never carry.
 *
 * Usage:
 *   bun check-homepage-directions.ts <directions.json> <config.json>
 *
 * Exit 0 silently on valid; exit 1 naming the failing site and rule on any
 * refusal. Parse errors exit 1 with the offending path.
 */

import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
if (args.length !== 2) {
	console.error('usage: bun check-homepage-directions.ts <directions.json> <config.json>');
	process.exit(2);
}
const [directionsPath, configPath] = args;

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

interface DirectionEntry {
	site_id: string;
	direction: string;
}

interface ConfigSite {
	site_id: string;
	business_name_override?: string;
	domain?: { preferred_name?: string };
}

const directionsRaw = parseJson(directionsPath);
const config = parseJson(configPath) as { client?: { name?: string; industry?: string; primary_site?: string }; sites?: ConfigSite[] };
if (!Array.isArray(directionsRaw)) {
	refuse(directionsPath + ': expected an array of {site_id, direction}');
}
const directions = directionsRaw as DirectionEntry[];
const configSites = config.sites ?? [];

const configIds = new Set(configSites.map((site) => site.site_id));
const directionIds = new Set(directions.map((entry) => entry.site_id));
for (const id of directionIds) {
	if (!configIds.has(id)) refuse(directionsPath + ': direction for unknown site ' + id);
}
for (const id of configIds) {
	if (!directionIds.has(id)) refuse(directionsPath + ': missing direction for site ' + id);
}

const normalized = new Map<string, string[]>();
for (const entry of directions) {
	const key = entry.direction.toLowerCase().replace(/\s+/g, ' ').trim();
	const sites = normalized.get(key) ?? [];
	sites.push(entry.site_id);
	normalized.set(key, sites);
}
for (const [direction, sites] of normalized) {
	if (sites.length > 1) {
		refuse(directionsPath + ': duplicate direction ' + JSON.stringify(direction) + ' on sites ' + sites.join(', '));
	}
}

// Denylist: every >=2-char token of the client name, the client
// primary-site hostname, each business_name_override and each preferred
// domain name; a direction naming one is refused because directions must
// derive from the industry only. Industry tokens the client name shares
// stay allowed — the criterion requires industry-derived ideas, so the
// industry's own vocabulary can never be denied (review-A F4).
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
for (const entry of directions) {
	const text = entry.direction.toLowerCase();
	for (const token of denylist) {
		if (new RegExp('\\b' + token + '\\b', 'i').test(text)) {
			refuse(directionsPath + ': site ' + entry.site_id + ' direction carries denied token ' + JSON.stringify(token));
		}
	}
}
