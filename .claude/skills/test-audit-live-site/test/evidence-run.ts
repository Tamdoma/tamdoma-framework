// Run-folder assembly for build-evidence tests: committed fixture files are
// assembled into the <run> layout the leaf's brief/design defines, never the
// fixtures' own shapes (keyword run's run/ + answers/, plan-audit's plan.json).
// Real manifests are produced by driving the real `serp` and `business-info`
// integration commands through a stub transport replaying the committed
// recordings; hand-written manifests cover states no recording holds.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load as loadYaml } from 'js-yaml';
import type { IntegrationConfig, IntegrationContext } from '../../../../integrations/_internal/types';
import dataforseo from '../../../../integrations/dataforseo/index';
import { setDataforseoRuntimeForTests } from '../../../../integrations/dataforseo/shared';
import { writeEvidence } from '../scripts/build-evidence';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const REPO = resolve(HERE, '..', '..', '..', '..');
export const DATAFORSEO_FIXTURES = join(REPO, 'integrations/tests/fixtures/dataforseo');
export const PHRASES_RUN = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml');
export const PAGE_PLAN = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml');
export const BUSINESS_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/buffalo/business');
export const SITE = 'https://buffaloexterminators.test';

const tempDirs: string[] = [];

export function tempDir(prefix: string): string {
	const dir = mkdtempSync(join(tmpdir(), `audit-evidence-${prefix}-`));
	tempDirs.push(dir);
	return dir;
}

export function cleanupTempDirs(): void {
	setDataforseoRuntimeForTests(null);
	for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
}

export function readJson<T = Record<string, unknown>>(file: string): T {
	return JSON.parse(readFileSync(file, 'utf8')) as T;
}

// ---- task inputs read back out of the committed recordings ----

const SERP_TASK_KEYS = ['keyword', 'location_code', 'location_name', 'language_code', 'device', 'os', 'depth'] as const;
const BIZ_TASK_KEYS = ['keyword', 'location_name', 'location_code', 'language_code', 'tag'] as const;

function recordedTask(fixtureFile: string, keys: readonly string[]): Record<string, unknown> {
	const data = readJson(join(DATAFORSEO_FIXTURES, fixtureFile)).tasks[0].data as Record<string, unknown>;
	const task: Record<string, unknown> = {};
	for (const key of keys) if (key in data) task[key] = data[key];
	return task;
}

export function serpRecordedTask(): Record<string, unknown> {
	return recordedTask('serp-live.json', SERP_TASK_KEYS);
}

export function bizRecordedTask(office: 'buffalo' | 'niagara-falls' | 'sanborn'): Record<string, unknown> {
	return recordedTask(`business-info-buffalo-exterminators-${office}-ny.json`, BIZ_TASK_KEYS);
}

export const BIZ_FIXTURES: Record<'buffalo' | 'niagara-falls' | 'sanborn', string> = {
	buffalo: 'business-info-buffalo-exterminators-buffalo-ny.json',
	'niagara-falls': 'business-info-buffalo-exterminators-niagara-falls-ny.json',
	sanborn: 'business-info-buffalo-exterminators-sanborn-ny.json',
};

// ---- plan.json assembled like audit-plan's output ----

export interface PhrasesFile {
	homepage: { term: string };
	offices: { office: string; read_place: string; services: { service: string; head_term: string; volume: number }[] }[];
}

export function phrases(): PhrasesFile {
	return loadYaml(readFileSync(PHRASES_RUN, 'utf8')) as PhrasesFile;
}

export function locationCode(readPlace: string): number {
	const rows = (readJson(join(DATAFORSEO_FIXTURES, 'locations-us.json')) as {
		tasks: { result: { location_name: string; location_code: number }[] }[];
	}).tasks.flatMap((task) => task.result);
	const codes = new Set(rows.filter((row) => row.location_name === readPlace).map((row) => row.location_code));
	if (codes.size !== 1) throw new Error(`fixture read_place ${readPlace} resolves to ${codes.size} codes`);
	return [...codes][0]!;
}

interface GbpOffice {
	name: string;
	place_id: string;
}

export function gbpOffices(): GbpOffice[] {
	const yaml = loadYaml(readFileSync(join(BUSINESS_FIXTURE, 'facts/gbp-profiles.yaml'), 'utf8')) as { offices: GbpOffice[] };
	return yaml.offices;
}

interface PlanRouteInput {
	route: string;
	keyword?: string;
	page_role?: string;
	pages?: string[];
	services?: string[];
	office?: string;
	offices?: { office: string }[];
	parent?: { route: string };
}

export interface RouteRow {
	route: string;
	keyword: string;
	services: string[];
	office: string | null;
	status: string;
}

export const NO_PHRASE = 'no phrase planned';

// plan-audit's route rule on the committed page plan: office from the route's own office, else the
// landing entry holding city/<city> for a city/<city>/<service> key, else its own offices[], else the
// parent.route walk; keyword '-' or absent -> 'no phrase planned'; status from the given live pathnames.
// Copied, not imported: this expected result stays independent of the code under test.
const plannedOfficeOf = (entry: PlanRouteInput, planned: readonly PlanRouteInput[]): string | undefined => {
	if (entry.office !== undefined) return entry.office;
	const city: string | undefined = (entry.pages ?? [])
		.map((page: string): string | undefined => /^city\/([^/]+)\/[^/]+$/.exec(page)?.[1])
		.find((value: string | undefined): boolean => value !== undefined);
	if (city !== undefined) {
		const landingOffice: string | undefined = planned.find(
			(route: PlanRouteInput): boolean => route.page_role === 'gbp_landing_page' && (route.pages ?? []).includes(`city/${city}`),
		)?.offices?.[0]?.office;
		if (landingOffice !== undefined) return landingOffice;
	}
	const ownOffice: string | undefined = entry.offices?.[0]?.office;
	if (ownOffice !== undefined) return ownOffice;
	if (entry.parent === undefined) return undefined;
	const parent: PlanRouteInput | undefined = planned.find((route: PlanRouteInput): boolean => route.route === entry.parent!.route);
	return parent === undefined ? undefined : plannedOfficeOf(parent, planned);
};

export function defaultRoutes(livePathnames: string[], plannedOnly = false): RouteRow[] {
	const strip = (pathname: string) => (pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname);
	const planned = (loadYaml(readFileSync(PAGE_PLAN, 'utf8')) as { routes: PlanRouteInput[] }).routes;
	const liveSet = new Set(livePathnames.map(strip));
	const plannedRows: RouteRow[] = planned.map((route) => ({
		route: strip(route.route),
		keyword: typeof route.keyword === 'string' && route.keyword !== '-' ? route.keyword : NO_PHRASE,
		services: route.services ?? [],
		office: plannedOfficeOf(route, planned) ?? null,
		status: liveSet.has(strip(route.route)) ? 'live-and-planned' : 'planned-not-live',
	}));
	const plannedSet = new Set(plannedRows.map((route) => route.route));
	const extraRows: RouteRow[] = livePathnames
		.map(strip)
		.filter((pathname) => !plannedSet.has(pathname))
		.map((pathname) => ({ route: pathname, keyword: NO_PHRASE, services: [], office: null, status: 'live-not-planned' }));
	return plannedOnly ? plannedRows : [...plannedRows, ...extraRows];
}

export interface PackTask {
	term: string;
	office: string;
	location_code: number;
}

export function defaultPackTasks(): PackTask[] {
	const ph = phrases();
	return ph.offices.flatMap((office) =>
		[ph.homepage.term, ...office.services.map((service) => service.head_term)].map((term) => ({
			term,
			office: office.office,
			location_code: locationCode(office.read_place),
		})),
	);
}

export interface RunSpec {
	site?: string;
	offices?: { office: string; read_place: string; location_code: number; place_id: string; homepage_term: string }[];
	serviceRows?: { office: string; service: string; head_term: string; volume: number | null }[];
	routes?: RouteRow[];
	packTasks?: PackTask[];
	business?: string;
	pages?: PageIndexRowInput[];
	pageBodies?: Record<string, string>;
}

export interface PageIndexRowInput {
	requested_url: string;
	final_url?: string | null;
	status: number | null;
	content_type?: string | null;
	captured_at?: string;
	file?: string | null;
	error?: string;
}

export interface RunRef {
	runDir: string;
	business: string;
	writeManifest(rows: ManifestRowInput[], opts?: { name?: string; endpoint?: string }): string;
	writeAnswer(file: string, body: unknown): void;
}

export interface ManifestRowInput {
	task?: Record<string, unknown>;
	endpoint?: string;
	fingerprint?: string;
	file?: string;
	state: 'pending' | 'answered' | 'reused' | 'failed' | 'skipped';
	time?: string;
	http_status?: number;
	task_status?: number;
	cost?: number | null;
	attempts?: { time?: string; cost: number | null; http_status?: number; task_status?: number; error?: string }[];
	error?: string;
	reused?: boolean;
}

let manifestSeq = 0;

function defaultOffices(): RunSpec['offices'] {
	const ph = phrases();
	const gbp = new Map(gbpOffices().map((office) => [office.name, office.place_id]));
	return ph.offices.map((office) => ({
		office: office.office,
		read_place: office.read_place,
		location_code: locationCode(office.read_place),
		place_id: gbp.get(office.office)!,
		homepage_term: ph.homepage.term,
	}));
}

export function writeRun(spec: RunSpec = {}): RunRef {
	const runDir = join(tempDir('run'), 'run');
	mkdirSync(join(runDir, 'answers'), { recursive: true });
	mkdirSync(join(runDir, 'pages'), { recursive: true });
	const business = spec.business ?? tempDir('business');
	if (spec.business === undefined) cpSync(BUSINESS_FIXTURE, business, { recursive: true });
	const livePathnames = spec.routes === undefined ? [] : [];
	const offices = spec.offices ?? defaultOffices();
	const plan = {
		language_code: 'en',
		offices,
		service_rows:
			spec.serviceRows ??
			phrases().offices.flatMap((office) =>
				office.services.map((service) => ({
					office: office.office,
					service: service.service,
					head_term: service.head_term,
					volume: service.volume,
				})),
			),
		routes: spec.routes ?? defaultRoutes(livePathnames),
		pack_tasks: spec.packTasks ?? defaultPackTasks(),
		fetch_list: (spec.pages ?? []).map((page) => page.requested_url),
		commands: {},
	};
	const site = spec.site ?? SITE;
	writeFileSync(join(runDir, 'inputs.json'), JSON.stringify({ site, keyword_run: 'keyword-run', ia_run: 'ia-run', business, serp_list: 'serp-list' }, null, 2));
	writeFileSync(join(runDir, 'plan.json'), JSON.stringify(plan, null, 2));
	const pages = (spec.pages ?? []).map((page, index) => {
		const file = page.file !== undefined ? page.file : page.status === 200 ? `pages/${index}.html` : null;
		return {
			requested_url: page.requested_url,
			final_url: page.final_url === undefined ? (page.status === null ? null : page.requested_url) : page.final_url,
			status: page.status,
			content_type: page.content_type === undefined ? (page.status === 200 ? 'text/html' : 'text/html') : page.content_type,
			captured_at: page.captured_at ?? '2026-11-15T22:00:00Z',
			file,
			...(page.error !== undefined ? { error: page.error } : {}),
		};
	});
	writeFileSync(join(runDir, 'pages/index.json'), JSON.stringify(pages, null, 2));
	for (const [file, body] of Object.entries(spec.pageBodies ?? {})) {
		writeFileSync(join(runDir, file), body);
	}
	for (const page of pages) {
		if (page.file !== null && !(spec.pageBodies ?? {})[page.file]) {
			writeFileSync(join(runDir, page.file), '<html><head><title>stub</title></head><body>stub</body></html>');
		}
	}
	return {
		runDir,
		business,
		writeManifest(rows, opts) {
			manifestSeq += 1;
			const endpoint = opts?.endpoint ?? 'serp/google/organic/live/advanced';
			const manifest = {
				integration: 'dataforseo',
				profile: 'local',
				created: '2026-11-15T22:00:00Z',
				totals: {
					spent: rows.flatMap((row) => row.attempts ?? []).reduce((sum, attempt) => sum + (attempt.cost ?? 0), 0),
					highest_single_cost: Math.max(
						0,
						...rows.flatMap((row) => row.attempts ?? []).map((attempt) => attempt.cost ?? 0),
					),
					cost_state: rows.flatMap((row) => row.attempts ?? []).some((attempt) => attempt.cost === null) ? 'lower_bound' : 'exact',
				},
				tasks: rows.map((row, index) => ({
					task: row.task ?? {},
					endpoint: row.endpoint ?? endpoint,
					fingerprint: row.fingerprint ?? `fp${index}`,
					...(row.file !== undefined ? { file: row.file } : {}),
					state: row.state,
					...(row.time !== undefined ? { time: row.time } : {}),
					...(row.http_status !== undefined ? { http_status: row.http_status } : {}),
					...(row.task_status !== undefined ? { task_status: row.task_status } : {}),
					cost: row.cost !== undefined ? row.cost : (row.attempts ?? []).filter((a) => a.cost !== null).at(-1)?.cost ?? null,
					attempts: row.attempts ?? [],
					...(row.error !== undefined ? { error: row.error } : {}),
					...(row.reused !== undefined || row.state === 'reused' ? { reused: row.reused ?? true } : {}),
				})),
			};
			const name = opts?.name ?? `manifest-20261115T22${String(manifestSeq).padStart(4, '0')}.000-test${manifestSeq}.json`;
			writeFileSync(join(runDir, 'answers', name), JSON.stringify(manifest, null, 2));
			return name;
		},
		writeAnswer(file, body) {
			writeFileSync(join(runDir, 'answers', file), JSON.stringify(body));
		},
	};
}

// ---- replay through the real commands ----

function stubTransport(bodyFor: (body: unknown[], url: string) => string): void {
	setDataforseoRuntimeForTests({
		fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
			const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown[]) : [];
			return new Response(bodyFor(body, url), { status: 200, headers: { 'content-type': 'application/json' } });
		}) as typeof fetch,
		sleep: async () => {},
	});
}

function ctx(input: string, out: string): IntegrationContext {
	const config: IntegrationConfig = {
		integration: 'dataforseo',
		status: 'active',
		profiles: { local: { credentials: { api_key_env: 'DATAFORSEO_PASSWORD' } } },
		commands: ['serp', 'business-info'],
	};
	return {
		integration: 'dataforseo',
		profile: 'local',
		args: { input, out, 'max-cost': 10 },
		artifactDir: tempDir('artifact'),
		apiKey: 'stub-password',
		envValues: { DATAFORSEO_LOGIN: 'stub-login', DATAFORSEO_PASSWORD: 'stub-password' },
		settings: {},
		missingCredentialEnv: null,
		config,
	};
}

// The recorded task files: serp replays serp-live.json under its own recorded
// task inputs; business-info replays each office fixture under its own inputs.
export async function replay(run: RunRef, opts: { serp?: boolean | Record<string, unknown>[]; biz?: ('buffalo' | 'niagara-falls' | 'sanborn')[] } = {}): Promise<void> {
	const serpTasks = opts.serp === undefined || opts.serp === true ? [serpRecordedTask()] : opts.serp === false ? [] : opts.serp;
	const bizOffices = opts.biz ?? ['buffalo', 'niagara-falls', 'sanborn'];
	const outDir = join(run.runDir, 'answers');
	const fixtureText = (name: string) => readFileSync(join(DATAFORSEO_FIXTURES, name), 'utf8');
	const bizByKeyword = new Map(
		bizOffices.map((name) => [String(bizRecordedTask(name).keyword), name] as const),
	);
	stubTransport((body, url) => {
		const task = body[0] as Record<string, unknown>;
		if (url.includes('business_data/google/my_business_info/live')) {
			return fixtureText(BIZ_FIXTURES[bizByKeyword.get(String(task.keyword)) ?? bizOffices[0]!]);
		}
		return fixtureText('serp-live.json');
	});
	if (serpTasks.length > 0) {
		const dir = tempDir('tasks');
		const input = join(dir, 'serp.json');
		writeFileSync(input, JSON.stringify(serpTasks));
		await dataforseo.commands.serp!(ctx(input, outDir));
	}
	if (bizOffices.length > 0) {
		const dir = tempDir('tasks');
		const input = join(dir, 'business-info.json');
		writeFileSync(input, JSON.stringify(bizOffices.map((name) => bizRecordedTask(name))));
		await dataforseo.commands['business-info']!(ctx(input, outDir));
	}
}

export interface EvidenceDoc {
	rows: { id: string; kind: string; [key: string]: unknown }[];
}

export function build(run: RunRef): EvidenceDoc {
	writeEvidence(run.runDir);
	return readJson(join(run.runDir, 'evidence.json')) as EvidenceDoc;
}
