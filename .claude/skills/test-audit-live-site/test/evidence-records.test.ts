/**
 * build-evidence criterion 5 plus artifact shape: every compared record value
 * is a row carrying its record path, "no record" where no record holds a
 * field; route and office-service rows copy plan.json; ids are unique and
 * stable; the CLI prints the row count.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import {
	build,
	cleanupTempDirs,
	defaultRoutes,
	writeRun,
} from './evidence-run';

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
});

describe('artifact: unique stable ids and the CLI', () => {
});
