/**
 * audit-blueprint criteria 2, 3, 4 and 6: from the empty answers/ of a real
 * plan-audit run folder, the real `serp` and `business-info` commands write
 * answers and manifests under a stub transport replaying committed
 * recordings; build-evidence writes evidence.json; a shaped fix-list.json
 * passes finalize-fix-list into fix-list.md, whose header carries the
 * contracts' record-read lines; a second pull reports every task reused at
 * $0. Criterion 6: the plan-audit CLI halts with the missing-business line.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load as loadYaml } from 'js-yaml';
import type { IntegrationContext, IntegrationConfig } from '../../../../integrations/_internal/types';
import dataforseo from '../../../../integrations/dataforseo/index';
import { setDataforseoRuntimeForTests } from '../../../../integrations/dataforseo/shared';
import { planAudit, type AuditFetch } from '../scripts/plan-audit';
import { writeEvidence } from '../scripts/build-evidence';
import { finalizeFixList, FinalizeError } from '../scripts/finalize-fix-list';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const PHRASES_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo');
const IA_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run');
const BUSINESS_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/buffalo/business');
const LOCATIONS_FILE = join(REPO, 'integrations/tests/fixtures/dataforseo/locations-us.json');
const DATAFORSEO_FIXTURES = join(REPO, 'integrations/tests/fixtures/dataforseo');
const SITE = 'https://buffaloexterminators.test';
const BIZ_FIXTURES = ['buffalo', 'niagara-falls', 'sanborn'].map(
	(name) => `business-info-buffalo-exterminators-${name}-ny.json`,
);

const tempDirs: string[] = [];

function tempDir(prefix: string): string {
	const dir = mkdtempSync(join(tmpdir(), `audit-blueprint-${prefix}-`));
	tempDirs.push(dir);
	return dir;
}

afterEach(() => {
	setDataforseoRuntimeForTests(null);
	for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function readJson<T = Record<string, unknown>>(file: string): T {
	return JSON.parse(readFileSync(file, 'utf8')) as T;
}

// ---- setup: a real plan-audit run on committed fixtures, stub fetches ----

function assembleKeywordRun(): string {
	const dir = tempDir('keyword-run');
	writeFileSync(join(dir, 'phrases.yaml'), readFileSync(join(PHRASES_FIXTURE, 'run/phrases.yaml'), 'utf8'));
	cpSync(join(PHRASES_FIXTURE, 'answers'), join(dir, 'answers'), { recursive: true });
	return dir;
}

function assembleIaRun(): string {
	const dir = tempDir('ia-run');
	cpSync(join(IA_FIXTURE, 'page-plan.yaml'), join(dir, 'page-plan.yaml'));
	return dir;
}

function assembleBusiness(): string {
	const dir = tempDir('business');
	cpSync(BUSINESS_FIXTURE, dir, { recursive: true });
	return dir;
}

function sitemapFor(pathnames: string[]): string {
	const locs = pathnames.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('');
	return `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs}</urlset>`;
}

function pageBody(route: string): string {
	return `<html><head><title>page ${route}</title></head><body>live page body for ${route}</body></html>`;
}

// Every planned route is live so the audit sees the smallest useful
// outcome's real layout; two sitemap-only rows become live-not-planned.
const EXTRA_LIVE = ['/unplanned-live-page'];

async function makeRun(): Promise<{ runDir: string; keywordRun: string }> {
	const keywordRun = assembleKeywordRun();
	const pathnames = [
		'/',
		...(() => {
			const plan = loadYaml(readFileSync(join(IA_FIXTURE, 'page-plan.yaml'), 'utf8')) as { routes: { route: string }[] };
			return plan.routes.map((route) => route.route).filter((route) => route !== '/');
		})(),
		...EXTRA_LIVE,
	];
	const xml = sitemapFor(pathnames);
	const fetchPage: AuditFetch = async (url) => {
		const { pathname } = new URL(url);
		if (pathname === '/sitemap.xml') {
			return { finalUrl: url, status: 200, contentType: 'application/xml', body: xml };
		}
		return { finalUrl: url, status: 200, contentType: 'text/html', body: pageBody(pathname) };
	};
	const result = await planAudit({
		site: SITE,
		keywordRun,
		iaRun: assembleIaRun(),
		business: assembleBusiness(),
		serpList: LOCATIONS_FILE,
		outRoot: tempDir('audit-root'),
		fetchPage,
		now: new Date('2026-11-21T05:00:00Z'),
	});
	return { runDir: result.runDir, keywordRun };
}

// ---- pull: the real commands in process over the stub transport ----

const TRANSPORT_CALLS: { url: string; body: unknown[] }[] = [];

// The task files go out as `place_id:<id>` for business-info; the recording
// for each office is routed by the place_id its items[0] carries, never by
// the recorded keyword name.
function stubRecordings(): void {
	TRANSPORT_CALLS.length = 0;
	const serpBody = readFileSync(join(DATAFORSEO_FIXTURES, 'serp-live.json'), 'utf8');
	const bizByPlaceId = new Map(
		BIZ_FIXTURES.map((file) => {
			const fixture = readJson<{ tasks: { result: { items: { place_id: string }[] }[] }[] }>(
				join(DATAFORSEO_FIXTURES, file),
			);
			return [fixture.tasks[0]!.result[0]!.items[0]!.place_id, file] as const;
		}),
	);
	setDataforseoRuntimeForTests({
		fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
			const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown[]) : [];
			TRANSPORT_CALLS.push({ url, body });
			if (url.includes('business_data/google/my_business_info')) {
				const task = body[0] as { keyword?: string };
				const placeId = String(task.keyword ?? '').replace(/^place_id:/, '');
				const file = bizByPlaceId.get(placeId);
				expect(file, `business-info recording for ${task.keyword}`).toBeDefined();
				return new Response(readFileSync(join(DATAFORSEO_FIXTURES, file!), 'utf8'), {
					status: 200,
					headers: { 'content-type': 'application/json' },
				});
			}
			return new Response(serpBody, { status: 200, headers: { 'content-type': 'application/json' } });
		}) as typeof fetch,
		sleep: async () => {},
	});
}

function ctx(input: string, out: string, maxCost: number): IntegrationContext {
	const config: IntegrationConfig = {
		integration: 'dataforseo',
		status: 'active',
		profiles: { local: { credentials: { api_key_env: 'DATAFORSEO_PASSWORD' } } },
		commands: ['serp', 'business-info'],
	};
	return {
		integration: 'dataforseo',
		profile: 'local',
		args: { input, out, 'max-cost': maxCost },
		artifactDir: tempDir('artifact'),
		apiKey: 'stub-password',
		envValues: { DATAFORSEO_LOGIN: 'stub-login', DATAFORSEO_PASSWORD: 'stub-password' },
		settings: {},
		missingCredentialEnv: null,
		config,
	};
}

interface Manifest {
	totals: { spent: number; cost_state: string };
	tasks: { state: string; cost: number | null; file?: string; endpoint?: string }[];
}

async function pull(runDir: string): Promise<{ serp: Manifest; biz: Manifest }> {
	const plan = readJson<{ commands: Record<string, { cap_usd: number }> }>(join(runDir, 'plan.json'));
	const answers = join(runDir, 'answers');
	const before = new Set(readdirSync(answers).filter((name) => name.startsWith('manifest-')));
	await dataforseo.commands.serp!(
		ctx(join(runDir, 'tasks/serp.json'), answers, plan.commands['serp']!.cap_usd),
	);
	await dataforseo.commands['business-info']!(
		ctx(join(runDir, 'tasks/business-info.json'), answers, plan.commands['business-info']!.cap_usd),
	);
	const fresh = readdirSync(answers)
		.filter((name) => name.startsWith('manifest-') && !before.has(name))
		.sort();
	expect(fresh.length, 'one manifest per command this pull').toBe(2);
	const manifests = fresh.map((name) => readJson<Manifest>(join(answers, name)));
	const isBiz = (manifest: Manifest) => manifest.tasks.some((task) => task.endpoint?.includes('my_business_info'));
	return {
		serp: manifests.find((manifest) => !isBiz(manifest))!,
		biz: manifests.find(isBiz)!,
	};
}

function evidence(runDir: string): { rows: { id: string; kind: string }[] } {
	writeEvidence(runDir);
	return readJson(join(runDir, 'evidence.json'));
}

// ---- e2e: criteria 2 and 4 ----

test('pull, evidence, finalize and a reused-only second pull on committed recordings', async () => {
	const { runDir, keywordRun } = await makeRun();
	expect(readdirSync(join(runDir, 'answers')).filter((name) => name.startsWith('manifest-')))
		.toHaveLength(0);

	stubRecordings();
	const first = await pull(runDir);

	const serpTaskCount = (readJson<unknown[]>(join(runDir, 'tasks/serp.json'))).length;
	const bizTaskCount = (readJson<unknown[]>(join(runDir, 'tasks/business-info.json'))).length;
	expect(first.serp.tasks).toHaveLength(serpTaskCount);
	expect(first.biz.tasks).toHaveLength(bizTaskCount);
	for (const task of [...first.serp.tasks, ...first.biz.tasks]) {
		expect(task.state).toBe('answered');
		expect(task.file, 'answer file recorded').toBeDefined();
		expect(existsSync(join(runDir, 'answers', task.file!))).toBe(true);
	}
	// The pull wrote only through the stub transport: recorded bodies and
	// dataforseo endpoints, nothing else.
	for (const call of TRANSPORT_CALLS) {
		expect(call.url).toContain('dataforseo');
	}

	writeEvidence(runDir);
	expect(existsSync(join(runDir, 'evidence.json'))).toBe(true);
	const doc = evidence(runDir);
	const charges = doc.rows.filter((row) => row.id.startsWith('charges/'));
	expect(charges.map((row) => row.id).sort()).toEqual(['charges/business-info', 'charges/serp']);

	// The model's fix-list record: real row ids from the built evidence.
	const ids = doc.rows.map((row) => row.id);
	const pick = (prefix: string) => ids.find((id) => id.startsWith(prefix))!;
	const items = [
		{
			id: 'missing-service-page',
			group: 'page',
			change: 'Add the missing service page',
			reason: 'planned page absent from the live sitemap',
			sources: [pick('page/')],
		},
		{
			id: 'biz-category-drift',
			group: 'facts',
			change: 'State the category difference and ask',
			reason: 'live listing and business record disagree',
			sources: [pick('record/'), pick('charges/')],
		},
		{
			id: 'pack-position',
			group: 'pack',
			change: 'Review pack positioning with the user',
			reason: 'pack answers show competition pressure',
			sources: [pick('pack/')],
		},
	];
	writeFileSync(join(runDir, 'fix-list.json'), JSON.stringify({ items }, null, 2));
	const finalized = finalizeFixList(runDir);
	expect(finalized.file).toBe(join(runDir, 'fix-list.md'));
	expect(finalized.items).toHaveLength(3);
	expect(existsSync(join(runDir, 'fix-list.md'))).toBe(true);

	// Criterion 4: the header opens with record-read lines, not literals.
	const header = readFileSync(join(runDir, 'fix-list.md'), 'utf8');
	expect(header).toContain('arch-extract-competition-data');
	expect(/organic.{0,40}not measured|not measured.{0,40}organic/i.test(header)).toBe(true);
	expect(header).toContain(keywordRun);
	expect(/as recorded|not re-measured/i.test(header)).toBe(true);
	const plan = readJson<{ offices: { read_place: string }[] }>(join(runDir, 'plan.json'));
	for (const office of plan.offices) {
		expect(header, `office ${office.read_place} search point`).toContain(office.read_place);
	}
	expect(header).toContain('desktop');
	expect(header).toContain('depth: 10');
	for (const row of charges) {
		const detail = row as unknown as {
			spent_usd: number; skipped_tasks: number; unanswered_attempts: number; cost_state: string;
		};
		expect(header, `charge ${row.id}`).toContain(`$${Number(detail.spent_usd.toFixed(6))}`);
		expect(header).toContain(`skipped ${detail.skipped_tasks}`);
		expect(header).toContain(`unanswered attempts ${detail.unanswered_attempts}`);
		expect(header).toContain(`cost ${detail.cost_state}`);
	}

	// Second pull: every task reused at $0, matching first-pull spend.
	const callsBefore = TRANSPORT_CALLS.length;
	const second = await pull(runDir);
	expect(TRANSPORT_CALLS.length).toBe(callsBefore);
	for (const task of [...second.serp.tasks, ...second.biz.tasks]) {
		expect(task.state).toBe('reused');
		expect(task.cost).toBe(0);
	}
	expect(second.serp.totals.spent).toBe(0);
	expect(second.biz.totals.spent).toBe(0);
});

test('fix-list charges stay tied to the evidence when a pull completes during analysis', async () => {
	const { runDir } = await makeRun();
	writeEvidence(runDir);
	const snapshot = readJson<{ rows: { id: string; spent_usd: number }[] }>(join(runDir, 'evidence.json'));
	const serpSpend: number = snapshot.rows.find((row) => row.id === 'charges/serp')!.spent_usd;

	stubRecordings();
	const concurrentPull = await pull(runDir);
	expect(concurrentPull.serp.totals.spent).toBeGreaterThan(serpSpend);

	writeFileSync(join(runDir, 'fix-list.json'), JSON.stringify({ items: [] }));
	const { file } = finalizeFixList(runDir);
	const report: string = readFileSync(file, 'utf8');
	const renderedSpend: number = Number(/^charges\/serp: spent \$([\d.]+),/m.exec(report)?.[1]);
	expect(renderedSpend).toBeCloseTo(serpSpend, 6);
});

// ---- criterion 3: finalize refusals name the item ----

describe('finalize-fix-list record check', () => {
	async function finalizedRun(): Promise<string> {
		const { runDir } = await makeRun();
		stubRecordings();
		await pull(runDir);
		writeEvidence(runDir);
		return runDir;
	}

	function writeItems(runDir: string, items: Record<string, unknown>[]): void {
		writeFileSync(join(runDir, 'fix-list.json'), JSON.stringify({ items }, null, 2));
	}

	function refused(runDir: string, items: Record<string, unknown>[]): string {
		writeItems(runDir, items);
		try {
			finalizeFixList(runDir);
		} catch (error) {
			expect(error).toBeInstanceOf(FinalizeError);
			return (error as Error).message;
		}
		throw new Error('finalize accepted an invalid fix list');
	}

	test('absent evidence row id refuses naming the item', async () => {
		const runDir = await finalizedRun();
		const message = refused(runDir, [{
			id: 'bad-source', group: 'page', change: 'x', reason: 'r', sources: ['bogus/row'],
		}]);
		expect(message).toContain('bad-source');
		expect(message).toContain('bogus/row');
	});

	test('empty sources refuses naming the item', async () => {
		const runDir = await finalizedRun();
		const message = refused(runDir, [{
			id: 'no-source', group: 'page', change: 'x', reason: 'r', sources: [],
		}]);
		expect(message).toContain('no-source');
	});

	test('group outside the three groups refuses naming the item', async () => {
		const runDir = await finalizedRun();
		const message = refused(runDir, [{
			id: 'bad-group', group: 'technical', change: 'x', reason: 'r', sources: [evidence(runDir).rows[0]!.id],
		}]);
		expect(message).toContain('bad-group');
	});

	test('blank reason refuses naming the item', async () => {
		const runDir = await finalizedRun();
		const doc = evidence(runDir);
		const message = refused(runDir, [{
			id: 'no-reason', group: 'page', change: 'x', reason: '  ', sources: [doc.rows[0]!.id],
		}]);
		expect(message).toContain('no-reason');
	});

	test('zero items is a valid outcome', async () => {
		const runDir = await finalizedRun();
		writeItems(runDir, []);
		const result = finalizeFixList(runDir);
		expect(result.items).toHaveLength(0);
		expect(existsSync(join(runDir, 'fix-list.md'))).toBe(true);
	});

	test('change wording carries no judgment', async () => {
		const runDir = await finalizedRun();
		const doc = evidence(runDir);
		writeItems(runDir, [{
			id: 'wording', group: 'facts', change: 'first wording', reason: 'r', sources: [doc.rows[0]!.id],
		}]);
		finalizeFixList(runDir);
		writeItems(runDir, [{
			id: 'wording', group: 'facts', change: 'entirely different wording', reason: 'r', sources: [doc.rows[0]!.id],
		}]);
		const second = finalizeFixList(runDir);
		expect(second.items).toHaveLength(1);
	});
});

// ---- criterion 6: the plan script's halt line through its CLI ----

test('plan-audit CLI refuses a business dir missing facts/gbp-profiles.yaml with its coded line', () => {
	const business = tempDir('business-broken');
	const keywordRun = assembleKeywordRun();
	const iaRun = assembleIaRun();
	const result = spawnSync(
		'bun',
		[
			join(REPO, '.claude/skills/test-audit-live-site/scripts/plan-audit.ts'),
			'--site', SITE,
			'--keyword-run', keywordRun,
			'--ia-run', iaRun,
			'--business', business,
			'--serp-list', LOCATIONS_FILE,
			'--out-root', tempDir('audit-root'),
		],
		{ cwd: REPO, encoding: 'utf8' },
	);
	expect(result.status).toBe(1);
	expect(String(result.stderr)).toContain('plan-audit: MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml');
});
