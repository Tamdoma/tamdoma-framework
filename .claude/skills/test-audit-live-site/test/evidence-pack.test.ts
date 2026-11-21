/**
 * build-evidence criteria 1, 2, 3 and 6: pack rows matched by cid against
 * every office, four pack states kept apart, listing fields "not returned",
 * and per-command charges rows equal to their own manifest totals.
 * The replay drives the real serp and business-info commands through a stub
 * transport serving the committed recordings under their own task inputs.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import {
	build,
	bizRecordedTask,
	BIZ_FIXTURES,
	cleanupTempDirs,
	DATAFORSEO_FIXTURES,
	defaultPackTasks,
	locationCode,
	phrases,
	readJson,
	replay,
	serpRecordedTask,
	writeRun,
} from './evidence-run';

afterEach(() => cleanupTempDirs());

const BIZ_ENDPOINT = 'business_data/google/my_business_info/live';
const SERP_ENDPOINT = 'serp/google/organic/live/advanced';

function packRow(doc: { rows: Record<string, any>[] }, phrase: string, office: string): Record<string, any> {
	return doc.rows.find((row) => row.kind === 'pack' && row.phrase === phrase && row.office === office)!;
}

function buffaloSerpTask(): Record<string, unknown> {
	return { ...serpRecordedTask() };
}

describe('criterion 1: pack row names offices matched by cid, competitors kept', () => {
	test('replaying serp-live and the three business-info recordings names Buffalo rank 1, Sanborn rank 2, Fox the only competitor', async () => {
		const term = 'exterminator buffalo ny';
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({ packTasks: [{ term, office: 'buffalo-ny', location_code: code }] });
		await replay(run, { serp: [buffaloSerpTask()] });
		const doc = build(run);
		const row = packRow(doc, term, 'buffalo-ny');
		expect(row).toBeDefined();
		expect(row.state).toBe('in_pack');
		expect(row.location_code).toBe(code);
		expect(row.device).toBe('desktop');
		expect(row.depth).toBe(10);
		const items = row.items as Record<string, any>[];
		expect(items).toHaveLength(3);
		expect(items[0]).toMatchObject({ cid: '10940064109811980654', rank_group: 1, match: 'office:buffalo-ny' });
		expect(items[1]).toMatchObject({ cid: '17698969931847712174', rank_group: 2, match: 'office:sanborn-ny' });
		expect(items[2]).toMatchObject({ cid: '11030643876081962213', rank_group: 3, match: 'competitor' });
		expect(items[2].title).toBe('Fox Pest Control Buffalo');
		const competitors = items.filter((item) => item.match === 'competitor');
		expect(competitors).toHaveLength(1);
		expect(items.filter((item) => item.match === 'competitor').map((item) => item.cid)).not.toContain('10940064109811980654');
		expect(items.filter((item) => item.match === 'competitor').map((item) => item.cid)).not.toContain('17698969931847712174');
		expect(row.answer_time).toBeString();
		expect(row.answer_datetime).toBeString();
	});

	test('an office with no answered business-info row leaves unmatched items "not matched, office identity incomplete", never competitors', async () => {
		const term = 'exterminator buffalo ny';
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({ packTasks: [{ term, office: 'buffalo-ny', location_code: code }] });
		await replay(run, { serp: [buffaloSerpTask()], biz: ['buffalo', 'niagara-falls'] });
		const doc = build(run);
		const row = packRow(doc, term, 'buffalo-ny');
		const items = row.items as Record<string, any>[];
		const sanborn = items.find((item) => item.cid === '17698969931847712174')!;
		expect(sanborn.match).toBe('not matched, office identity incomplete: sanborn-ny');
		const fox = items.find((item) => item.cid === '11030643876081962213')!;
		expect(fox.match).toBe('not matched, office identity incomplete: sanborn-ny');
		expect(items.some((item) => item.match === 'competitor')).toBe(false);
		expect(items[0]!.match).toBe('office:buffalo-ny');
	});
});

describe('criterion 2: four pack states kept apart with timings labelled', () => {
	test('pack without the office', async () => {
		const term = 'exterminator buffalo ny';
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({ packTasks: [{ term, office: 'niagara-falls-ny', location_code: code }] });
		await replay(run, { serp: [buffaloSerpTask()] });
		const doc = build(run);
		const row = packRow(doc, term, 'niagara-falls-ny');
		expect(row.state).toBe('pack_without_office');
		const items = row.items as Record<string, any>[];
		expect(items.some((item) => item.match === 'office:niagara-falls-ny')).toBe(false);
	});

	test('no pack returned: answered answer with zero local_pack items', async () => {
		const term = 'exterminator buffalo ny';
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({ packTasks: [{ term, office: 'buffalo-ny', location_code: code }] });
		const answer = readJson(join(DATAFORSEO_FIXTURES, 'serp-live.json'));
		answer.tasks[0].result[0].items = answer.tasks[0].result[0].items.filter((item: any) => item.type !== 'local_pack');
		run.writeAnswer('serp-aabbccddee112233.json', answer);
		run.writeManifest([
			{
				task: buffaloSerpTask(),
				endpoint: SERP_ENDPOINT,
				fingerprint: 'aabbccddee112233',
				file: 'serp-aabbccddee112233.json',
				state: 'answered',
				time: '2026-11-15T22:00:00Z',
				cost: 0.002,
				attempts: [{ time: '2026-11-15T22:00:00Z', cost: 0.002, http_status: 200, task_status: 20000 }],
			},
		]);
		const doc = build(run);
		const row = packRow(doc, term, 'buffalo-ny');
		expect(row.state).toBe('no_pack');
		expect(row.items).toBeUndefined();
		expect(row.answer_time).toBe('2026-11-15T22:00:00Z');
	});

	test('task failed, skipped and missing manifest rows each keep their own state', async () => {
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({
			packTasks: [
				{ term: 'failed term', office: 'buffalo-ny', location_code: code },
				{ term: 'skipped term', office: 'buffalo-ny', location_code: code },
				{ term: 'unmanifested term', office: 'buffalo-ny', location_code: code },
			],
		});
		run.writeManifest([
			{
				task: { keyword: 'failed term', location_code: code, device: 'desktop', depth: 10 },
				endpoint: SERP_ENDPOINT,
				fingerprint: 'ff01',
				state: 'failed',
				cost: 0.002,
				error: 'task 40700 Payment Required',
				attempts: [
					{ time: '2026-11-15T21:00:00Z', cost: 0.002, http_status: 402 },
					{ time: '2026-11-15T21:01:00Z', cost: null, error: 'network timeout' },
				],
			},
			{
				task: { keyword: 'skipped term', location_code: code, device: 'desktop', depth: 10 },
				endpoint: SERP_ENDPOINT,
				fingerprint: 'ff02',
				state: 'skipped',
				cost: 0,
				error: 'cap --max-cost',
				attempts: [],
			},
		]);
		const doc = build(run);
		const failed = packRow(doc, 'failed term', 'buffalo-ny');
		expect(failed.state).toBe('task_not_answered');
		expect(failed.note).toContain('failed');
		expect(failed.attempt_times).toEqual(['2026-11-15T21:00:00Z', '2026-11-15T21:01:00Z']);
		expect(failed.answer_time).toBeUndefined();
		expect(failed.answer_datetime).toBeUndefined();
		const skipped = packRow(doc, 'skipped term', 'buffalo-ny');
		expect(skipped.state).toBe('task_not_answered');
		expect(skipped.attempt_times).toBeUndefined();
		expect(skipped.answer_time).toBeUndefined();
		const missing = packRow(doc, 'unmanifested term', 'buffalo-ny');
		expect(missing.state).toBe('task_not_answered');
		expect(missing).toMatchObject({ device: 'desktop', depth: 10 });
		expect(missing.note).toContain('no manifest row');
		expect(missing.answer_time).toBeUndefined();
	});

	test('a fingerprint answered in an earlier manifest and reused later resolves to its answered row', async () => {
		const term = 'exterminator buffalo ny';
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({ packTasks: [{ term, office: 'buffalo-ny', location_code: code }] });
		run.writeAnswer('serp-aa0000000000000.json', readJson(join(DATAFORSEO_FIXTURES, 'serp-live.json')));
		run.writeManifest([
			{
				task: buffaloSerpTask(),
				endpoint: SERP_ENDPOINT,
				fingerprint: 'aa0000000000000',
				file: 'serp-aa0000000000000.json',
				state: 'answered',
				time: '2026-11-15T21:00:00Z',
				cost: 0.002,
				attempts: [{ time: '2026-11-15T21:00:00Z', cost: 0.002, http_status: 200, task_status: 20000 }],
			},
		], { name: 'manifest-20261115T210000.000-earlier.json' });
		run.writeManifest([
			{
				task: buffaloSerpTask(),
				endpoint: SERP_ENDPOINT,
				fingerprint: 'aa0000000000000',
				file: 'serp-aa0000000000000.json',
				state: 'reused',
				cost: 0,
				attempts: [],
				reused: true,
			},
		], { name: 'manifest-20261115T230000.000-later.json' });
		await replay(run, { serp: false });
		const doc = build(run);
		const row = packRow(doc, term, 'buffalo-ny');
		expect(row.state).toBe('in_pack');
		expect(row.answer_time).toBe('2026-11-15T21:00:00Z');
		expect((row.items as any[])[0].match).toBe('office:buffalo-ny');
	});

	test('a reused row with no answered sibling reads the answer file and labels reused, without an answer datetime', async () => {
		const term = 'exterminator buffalo ny';
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({ packTasks: [{ term, office: 'buffalo-ny', location_code: code }] });
		run.writeAnswer('serp-aa0000000000000.json', readJson(join(DATAFORSEO_FIXTURES, 'serp-live.json')));
		run.writeManifest([
			{
				task: buffaloSerpTask(),
				endpoint: SERP_ENDPOINT,
				fingerprint: 'aa0000000000000',
				file: 'serp-aa0000000000000.json',
				state: 'reused',
				cost: 0,
				attempts: [],
				reused: true,
			},
		]);
		await replay(run, { serp: false });
		const doc = build(run);
		const row = packRow(doc, term, 'buffalo-ny');
		expect(row.state).toBe('in_pack');
		expect(row.reused).toBe(true);
		expect(row.answer_time).toBeUndefined();
		expect(row.answer_datetime).toBeUndefined();
	});

	test('an is_paid pack item is labelled paid', async () => {
		const term = 'exterminator buffalo ny';
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({ packTasks: [{ term, office: 'buffalo-ny', location_code: code }] });
		const answer = readJson(join(DATAFORSEO_FIXTURES, 'serp-live.json'));
		answer.tasks[0].result[0].items = [
			{ type: 'local_pack', title: 'Sponsored Pest Co', cid: '555', rank_group: 1, is_paid: true },
			...answer.tasks[0].result[0].items,
		];
		run.writeAnswer('serp-bb0000000000000.json', answer);
		run.writeManifest([
			{
				task: buffaloSerpTask(),
				endpoint: SERP_ENDPOINT,
				fingerprint: 'bb0000000000000',
				file: 'serp-bb0000000000000.json',
				state: 'answered',
				time: '2026-11-15T22:00:00Z',
				cost: 0.002,
				attempts: [{ time: '2026-11-15T22:00:00Z', cost: 0.002, http_status: 200, task_status: 20000 }],
			},
		]);
		await replay(run, { serp: false });
		const doc = build(run);
		const row = packRow(doc, term, 'buffalo-ny');
		const paid = (row.items as any[]).find((item) => item.cid === '555')!;
		expect(paid.is_paid).toBe(true);
		expect(paid.match).toBe('competitor');
	});
});

describe('criterion 3: listing fields are values or "not returned", never "missing" or zero', () => {
	test('replayed offices emit per-field listing rows; null and absent fields read "not returned"', async () => {
		const run = writeRun({ packTasks: [] });
		await replay(run, { serp: false });
		const doc = build(run);
		const listing = (office: string, field: string) =>
			doc.rows.find((row) => row.kind === 'listing' && row.office === office && row.field === field)!;
		expect(listing('buffalo-ny', 'phone').value).toBe('+1716-800-2847');
		expect(listing('buffalo-ny', 'address').value).toBe('567 Exchange St Ste 303, Buffalo, NY 14210');
		expect(listing('buffalo-ny', 'postcode').value).toBe('14210');
		expect(listing('buffalo-ny', 'website').value).toBe('https://buffaloexterminators.com/');
		expect(listing('buffalo-ny', 'categories').value).toEqual(['Pest control service']);
		expect(listing('buffalo-ny', 'hours').value).not.toBe('not returned');
		for (const office of ['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny']) {
			expect(listing(office, 'payment').value).toBe('not returned');
		}
		expect(listing('sanborn-ny', 'address').value).toBe('not returned');
		expect(listing('sanborn-ny', 'postcode').value).toBe('not returned');
		expect(listing('niagara-falls-ny', 'postcode').value).toBe('14304');
		for (const row of doc.rows.filter((r) => r.kind === 'listing')) {
			expect(row.value).not.toBe('missing on Google');
			expect(row.value).not.toBe('missing');
			expect(row.value).not.toBe(0);
		}
	});

	test('replaying the business-info pull retains one listing row per observed field', async () => {
		const run = writeRun({ packTasks: [] });
		await replay(run, { serp: false });
		const original = build(run).rows.filter((row) => row.kind === 'listing');
		expect(original).not.toHaveLength(0);

		await replay(run, { serp: false });
		const resumed = build(run).rows.filter((row) => row.kind === 'listing');
		expect(resumed).toHaveLength(original.length);
		expect(resumed).toEqual(original);
	});
});

describe('criterion 6: charges rows equal their own manifest totals', () => {
	test('replayed commands report exact spent, zero skipped and zero unanswered attempts', async () => {
		const run = writeRun({ packTasks: [] });
		await replay(run);
		const doc = build(run);
		const charges = (command: string) => doc.rows.find((row) => row.kind === 'charges' && row.command === command)!;
		const serp = charges('serp');
		expect(serp.spent_usd).toBeCloseTo(0.002, 6);
		expect(serp.skipped_tasks).toBe(0);
		expect(serp.unanswered_attempts).toBe(0);
		expect(serp.cost_state).toBe('exact');
		const biz = charges('business-info');
		const bizSpent = ['buffalo', 'niagara-falls', 'sanborn']
			.map((name) => readJson(join(DATAFORSEO_FIXTURES, BIZ_FIXTURES[name])).cost as number)
			.reduce((a, b) => a + b, 0);
		expect(biz.spent_usd).toBeCloseTo(bizSpent, 6);
		expect(biz.skipped_tasks).toBe(0);
		expect(biz.unanswered_attempts).toBe(0);
		expect(biz.cost_state).toBe('exact');
	});

	test('skipped tasks and null-cost attempts count without inventing dollars; cost_state lower bound', async () => {
		const code = locationCode('Buffalo,New York,United States');
		const run = writeRun({ packTasks: [] });
		run.writeManifest([
			{
				task: { keyword: 'failed term', location_code: code },
				endpoint: SERP_ENDPOINT,
				fingerprint: 'f1',
				state: 'failed',
				cost: null,
				attempts: [{ time: '2026-11-15T21:00:00Z', cost: null, error: 'network timeout' }],
			},
			{
				task: { keyword: 'skipped term', location_code: code },
				endpoint: SERP_ENDPOINT,
				fingerprint: 'f2',
				state: 'skipped',
				cost: 0,
				attempts: [],
			},
			{
				task: { keyword: 'ok term', location_code: code },
				endpoint: SERP_ENDPOINT,
				fingerprint: 'f3',
				state: 'answered',
				file: 'serp-f3.json',
				time: '2026-11-15T21:02:00Z',
				cost: 0.002,
				attempts: [{ time: '2026-11-15T21:02:00Z', cost: 0.002, http_status: 200, task_status: 20000 }],
			},
		]);
		run.writeAnswer('serp-f3.json', readJson(join(DATAFORSEO_FIXTURES, 'serp-live.json')));
		const doc = build(run);
		const serp = doc.rows.find((row) => row.kind === 'charges' && row.command === 'serp')!;
		expect(serp.spent_usd).toBeCloseTo(0.002, 6);
		expect(serp.skipped_tasks).toBe(1);
		expect(serp.unanswered_attempts).toBe(1);
		expect(serp.cost_state).toBe('lower_bound');
	});

	test('a planned command with no manifest reports zeros', async () => {
		const run = writeRun({ packTasks: [] });
		const doc = build(run);
		const serp = doc.rows.find((row) => row.kind === 'charges' && row.command === 'serp')!;
		expect(serp).toMatchObject({ spent_usd: 0, skipped_tasks: 0, unanswered_attempts: 0, cost_state: 'exact' });
	});
});
