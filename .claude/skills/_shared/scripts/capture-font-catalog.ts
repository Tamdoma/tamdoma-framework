#!/usr/bin/env bun
/**
 * Font catalog capture (network-design-draw): one GET of
 * https://api.fontsource.org/v1/fonts filtered to Google families with
 * licence OFL-1.1 or Apache-2.0 (the same set fetch-font.ts accepts),
 * 'latin' in subsets, and weights 400 and 700 present; writes the id-sorted
 * result to _shared/libraries/font-catalog.json with its capture date and
 * source URL. A re-capture is a new rule version: bump RULE_VERSION in
 * _shared/libraries/site-design-constraint.ts beside it.
 *
 * Usage: bun capture-font-catalog.ts
 */

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SOURCE = 'https://api.fontsource.org/v1/fonts';
const OUT = join(import.meta.dir, '..', 'libraries', 'font-catalog.json');
const OPEN_LICENCES = new Set(['OFL-1.1', 'Apache-2.0']);
const FILTER = 'type google; license OFL-1.1|Apache-2.0; latin subset; weights 400 and 700';

interface FontsourceRow {
	id: string;
	family: string;
	subsets: string[];
	weights: number[];
	category: string;
	license: string;
	type: string;
}

async function fetchJson(url: string): Promise<unknown> {
	for (let attempt = 0; attempt < 2; attempt += 1) {
		const response = await fetch(url);
		if (response.ok) return response.json();
		const body = await response.text();
		if (attempt === 0) {
			console.error('warning: ' + url + ' returned ' + response.status + ', retrying once');
			continue;
		}
		throw new Error('fontsource ' + url + ': status ' + response.status + ': ' + body);
	}
	throw new Error('unreachable');
}

const rows = (await fetchJson(SOURCE)) as FontsourceRow[];
const families = rows
	.filter((row) =>
		row.type === 'google'
		&& OPEN_LICENCES.has(row.license)
		&& row.subsets.includes('latin')
		&& row.weights.includes(400)
		&& row.weights.includes(700))
	.map((row) => ({ id: row.id, family: row.family, category: row.category, license: row.license }))
	.sort((a, b) => a.id.localeCompare(b.id));

writeFileSync(OUT, JSON.stringify({
	captured_at: new Date().toISOString().slice(0, 10),
	source: SOURCE,
	filter: FILTER,
	families,
}, null, 1) + '\n');
process.stdout.write(String(families.length) + ' families -> ' + OUT + '\n');
