/**
 * audit-plan done-criteria: plan-audit.ts turns a keyword run, IA run, business
 * folder and SERP locations list into a live-site-audit run folder
 * (tasks/serp.json, tasks/business-info.json, pages/) with no paid call: the
 * task shapes and counts the paid pull will charge, the spend-cap and
 * one-writer halts, the printed approval values, the sitemap walk and the
 * page fetch record.
 */

import { afterEach, describe, expect, test } from 'bun:test';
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
import { load as loadYaml, dump as dumpYaml } from 'js-yaml';
import {
	AuditPlanError,
	planAudit,
	renderSummary,
	type AuditFetch,
	type AuditPageResult,
	type PlanAuditResult,
} from '../scripts/plan-audit';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const PHRASES_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo');
const IA_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run');
const BUSINESS_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/buffalo/business');
const LOCATIONS_FILE = join(REPO, 'integrations/tests/fixtures/dataforseo/locations-us.json');
const SETTINGS_FILE = join(REPO, '.claude/skills/test-audit-live-site/data/settings.yaml');
const SITE = 'https://buffaloexterminators.test';

const tempDirs: string[] = [];

function tempDir(prefix: string): string {
	const dir = mkdtempSync(join(tmpdir(), `audit-plan-${prefix}-`));
	tempDirs.push(dir);
	return dir;
}

afterEach(() => {
	for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

interface PhrasesService {
	service: string;
	head_term: string;
	volume: number;
}

interface PhrasesOffice {
	office: string;
	read_place: string;
	services: PhrasesService[];
}

interface PhrasesFile {
	offices: PhrasesOffice[];
	homepage: { term: string };
}

interface GbpOffice {
	name: string;
	place_id: string;
}

interface PlanRoute {
	route: string;
	keyword?: string;
	services?: string[];
	offices?: { office: string }[];
	parent?: { route: string };
}

// ---- fixture assembly ----

// The committed Buffalo fixture keeps run/ and answers/ side by side; the
// script's keyword-run input is one folder holding phrases.yaml and answers/,
// so the test assembles that shape, never the fixture's split layout.
function assembleKeywordRun(phrasesYaml?: string): string {
	const dir = tempDir('keyword-run');
	writeFileSync(join(dir, 'phrases.yaml'), phrasesYaml ?? readFileSync(join(PHRASES_FIXTURE, 'run/phrases.yaml'), 'utf8'));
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

function phrases(): PhrasesFile {
	return loadYaml(readFileSync(join(PHRASES_FIXTURE, 'run/phrases.yaml'), 'utf8')) as PhrasesFile;
}

function pagePlan(): { routes: PlanRoute[] } {
	return loadYaml(readFileSync(join(IA_FIXTURE, 'page-plan.yaml'), 'utf8')) as { routes: PlanRoute[] };
}

function locationCode(readPlace: string): number {
	const rows = (JSON.parse(readFileSync(LOCATIONS_FILE, 'utf8')) as {
		tasks: { result: { location_name: string; location_code: number }[] }[];
	}).tasks.flatMap((task) => task.result);
	const codes = new Set(rows.filter((row) => row.location_name === readPlace).map((row) => row.location_code));
	expect(codes.size).toBe(1);
	return [...codes][0]!;
}

function settings(): Record<string, { value: number; source: string }> {
	return loadYaml(readFileSync(SETTINGS_FILE, 'utf8')) as Record<string, { value: number; source: string }>;
}

// ---- stub fetch ----

interface StubCall {
	url: string;
	headers: Record<string, string>;
}

// Serves the sitemap plus a per-URL handler map; `sitemapXml` may be a urlset
// or a sitemapindex whose children are served from `children`.
function stubFetch(opts: {
	sitemapXml?: string;
	children?: Record<string, string>;
	pages?: Record<string, AuditPageResult | ((url: string) => AuditPageResult)>;
	fail?: (url: string) => void;
}): { fetchPage: AuditFetch; calls: StubCall[] } {
	const calls: StubCall[] = [];
	const fetchPage: AuditFetch = async (url: string, init?: { headers?: Record<string, string> }) => {
		calls.push({ url, headers: init?.headers ?? {} });
		opts.fail?.(url);
		const { pathname } = new URL(url);
		if (pathname === '/sitemap.xml' && opts.sitemapXml !== undefined) {
			return { finalUrl: url, status: 200, contentType: 'application/xml', body: opts.sitemapXml };
		}
		const child = opts.children?.[pathname];
		if (child !== undefined) return { finalUrl: url, status: 200, contentType: 'application/xml', body: child };
		const page = opts.pages?.[pathname];
		if (page !== undefined) return typeof page === 'function' ? page(url) : page;
		return { finalUrl: url, status: 404, contentType: 'text/html', body: '<html>404</html>' };
	};
	return { fetchPage, calls };
}

function sitemapFor(pathnames: string[]): string {
	const locs = pathnames.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('');
	return `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs}</urlset>`;
}

// Sitemap with every planned route live, `/` and `/about/` exercising the
// one-trailing-slash rule, one planned route absent, one unplanned URL added.
const PLANNED_ABSENT = '/bed-bugs/buffalo-ny';
const UNPLANNED_LIVE = '/unplanned-live-page';
function buffaloSitemap(): { xml: string; livePlanned: string[] } {
	const routes = pagePlan().routes.map((route) => route.route);
	const livePlanned = routes.filter((route) => route !== PLANNED_ABSENT);
	const pathnames = livePlanned.map((route) => (route === '/about' ? '/about/' : route));
	pathnames.push(UNPLANNED_LIVE);
	return { xml: sitemapFor(pathnames), livePlanned };
}

async function runPlan(opts: Partial<Parameters<typeof planAudit>[0]> = {}): Promise<PlanAuditResult & { calls: StubCall[] }> {
	const { xml } = buffaloSitemap();
	const { fetchPage, calls } = stubFetch({ sitemapXml: xml, pages: {} });
	const result = await planAudit({
		site: SITE,
		keywordRun: assembleKeywordRun(),
		iaRun: assembleIaRun(),
		business: assembleBusiness(),
		serpList: LOCATIONS_FILE,
		outRoot: tempDir('out'),
		fetchPage,
		now: new Date('2026-11-21T05:00:00Z'),
		...opts,
	});
	return { ...result, calls };
}

type Run = PlanAuditResult & { calls: StubCall[] };

function readJson(file: string): unknown {
	return JSON.parse(readFileSync(file, 'utf8')) as unknown;
}

// ---- tests ----

describe('criterion 1: task files the real commands accept', () => {
	test('serp.json holds one desktop depth-10 task per distinct (term, location_code) over homepage.term and services[].head_term', async () => {
		const run = (await runPlan()) as Run;
		const ph = phrases();
		const expected: Record<string, unknown>[] = [];
		for (const office of ph.offices) {
			const code = locationCode(office.read_place);
			const terms = new Set([ph.homepage.term, ...office.services.map((s) => s.head_term)]);
			for (const term of terms) {
				expected.push({ keyword: term, location_code: code, language_code: 'en', device: 'desktop', depth: 10 });
			}
		}
		const written = readJson(join(run.runDir, 'tasks/serp.json')) as Record<string, unknown>[];
		expect(written).toHaveLength(39);
		expect(written).toEqual(expect.arrayContaining(expected.map((t) => expect.objectContaining(t))));
		expect(written).toHaveLength(expected.length);
		const pairs = written.map((t) => `${t.keyword}|${t.location_code}`);
		expect(new Set(pairs).size).toBe(pairs.length);
	});

	test('[ral-c7] serp tasks send the language from phrases.yaml, not from the saved answer manifests (research-any-language criterion 7)', async () => {
		const mutated = dumpYaml({ ...phrases(), language_code: 'hr' });
		const run = (await runPlan({ keywordRun: assembleKeywordRun(mutated) })) as Run;
		const written = readJson(join(run.runDir, 'tasks/serp.json')) as Record<string, unknown>[];
		expect(written.length).toBeGreaterThan(0);
		for (const task of written) expect(task.language_code, 'serp task language').toBe('hr');
	});

	test('business-info.json holds one place_id:<id> task per office at its location_code', async () => {
		const run = (await runPlan()) as Run;
		const gbp = loadYaml(readFileSync(join(BUSINESS_FIXTURE, 'facts/gbp-profiles.yaml'), 'utf8')) as { offices: GbpOffice[] };
		const written = readJson(join(run.runDir, 'tasks/business-info.json')) as Record<string, unknown>[];
		const expected = gbp.offices.map((office) => {
			const ph = phrases().offices.find((o) => o.office === office.name)!;
			return { keyword: `place_id:${office.place_id}`, location_code: locationCode(ph.read_place), language_code: 'en' };
		});
		expect(written).toEqual(expect.arrayContaining(expected.map((t) => expect.objectContaining(t))));
		expect(written).toHaveLength(3);
	});
});

describe('criterion 3: pages fetched once through the replaceable fetch', () => {
	test('index.json records all six fields per URL, including a 403 and a redirect, never dropped', async () => {
		const before = new Date();
		const { xml, livePlanned } = buffaloSitemap();
		const redirects = new Map<string, string>([['/', `${SITE}/en/`]]);
		const blocked = new Set<string>(['/contact']);
		const { fetchPage, calls } = stubFetch({
			sitemapXml: xml,
			pages: {},
			fail: () => {},
		});
		const outerCalls: StubCall[] = [];
		const wrapped: AuditFetch = async (url, init) => {
			outerCalls.push({ url, headers: init?.headers ?? {} });
			const { pathname } = new URL(url);
			if (pathname === '/sitemap.xml') return fetchPage(url, init);
			if (redirects.has(pathname)) {
				return { finalUrl: redirects.get(pathname)!, status: 200, contentType: 'text/html', body: '<html>redir</html>' };
			}
			if (blocked.has(pathname)) {
				return { finalUrl: url, status: 403, contentType: 'text/html', body: '<html>forbidden</html>' };
			}
			return fetchPage(url, init);
		};
		const run = (await runPlan({ fetchPage: wrapped })) as Run;
		void calls;
		const pageCalls = outerCalls.filter((call) => new URL(call.url).pathname !== '/sitemap.xml');
		expect(pageCalls).toHaveLength(livePlanned.length);
		expect(new Set(pageCalls.map((call) => call.url)).size).toBe(livePlanned.length);
		// The fetch must request the published sitemap URL, not a rewritten one:
		// `/about` is published as `/about/` (the only loc whose pathname differs
		// from the planned route), so `${SITE}/about/` must appear exactly once
		// and `${SITE}/about` never.
		expect(pageCalls.filter((call) => call.url === `${SITE}/about/`)).toHaveLength(1);
		expect(pageCalls.find((call) => call.url === `${SITE}/about`)).toBeUndefined();
		const index = readJson(join(run.runDir, 'pages/index.json')) as {
			requested_url: string;
			final_url: string | null;
			status: number | null;
			content_type: string | null;
			captured_at: string;
			file: string | null;
		}[];
		const after = new Date();
		expect(index).toHaveLength(livePlanned.length);

		const root = index.find((row) => row.requested_url === `${SITE}/`)!;
		expect(root.status).toBe(200);
		expect(root.final_url).toBe(`${SITE}/en/`);
		expect(root.file).toBeTruthy();
		expect(existsSync(join(run.runDir, root.file!))).toBe(true);

		const forbidden = index.find((row) => new URL(row.requested_url).pathname === '/contact')!;
		expect(forbidden.status).toBe(403);
		expect(forbidden.final_url).toBe(`${SITE}/contact`);

		const absent = index.find((row) => row.requested_url.includes(PLANNED_ABSENT));
		expect(absent).toBeUndefined();
		const unplanned = index.find((row) => row.requested_url.includes(UNPLANNED_LIVE));
		expect(unplanned).toBeUndefined();

		const requested = index.map((row) => row.requested_url);
		expect(new Set(requested).size).toBe(livePlanned.length);
		const published = new Set(livePlanned.map((p) => `${SITE}${p === '/about' ? '/about/' : p}`));
		for (const row of index) {
			expect(published).toContain(row.requested_url);
			const captured = new Date(row.captured_at);
			expect(captured.getTime()).not.toBeNaN();
			expect(captured.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);
			expect(captured.getTime()).toBeLessThanOrEqual(after.getTime() + 1000);
			expect(row.content_type).toBe('text/html');
		}
	});
});

describe('criterion 4: halts before any task file is written', () => {
	// Criterion 4 is not satisfied by the error alone: a named refusal must
	// also leave no task file. expectHalt checks `outRoot` is still empty for
	// every halt that fires before the run folder exists; for the seeded
	// RUN_FOLDER_EXISTS case the run folder is pre-created, so callers use
	// expectHaltAfterRunFolder and assert on the seeded folder's contents.
	async function expectHalt(opts: Parameters<typeof planAudit>[0], pattern: RegExp): Promise<string> {
		try {
			await planAudit(opts);
		} catch (error) {
			expect(error).toBeInstanceOf(AuditPlanError);
			const message = (error as Error).message;
			expect(message).toMatch(pattern);
			expect(readdirSync(opts.outRoot), `outRoot ${opts.outRoot} after ${message}`).toEqual([]);
			return message;
		}
		throw new Error('planAudit did not halt');
	}

	async function expectHaltAfterRunFolder(opts: Parameters<typeof planAudit>[0], pattern: RegExp): Promise<string> {
		try {
			await planAudit(opts);
		} catch (error) {
			expect(error).toBeInstanceOf(AuditPlanError);
			const message = (error as Error).message;
			expect(message).toMatch(pattern);
			return message;
		}
		throw new Error('planAudit did not halt');
	}

	function baseOpts(outRoot: string): Parameters<typeof planAudit>[0] {
		return {
			site: SITE,
			keywordRun: assembleKeywordRun(),
			iaRun: assembleIaRun(),
			business: assembleBusiness(),
			serpList: LOCATIONS_FILE,
			outRoot,
			fetchPage: stubFetch({ sitemapXml: sitemapFor([]) }).fetchPage,
			now: new Date('2026-11-21T05:00:00Z'),
		};
	}

	test('a target run folder already holding plan.json halts before any write', async () => {
		const outRoot = tempDir('out');
		const runDir = join(outRoot, 'buffaloexterminators.test', '2026-11-21T05-00-00Z');
		mkdirSync(runDir, { recursive: true });
		writeFileSync(join(runDir, 'plan.json'), '{}');
		await expectHaltAfterRunFolder(baseOpts(outRoot), /RUN_FOLDER_EXISTS|plan\.json/);
		expect(readdirSync(runDir)).toEqual(['plan.json']);
	});

	test('overlapping audits for the same run folder have one writer', async () => {
		const options: Parameters<typeof planAudit>[0] = baseOpts(tempDir('out'));
		const results: PromiseSettledResult<PlanAuditResult>[] = await Promise.allSettled([
			planAudit(options),
			planAudit(options),
		]);
		expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
		const failures: PromiseRejectedResult[] = results.filter((result) => result.status === 'rejected');
		expect(failures).toEqual([
			{ status: 'rejected', reason: expect.objectContaining({ message: expect.stringContaining('RUN_FOLDER_EXISTS') }) },
		]);
	});

	test('[ral-c7] a phrases.yaml without a language halts before any task file and says to rerun full keyword research (research-any-language criterion 7)', async () => {
		const ph = phrases() as PhrasesFile & { language_code?: string };
		delete ph.language_code;
		const outRoot = tempDir('out');
		await expectHalt({ ...baseOpts(outRoot), keywordRun: assembleKeywordRun(dumpYaml(ph)) }, /rerun full keyword research/);
	});

	test('an expected spend over the command cap halts showing both values', async () => {
		const ph = phrases();
		const services = Array.from({ length: 501 }, (_, i) => ({ service: `svc-${i}`, head_term: `term-${i}`, volume: 10 }));
		const mutated = dumpYaml({ ...ph, offices: ph.offices.map((o, i) => (i === 0 ? { ...o, services } : o)) });
		const outRoot = tempDir('out');
		const message = await expectHalt(
			{ ...baseOpts(outRoot), keywordRun: assembleKeywordRun(mutated) },
			/CAP_EXCEEDED: serp/,
		);
		expect(message).toContain('$1.056');
		expect(message).toMatch(/cap \$1/);
	});
});

describe('criterion 5: printed plan mirrors plan.json and answers/ is empty', () => {

	test('summary lines carry count, expected spend, cap and source per command, plus fetch list and run path', async () => {
		const run = (await runPlan()) as Run;
		const plan = readJson(join(run.runDir, 'plan.json')) as {
			commands: Record<string, { task_count: number; unit_price_usd?: number; expected_spend_usd: number; cap_usd: number; price_source?: string; source: string }>;
			fetch_list: string[];
		};
		const lines = renderSummary(run);
		expect(lines[0]).toBe(`run folder: ${run.runDir}`);
		// Each command's printed line must carry its own count, expected spend,
		// cap and both sources read from plan.json — a dropped amount or source
		// on one line cannot hide in the whole text. The numbers are parsed
		// from the line and compared numerically: substring matching accepts a
		// longer number (`cap $10` contains `cap $1`), which a mutated print
		// proved.
		for (const [name, command] of Object.entries(plan.commands)) {
			const line = lines.find((l) => l.startsWith(`${name}: `))!;
			expect(line, `line for ${name}`).toBeDefined();
			expect(Number(line.match(/(\d+) tasks/)?.[1])).toBe(command.task_count);
			expect(Number(line.match(/expected \$([\d.]+)/)?.[1])).toBe(command.expected_spend_usd);
			expect(Number(line.match(/cap \$([\d.]+)/)?.[1])).toBe(command.cap_usd);
			expect(line).toContain(command.price_source!);
			expect(line).toContain(command.source);
		}
		const fetchIndex = lines.indexOf('fetch list:');
		expect(fetchIndex).toBeGreaterThan(0);
		const printed = lines.slice(fetchIndex + 1).map((l) => l.trim());
		expect(printed).toEqual(plan.fetch_list);
	});

	test('plan.json holds the same command values and answers/ exists empty', async () => {
		const run = (await runPlan()) as Run;
		const s = settings();
		const plan = readJson(join(run.runDir, 'plan.json')) as {
			commands: Record<string, { task_count: number; expected_spend_usd: number; cap_usd: number; source: string }>;
		};
		expect(plan.commands['serp']!.task_count).toBe(39);
		expect(plan.commands['serp']!.expected_spend_usd).toBeCloseTo(0.078, 6);
		expect(plan.commands['serp']!.cap_usd).toBe(s['serp_max_cost_usd']!.value);
		expect(plan.commands['serp']!.source).toBe(s['serp_max_cost_usd']!.source);
		expect(plan.commands['business-info']!.task_count).toBe(3);
		expect(plan.commands['business-info']!.expected_spend_usd).toBeCloseTo(0.0162, 6);
		expect(plan.commands['business-info']!.cap_usd).toBe(s['business_info_max_cost_usd']!.value);
		expect(plan.commands['business-info']!.source).toBe(s['business_info_max_cost_usd']!.source);
		const answers = join(run.runDir, 'answers');
		expect(existsSync(answers)).toBe(true);
		expect(readdirSync(answers)).toEqual([]);
	});
});

describe('sitemap index (design open question)', () => {
	test('a sitemapindex is followed one level into its children', async () => {
		const index = `<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${SITE}/sitemap-pages.xml</loc></sitemap></sitemapindex>`;
		const { xml } = buffaloSitemap();
		const children = { '/sitemap-pages.xml': xml };
		const { fetchPage } = stubFetch({ sitemapXml: index, children, pages: {} });
		const run = (await runPlan({ fetchPage })) as Run;
		const plan = readJson(join(run.runDir, 'plan.json')) as { routes: { status: string }[] };
		const live = plan.routes.filter((r) => r.status === 'live-and-planned');
		expect(live.length).toBe(82);
	});
});
