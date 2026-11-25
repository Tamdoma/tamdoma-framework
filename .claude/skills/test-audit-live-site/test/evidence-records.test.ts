/**
 * build-evidence criterion 5 plus artifact shape: every compared record value
 * is a row carrying its record path, "no record" where no record holds a
 * field; route and office-service rows copy plan.json; ids are unique and
 * stable; the CLI prints the row count.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import {
	build,
	BUSINESS_FIXTURE,
	cleanupTempDirs,
	defaultPackTasks,
	defaultRoutes,
	locationCode,
	readJson,
	replay,
	REPO,
	tempDir,
	writeRun,
} from './evidence-run';
import { cpSync } from 'node:fs';

afterEach(() => cleanupTempDirs());

describe('criterion 5: business-record values are rows with record paths; absent fields read "no record"', () => {
	test('the Buffalo fixture records emit phone, address, postcode and category rows; hours, website, payment read "no record"', () => {
		const run = writeRun({ packTasks: [] });
		const doc = build(run);
		const record = (office: string, field: string, path?: string) =>
			doc.rows.filter((row) => row.kind === 'record' && row.office === office && row.field === field && (path === undefined || row.record_path === path));
		for (const office of ['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny']) {
			const info = `locations/${office}/info.md`;
			expect(record(office, 'phone', info)[0]).toBeDefined();
			expect(record(office, 'address', info)[0]).toBeDefined();
			expect(record(office, 'postcode', info)[0]).toBeDefined();
			expect(record(office, 'phone', 'facts/gbp-profiles.yaml')[0]).toBeDefined();
			expect(record(office, 'categories', 'facts/gbp-profiles.yaml')[0]).toBeDefined();
			for (const field of ['hours', 'website', 'payment']) {
				const row = record(office, field)[0]!;
				expect(row.value).toBe('no record');
				expect(row.record_path).toBeNull();
			}
		}
		expect(record('buffalo-ny', 'postcode')[0]!.value).toBe('14210');
		expect(record('sanborn-ny', 'categories')[0]!.value).toEqual(['Pest control service', 'Service establishment']);
		expect(record('sanborn-ny', 'phone', 'facts/gbp-profiles.yaml')[0]!.value).toBe('+1716-800-2847');
	});

	test('a synthetic record holding Hours, Website, Payment and Postcode bullets emits value rows with their record path', () => {
		const business = tempDir('business');
		cpSync(BUSINESS_FIXTURE, business, { recursive: true });
		const info = join(business, 'locations', 'buffalo-ny', 'info.md');
		writeFileSync(info, `# Buffalo Office

## Facts
- Town: Buffalo (source: synthetic)
- Address: 567 Exchange St, Suite 303, Buffalo, NY 14210 (source: synthetic)
- Phone: 716-800-2847 (source: synthetic)
- Hours: Mon-Sun 24h (source: synthetic)
- Website: https://buffaloexterminators.com/ (source: synthetic)
- Payment: Cash, Credit Card (source: synthetic)
- Postcode: 14210 (source: synthetic)
`);
		const run = writeRun({ packTasks: [], business });
		const doc = build(run);
		const record = (field: string) => doc.rows.find((row) => row.kind === 'record' && row.office === 'buffalo-ny' && row.field === field)!;
		expect(record('hours').value).toBe('Mon-Sun 24h');
		expect(record('hours').record_path).toBe('locations/buffalo-ny/info.md');
		expect(record('website').value).toBe('https://buffaloexterminators.com/');
		expect(record('payment').value).toBe('Cash, Credit Card');
		expect(record('postcode').value).toBe('14210');
	});
});

describe('criterion 5: route and office-service rows copy plan.json; one-office routes carry office-service ids', () => {
	test('every plan route and service row is an evidence row', () => {
		const planRoutes = defaultRoutes([]);
		const run = writeRun({ packTasks: [], routes: planRoutes });
		const doc = build(run);
		const routes = doc.rows.filter((row) => row.kind === 'route');
		expect(routes).toHaveLength(planRoutes.length);
		const home = routes.find((row) => row.route === '/')!;
		expect(home.keyword).toBe(planRoutes.find((row) => row.route === '/')!.keyword);
		expect(home.status).toBe('planned-not-live');
		const serviceRows = doc.rows.filter((row) => row.kind === 'office-service');
		expect(serviceRows).toHaveLength(36);
		const bedbugs = serviceRows.find((row) => row.office === 'buffalo-ny' && row.service === 'bed-bugs')!;
		expect(bedbugs.head_term).toBe('bed bug exterminator');
		expect(bedbugs.volume).toBe(390);
	});

	test('a route with exactly one office carries its services office-service row ids', () => {
		const run = writeRun({ packTasks: [] });
		const doc = build(run);
		const route = doc.rows.find((row) => row.kind === 'route' && row.route === '/bed-bugs/buffalo-ny')!;
		expect(route.office).toBe('buffalo-ny');
		expect(route.services).toEqual(['bed-bugs']);
		expect(route.office_service_ids).toEqual(['office-service/buffalo-ny/bed-bugs']);
		expect(doc.rows.some((row) => row.id === 'office-service/buffalo-ny/bed-bugs')).toBe(true);
		const hub = doc.rows.find((row) => row.kind === 'route' && row.route === '/bed-bugs')!;
		expect(hub.office_service_ids).toBeUndefined();
	});
});

describe('artifact: unique stable ids and the CLI', () => {
	test('ids are unique and stable across reruns of the same inputs', async () => {
		const run = writeRun({ packTasks: defaultPackTasks().slice(0, 2) });
		const first = build(run).rows.map((row) => row.id);
		const second = build(run).rows.map((row) => row.id);
		expect(first).toEqual(second);
		expect(new Set(first).size).toBe(first.length);
	});

	test('every named kind is present in a full replay run', async () => {
		const term = 'exterminator buffalo ny';
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({
			packTasks: [{ term, office: 'buffalo-ny', location_code: code }],
			routes: [{ route: '/', keyword: 'pest control', services: [], office: null, status: 'live-and-planned' }],
			pages: [{ requested_url: 'https://buffaloexterminators.test/', status: 200 }],
		});
		await replay(run);
		const kinds = new Set(build(run).rows.map((row) => row.kind));
		for (const kind of ['pack', 'listing', 'record', 'page', 'page-field', 'phrase-on-page', 'route', 'office-service', 'charges']) {
			expect(kinds.has(kind), `missing kind ${kind}`).toBe(true);
		}
	});

	test('the --run CLI writes evidence.json and prints the row count', async () => {
		const run = writeRun({ packTasks: [] });
		const script = join(REPO, '.claude/skills/test-audit-live-site/scripts/build-evidence.ts');
		const proc = Bun.spawn(['bun', script, '--run', run.runDir], { cwd: REPO, stdout: 'pipe', stderr: 'pipe' });
		const out = await new Response(proc.stdout).text();
		const err = await new Response(proc.stderr).text();
		expect(await proc.exited).toBe(0);
		expect(err).toBe('');
		expect(out).toMatch(/evidence: \d+ rows -> /);
		const doc = readJson(join(run.runDir, 'evidence.json')) as { rows: { id: string }[] };
		expect(doc.rows.length).toBeGreaterThan(0);
	});

	test('a missing run folder prints build-evidence: MISSING_INPUT and exits 1', async () => {
		const script = join(REPO, '.claude/skills/test-audit-live-site/scripts/build-evidence.ts');
		const proc = Bun.spawn(['bun', script, '--run', join(tempDir('missing'), 'nope')], { cwd: REPO, stdout: 'pipe', stderr: 'pipe' });
		const err = await new Response(proc.stderr).text();
		expect(await proc.exited).toBe(1);
		expect(err).toContain('build-evidence: MISSING_INPUT');
	});
});
