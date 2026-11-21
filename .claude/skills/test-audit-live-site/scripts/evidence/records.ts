// Record, route and office-service rows: business records named by
// inputs.json, and the route/office-service data copied through plan.json.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load as loadYaml } from 'js-yaml';
import { dedupeRows, type EvidenceRow, type RowValue, type RunData, slug } from './load';

// The compare set from the brief; fields a record never holds are "no record".
const RECORD_FIELDS = ['phone', 'address', 'postcode', 'hours', 'website', 'categories', 'payment'] as const;
type RecordField = (typeof RECORD_FIELDS)[number];

// `## Facts` bullets of `locations/<office>/info.md`, `- Label: value (source: ...)`
// -> {label -> value}; the source note stays out of the copied value.
function factBullets(infoFile: string): Map<string, string> {
	const facts = new Map<string, string>();
	if (!existsSync(infoFile)) return facts;
	let inFacts = false;
	for (const line of readFileSync(infoFile, 'utf8').split('\n')) {
		if (/^##\s+Facts/.test(line)) {
			inFacts = true;
			continue;
		}
		if (inFacts && /^##\s/.test(line)) break;
		if (!inFacts) continue;
		const match = /^-\s+([^:]+):\s*(.+)$/.exec(line.trim());
		if (match === null) continue;
		const value = match[2]!.replace(/\s*\(source:[^)]*\)\s*$/, '').trim();
		facts.set(match[1]!.trim(), value);
	}
	return facts;
}

function zipFromAddress(address: string | undefined): string | null {
	if (address === undefined) return null;
	const zips = address.match(/\b\d{5}\b/g);
	return zips === null ? null : zips[zips.length - 1]!;
}

interface GbpOffice {
	name: string;
	place_id: string;
	phone?: string;
	primary_category?: string;
	secondary_categories?: string[];
}

function gbpOffices(business: string): Map<string, GbpOffice> {
	const file = join(business, 'facts', 'gbp-profiles.yaml');
	if (!existsSync(file)) return new Map();
	const yaml = loadYaml(readFileSync(file, 'utf8')) as { offices?: GbpOffice[] };
	return new Map((yaml.offices ?? []).map((office) => [office.name, office]));
}

interface RecordSource {
	value: RowValue;
	path: string;
}

function recordSources(field: RecordField, office: string, facts: Map<string, string>, gbp: GbpOffice | undefined): RecordSource[] {
	const infoPath = `locations/${office}/info.md`;
	const bullet = (label: string): RecordSource[] => {
		const value = facts.get(label);
		return value === undefined ? [] : [{ value, path: infoPath }];
	};
	switch (field) {
		case 'phone': {
			const rows = bullet('Phone');
			if (gbp?.phone !== undefined) rows.push({ value: gbp.phone, path: 'facts/gbp-profiles.yaml' });
			return rows;
		}
		case 'address':
			return bullet('Address');
		case 'postcode': {
			const rows = bullet('Postcode');
			if (rows.length > 0) return rows;
			const zip = zipFromAddress(facts.get('Address'));
			return zip === null ? [] : [{ value: zip, path: infoPath }];
		}
		case 'hours':
			return bullet('Hours');
		case 'website':
			return bullet('Website');
		case 'categories': {
			if (gbp === undefined) return [];
			const values = [gbp.primary_category, ...(gbp.secondary_categories ?? [])].filter(
				(value): value is string => typeof value === 'string',
			);
			return values.length === 0 ? [] : [{ value: values, path: 'facts/gbp-profiles.yaml' }];
		}
		case 'payment':
			return bullet('Payment');
	}
}

export function recordRows(run: RunData): EvidenceRow[] {
	const business = run.inputs.business;
	const gbp = gbpOffices(business);
	const rows: EvidenceRow[] = [];
	for (const office of run.plan.offices.map((office) => office.office)) {
		const facts = factBullets(join(business, 'locations', office, 'info.md'));
		for (const field of RECORD_FIELDS) {
			const sources = recordSources(field, office, facts, gbp.get(office));
			if (sources.length === 0) {
				rows.push({
					id: `record/${office}/${field}`,
					kind: 'record',
					office,
					field,
					value: 'no record',
					record_path: null,
				});
				continue;
			}
			for (const source of sources) {
				const suffix = source.path === `locations/${office}/info.md` ? '' : `/${slug(source.path)}`;
				rows.push({
					id: `record/${office}/${field}${suffix}`,
					kind: 'record',
					office,
					field,
					value: source.value,
					record_path: source.path,
				});
			}
		}
	}
	return rows;
}

export function officeServiceRows(run: RunData): EvidenceRow[] {
	return run.plan.service_rows.map((row) => ({
		id: `office-service/${row.office}/${row.service}`,
		kind: 'office-service',
		office: row.office,
		service: row.service,
		head_term: row.head_term,
		volume: row.volume,
	}));
}

export function routeRows(run: RunData): EvidenceRow[] {
	return run.plan.routes.map((route) => {
		const row: EvidenceRow = {
			id: `route/${route.route === '/' ? 'index' : slug(route.route)}`,
			kind: 'route',
			route: route.route,
			keyword: route.keyword,
			services: route.services,
			office: route.office,
			status: route.status,
		};
		if (route.office !== null) {
			row.office_service_ids = route.services.map((service) => `office-service/${route.office}/${service}`);
		}
		return row;
	});
}

export function recordEvidenceRows(run: RunData): EvidenceRow[] {
	return dedupeRows([...recordRows(run), ...officeServiceRows(run), ...routeRows(run)]);
}
