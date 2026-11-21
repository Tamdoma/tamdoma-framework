// Builds one live-site-audit run folder from existing records, with no paid call.
//
// Usage: bun plan-audit.ts --site <url> --keyword-run <dir> --ia-run <dir> --business <dir> --serp-list <file> --out-root <dir>
// Reads <keyword-run>/phrases.yaml + <keyword-run>/answers/manifest-*.json, <ia-run>/page-plan.yaml,
// <business>/facts/gbp-profiles.yaml and the SERP locations list; writes <out-root>/<site-slug>/<UTC timestamp>/
// holding inputs.json, plan.json, tasks/serp.json, tasks/business-info.json, pages/<n>.html + pages/index.json
// and an empty answers/. Prints the run folder, task counts, expected spend, caps and the fetch list.
// Exit 1 `plan-audit: <CODE>: <detail>` on a refusal; exit 2 on bad usage.

import {
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { load as loadYaml } from 'js-yaml';

export class AuditPlanError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'AuditPlanError';
	}
}

export interface AuditPageResult {
	finalUrl: string | null;
	status: number | null;
	contentType: string | null;
	body: string | null;
}

export type AuditFetch = (
	url: string,
	init?: { headers?: Record<string, string> },
) => Promise<AuditPageResult>;

interface PhrasesService {
	service: string;
	head_term: string;
	volume: number | null;
}

interface PhrasesOffice {
	office: string;
	read_place: string;
	services: PhrasesService[];
}

interface PhrasesFile {
	area?: unknown;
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

interface Setting {
	value: number;
	source: string;
}

interface Settings {
	serp_unit_price_usd: Setting;
	serp_max_cost_usd: Setting;
	business_info_unit_price_usd: Setting;
	business_info_max_cost_usd: Setting;
}

export interface CommandPlan {
	command: string;
	task_count: number;
	unit_price_usd: number;
	expected_spend_usd: number;
	cap_usd: number;
	price_source: string;
	source: string;
}

export interface PlanAuditResult {
	runDir: string;
	language_code: string;
	offices: { office: string; read_place: string; location_code: number; place_id: string; homepage_term: string }[];
	service_rows: { office: string; service: string; head_term: string; volume: number | null }[];
	routes: { route: string; keyword: string; services: string[]; office: string | null; status: string }[];
	pack_tasks: { term: string; office: string; location_code: number }[];
	fetch_list: string[];
	serpTasks: Record<string, unknown>[];
	businessTasks: Record<string, unknown>[];
	commands: Record<string, CommandPlan>;
	plan: Record<string, unknown>;
}

export interface PlanAuditOptions {
	site: string;
	keywordRun: string;
	iaRun: string;
	business: string;
	serpList: string;
	outRoot: string;
	fetchPage?: AuditFetch;
	now?: Date;
}

const USER_AGENT = 'tamdoma-live-site-audit/1.0';
const NO_PHRASE = 'no phrase planned';
const SKILL_DIR = fileURLToPath(new URL('..', import.meta.url));
const SETTINGS_FILE = join(SKILL_DIR, 'data/settings.yaml');
const REDIRECT_STATUS: ReadonlySet<number> = new Set([301, 302, 303, 307, 308]);
const MAX_SITEMAP_REDIRECTS: number = 20;

async function readPageResponse(response: Response): Promise<AuditPageResult> {
	const text: string = await response.text();
	return {
		finalUrl: response.url,
		status: response.status,
		contentType: response.headers.get('content-type'),
		body: text === '' ? null : text,
	};
}

const defaultFetch: AuditFetch = async (url, init) =>
	readPageResponse(await fetch(url, { redirect: 'follow', headers: init?.headers }));

function isAuditOrigin(url: URL, origin: string): boolean {
	return url.origin === origin && (url.protocol === 'http:' || url.protocol === 'https:');
}

const defaultSitemapFetch: AuditFetch = async (url, init) => {
	let target: URL = new URL(url);
	const origin: string = target.origin;
	for (let redirects: number = 0; redirects <= MAX_SITEMAP_REDIRECTS; redirects += 1) {
		const response: Response = await fetch(target.href, { redirect: 'manual', headers: init?.headers });
		const location: string | null = response.headers.get('location');
		if (location === null || !REDIRECT_STATUS.has(response.status)) return readPageResponse(response);
		await response.body?.cancel();
		target = new URL(location, target);
		if (!isAuditOrigin(target, origin)) throw new Error(`redirect leaves the audit origin ${origin}: ${target.href}`);
	}
	throw new Error(`sitemap exceeds ${MAX_SITEMAP_REDIRECTS} redirects`);
};

function refuse(code: string, detail: string): never {
	throw new AuditPlanError(`${code}: ${detail}`);
}

function requireFile(file: string, code = 'MISSING_INPUT'): string {
	if (!existsSync(file)) refuse(code, file);
	return file;
}

function readYaml<T>(file: string): T {
	requireFile(file);
	try {
		return loadYaml(readFileSync(file, 'utf8')) as T;
	} catch (error) {
		if (error instanceof AuditPlanError) throw error;
		refuse('INVALID_INPUT', `${file}: ${(error as Error).message}`);
	}
	throw new Error('unreachable');
}

function siteSlug(site: string): string {
	const url = ((): URL => {
		try {
			return new URL(site.includes('://') ? site : `https://${site}`);
		} catch {
			refuse('INVALID_SITE_URL', site);
		}
		throw new Error('unreachable');
	})();
	return url.hostname.toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9.-]/g, '-');
}

function runStamp(now: Date): string {
	return `${now.toISOString().slice(0, 19).replace(/:/g, '-')}Z`;
}

function stripOneSlash(pathname: string): string {
	return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

function readLocations(serpList: string): Map<string, Set<number>> {
	requireFile(serpList);
	const parsed = JSON.parse(readFileSync(serpList, 'utf8')) as {
		tasks?: { result?: { location_name?: string; location_code?: number }[] }[];
	};
	const rows = (parsed.tasks ?? []).flatMap((task) => task.result ?? []);
	const byName = new Map<string, Set<number>>();
	for (const row of rows) {
		if (typeof row.location_name !== 'string' || typeof row.location_code !== 'number') continue;
		const codes = byName.get(row.location_name) ?? new Set<number>();
		codes.add(row.location_code);
		byName.set(row.location_name, codes);
	}
	return byName;
}

function readLanguageCode(keywordRun: string): string {
	const answersDir = join(keywordRun, 'answers');
	const files = existsSync(answersDir)
		? readdirSync(answersDir).filter((name) => /^manifest-.*\.json$/.test(name))
		: [];
	const codes = new Set<string>();
	for (const file of files) {
		const manifest = JSON.parse(readFileSync(join(answersDir, file), 'utf8')) as {
			tasks?: { task?: { language_code?: string } }[];
		};
		for (const row of manifest.tasks ?? []) {
			if (typeof row.task?.language_code === 'string' && row.task.language_code !== '') {
				codes.add(row.task.language_code);
			}
		}
	}
	if (codes.size === 0) refuse('LANGUAGE_CODE_MISSING', `${answersDir}: no manifest task carries language_code`);
	if (codes.size > 1) refuse('LANGUAGE_AMBIGUOUS', `${answersDir}: distinct language_code values ${[...codes].sort().join(', ')}`);
	return [...codes][0]!;
}

interface SitemapDocument {
	urlset?: { url?: { loc?: string }[] | { loc?: string } } | '';
	sitemapindex?: { sitemap?: { loc?: string }[] | { loc?: string } } | '';
}

function locList(value: { loc?: string }[] | { loc?: string } | undefined): string[] {
	if (value === undefined) return [];
	const rows = Array.isArray(value) ? value : [value];
	return rows.map((row) => (typeof row.loc === 'string' ? row.loc : '')).filter((loc) => loc !== '');
}

// Returns the published locs; pathnames are kept beside each loc for the
// live/planned comparison, while the fetch list keeps the URL as published.
async function sitemapUrls(site: string, fetchPage: AuditFetch): Promise<{ loc: string; pathname: string }[]> {
	const parser = new XMLParser({ ignoreAttributes: true });
	const origin: string = new URL(site.includes('://') ? site : `https://${site}`).origin;
	const fetchXml = async (url: string): Promise<SitemapDocument> => {
		if (!isAuditOrigin(sitemapLocation(url), origin)) refuse('SITEMAP_UNAVAILABLE', `${url}: outside the audit origin ${origin}`);
		const result = await fetchPage(url, { headers: { 'User-Agent': USER_AGENT } }).catch((error: Error) => {
			refuse('SITEMAP_UNAVAILABLE', `${url}: ${error.message}`);
		});
		if (result.status === null || result.status < 200 || result.status >= 300 || result.body === null) {
			refuse('SITEMAP_UNAVAILABLE', `${url}: status ${String(result.status)}`);
		}
		const validation: ReturnType<typeof XMLValidator.validate> = XMLValidator.validate(result.body);
		if (validation !== true) refuse('SITEMAP_INVALID', `${url}: ${validation.err.msg}`);
		return parser.parse(result.body) as SitemapDocument;
	};
	const urlsetLocs = (doc: SitemapDocument, url: string): { loc: string; pathname: string }[] => {
		if (doc.urlset === undefined) refuse('SITEMAP_INVALID', `${url}: expected a sitemap urlset`);
		return locList(doc.urlset === '' ? undefined : doc.urlset.url).map((loc) => {
			const parsed: URL = sitemapLocation(loc);
			if (!isAuditOrigin(parsed, origin)) refuse('SITEMAP_INVALID', `${loc}: outside the audit origin ${origin}`);
			return { loc, pathname: parsed.pathname };
		});
	};
	const rootUrl: string = `${origin}/sitemap.xml`;
	const root = await fetchXml(rootUrl);
	if (root.sitemapindex !== undefined) {
		const children: string[] = locList(root.sitemapindex === '' ? undefined : root.sitemapindex.sitemap);
		const locs: { loc: string; pathname: string }[] = [];
		for (const child of children) {
			const doc = await fetchXml(child);
			locs.push(...urlsetLocs(doc, child));
		}
		return locs;
	}
	return urlsetLocs(root, rootUrl);
}

function sitemapLocation(loc: string): URL {
	if (!URL.canParse(loc)) refuse('SITEMAP_INVALID', `unparseable loc ${loc}`);
	return new URL(loc);
}

function nanocents(usd: number): number {
	return Math.round(usd * 1e9);
}

function roundUsd(usd: number): number {
	return Number(usd.toFixed(6));
}

function readSettings(): Settings {
	const raw = readYaml<Partial<Record<keyof Settings, Setting>>>(SETTINGS_FILE);
	const required = ['serp_unit_price_usd', 'serp_max_cost_usd', 'business_info_unit_price_usd', 'business_info_max_cost_usd'] as const;
	for (const key of required) {
		const setting = raw[key];
		if (setting === undefined || typeof setting.value !== 'number' || typeof setting.source !== 'string') {
			refuse('SETTINGS_MISSING', `${SETTINGS_FILE}: ${key}`);
		}
	}
	return raw as Settings;
}

export async function planAudit(options: PlanAuditOptions): Promise<PlanAuditResult> {
	const fetchPage = options.fetchPage ?? defaultFetch;
	const now = options.now ?? new Date();
	const settings = readSettings();

	// ---- input reads and halts; nothing is written until every check passes ----
	const phrasesFile = join(options.keywordRun, 'phrases.yaml');
	const phrases = readYaml<PhrasesFile>(phrasesFile);
	const pagePlanFile = join(options.iaRun, 'page-plan.yaml');
	const pagePlan = readYaml<{ routes: PlanRoute[] }>(pagePlanFile);
	const gbpRel = 'facts/gbp-profiles.yaml';
	const gbpFile = join(options.business, gbpRel);
	if (!existsSync(gbpFile)) refuse('MISSING_BUSINESS_DATA', gbpRel);
	const gbp = readYaml<{ offices: GbpOffice[] }>(gbpFile);
	requireFile(options.serpList);

	const gbpByName = new Map(gbp.offices.map((office) => [office.name, office]));
	for (const office of phrases.offices) {
		if (!gbpByName.has(office.office)) refuse('OFFICE_MISMATCH', `${office.office} (missing in ${gbpRel})`);
	}
	const phraseNames = new Set(phrases.offices.map((office) => office.office));
	for (const office of gbp.offices) {
		if (!phraseNames.has(office.name)) refuse('OFFICE_MISMATCH', `${office.name} (missing in phrases.yaml)`);
	}

	const locations = readLocations(options.serpList);
	const offices = phrases.offices.map((office) => {
		const codes = locations.get(office.read_place) ?? new Set<number>();
		if (codes.size === 0) refuse('LOCATION_UNRESOLVED', office.read_place);
		if (codes.size > 1) {
			refuse('LOCATION_AMBIGUOUS', `${office.read_place} -> [${[...codes].sort((a, b) => a - b).join(', ')}]`);
		}
		return {
			office: office.office,
			read_place: office.read_place,
			location_code: [...codes][0]!,
			place_id: gbpByName.get(office.office)!.place_id,
			homepage_term: phrases.homepage.term,
		};
	});

	const language_code = readLanguageCode(options.keywordRun);

	const service_rows = phrases.offices.flatMap((office) =>
		office.services.map((service) => ({
			office: office.office,
			service: service.service,
			head_term: service.head_term,
			volume: service.volume,
		})),
	);
	const pack_tasks = offices.flatMap((office) => {
		const phrasesOffice = phrases.offices.find((entry) => entry.office === office.office)!;
		const terms = [phrases.homepage.term, ...phrasesOffice.services.map((service) => service.head_term)];
		return terms.map((term) => ({ term, office: office.office, location_code: office.location_code }));
	});

	const seenPairs = new Set<string>();
	const serpTasks = pack_tasks
		.filter((task) => {
			const pair = `${task.term}${task.location_code}`;
			if (seenPairs.has(pair)) return false;
			seenPairs.add(pair);
			return true;
		})
		.map((task) => ({
			keyword: task.term,
			location_code: task.location_code,
			language_code,
			device: 'desktop',
			depth: 10,
		}));
	const businessTasks = offices.map((office) => ({
		keyword: `place_id:${office.place_id}`,
		location_code: office.location_code,
		language_code,
	}));

	const commands: Record<string, CommandPlan> = {
		serp: {
			command: 'serp',
			task_count: serpTasks.length,
			unit_price_usd: settings.serp_unit_price_usd.value,
			expected_spend_usd: roundUsd(serpTasks.length * settings.serp_unit_price_usd.value),
			cap_usd: settings.serp_max_cost_usd.value,
			price_source: settings.serp_unit_price_usd.source,
			source: settings.serp_max_cost_usd.source,
		},
		'business-info': {
			command: 'business-info',
			task_count: businessTasks.length,
			unit_price_usd: settings.business_info_unit_price_usd.value,
			expected_spend_usd: roundUsd(businessTasks.length * settings.business_info_unit_price_usd.value),
			cap_usd: settings.business_info_max_cost_usd.value,
			price_source: settings.business_info_unit_price_usd.source,
			source: settings.business_info_max_cost_usd.source,
		},
	};
	for (const command of Object.values(commands)) {
		if (nanocents(command.task_count * command.unit_price_usd) > nanocents(command.cap_usd)) {
			refuse('CAP_EXCEEDED', `${command.command} expected $${command.expected_spend_usd} over cap $${command.cap_usd}`);
		}
	}

	const slug = siteSlug(options.site);
	const siteDir: string = join(options.outRoot, slug);
	const runDir = join(siteDir, runStamp(now));
	if (existsSync(join(runDir, 'plan.json'))) refuse('RUN_FOLDER_EXISTS', join(runDir, 'plan.json'));

	// ---- live reads ----
	const origin = new URL(options.site.includes('://') ? options.site : `https://${options.site}`).origin;
	const sitemapLocs = await sitemapUrls(options.site, options.fetchPage ?? defaultSitemapFetch);
	const liveByPath = new Map(sitemapLocs.map((entry) => [stripOneSlash(entry.pathname), entry.loc]));
	const plannedRoutes = pagePlan.routes;
	const officeByRoute = new Map<string, string>();
	for (const route of plannedRoutes) {
		if (route.offices !== undefined && route.offices.length > 0) {
			officeByRoute.set(route.route, route.offices[0]!.office);
		}
	}
	const plannedSet = new Set(plannedRoutes.map((route) => stripOneSlash(route.route)));
	const routes = [
		...plannedRoutes.map((route) => {
			const normalized = stripOneSlash(route.route);
			const office =
				route.offices !== undefined && route.offices.length > 0
					? route.offices[0]!.office
					: route.parent !== undefined
						? (officeByRoute.get(route.parent.route) ?? null)
						: null;
			return {
				route: normalized,
				keyword: typeof route.keyword === 'string' && route.keyword !== '-' ? route.keyword : NO_PHRASE,
				services: route.services ?? [],
				office,
				status: liveByPath.has(normalized) ? 'live-and-planned' : 'planned-not-live',
			};
		}),
		...[...liveByPath.keys()]
			.filter((pathname) => !plannedSet.has(pathname))
			.map((pathname) => ({
				route: pathname,
				keyword: NO_PHRASE,
				services: [] as string[],
				office: null,
				status: 'live-not-planned',
			})),
	];

	const fetch_list = routes
		.filter((route) => route.status === 'live-and-planned')
		.map((route) => liveByPath.get(route.route)!);

	// ---- run folder ----
	mkdirSync(siteDir, { recursive: true });
	try {
		mkdirSync(runDir);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'EEXIST') refuse('RUN_FOLDER_EXISTS', runDir);
		throw error;
	}
	mkdirSync(join(runDir, 'tasks'));
	mkdirSync(join(runDir, 'pages'));
	mkdirSync(join(runDir, 'answers'));

	const pageRows: {
		requested_url: string;
		final_url: string | null;
		status: number | null;
		content_type: string | null;
		captured_at: string;
		file: string | null;
		error?: string;
	}[] = [];
	for (const [index, url] of fetch_list.entries()) {
		const capturedAt = new Date().toISOString();
		try {
			const page = await fetchPage(url, { headers: { 'User-Agent': USER_AGENT } });
			let file: string | null = null;
			if (page.body !== null) {
				file = `pages/${index}.html`;
				writeFileSync(join(runDir, file), page.body);
			}
			pageRows.push({
				requested_url: url,
				final_url: page.finalUrl ?? url,
				status: page.status,
				content_type: page.contentType,
				captured_at: capturedAt,
				file,
			});
		} catch (error) {
			pageRows.push({
				requested_url: url,
				final_url: null,
				status: null,
				content_type: null,
				captured_at: capturedAt,
				file: null,
				error: (error as Error).message,
			});
		}
	}

	const plan = {
		language_code,
		offices,
		service_rows,
		routes,
		pack_tasks,
		fetch_list,
		commands,
	};
	writeFileSync(join(runDir, 'inputs.json'), JSON.stringify({
		site: options.site,
		keyword_run: options.keywordRun,
		ia_run: options.iaRun,
		business: options.business,
		serp_list: options.serpList,
	}, null, 2));
	writeFileSync(join(runDir, 'plan.json'), JSON.stringify(plan, null, 2));
	writeFileSync(join(runDir, 'tasks/serp.json'), JSON.stringify(serpTasks, null, 2));
	writeFileSync(join(runDir, 'tasks/business-info.json'), JSON.stringify(businessTasks, null, 2));
	writeFileSync(join(runDir, 'pages/index.json'), JSON.stringify(pageRows, null, 2));

	return {
		runDir,
		language_code,
		offices,
		service_rows,
		routes,
		pack_tasks,
		fetch_list,
		serpTasks,
		businessTasks,
		commands,
		plan,
	};
}

export function renderSummary(result: PlanAuditResult): string[] {
	const lines = [`run folder: ${result.runDir}`];
	for (const command of Object.values(result.commands)) {
		const taskFile: string = join(result.runDir, 'tasks', `${command.command}.json`);
		lines.push(
			`${command.command}: ${command.task_count} tasks, expected $${command.expected_spend_usd} (${command.task_count} × $${command.unit_price_usd}; ${command.price_source}), cap $${command.cap_usd} (${command.source}), task file ${taskFile}`,
		);
	}
	lines.push('fetch list:');
	for (const url of result.fetch_list) lines.push(`  ${url}`);
	return lines;
}

if (import.meta.main) {
	const usage = (message: string): never => {
		console.error(
			`plan-audit: usage: ${message}; expected --site <url> --keyword-run <dir> --ia-run <dir> --business <dir> --serp-list <file> --out-root <dir>`,
		);
		process.exit(2);
	};
	const options = {
		site: { type: 'string' },
		'keyword-run': { type: 'string' },
		'ia-run': { type: 'string' },
		business: { type: 'string' },
		'serp-list': { type: 'string' },
		'out-root': { type: 'string' },
	} as const;
	const values = (() => {
		try {
			return parseArgs({ options, strict: true }).values;
		} catch (error) {
			if (!(error instanceof TypeError)) throw error;
			return usage((error as Error).message);
		}
	})();
	for (const name of ['site', 'keyword-run', 'ia-run', 'business', 'serp-list', 'out-root'] as const) {
		if (typeof values[name] !== 'string') usage(`missing --${name}`);
	}
	try {
		const result = await planAudit({
			site: values.site as string,
			keywordRun: values['keyword-run'] as string,
			iaRun: values['ia-run'] as string,
			business: values.business as string,
			serpList: values['serp-list'] as string,
			outRoot: values['out-root'] as string,
		});
		console.log(renderSummary(result).join('\n'));
	} catch (error) {
		if (error instanceof AuditPlanError) {
			console.error(`plan-audit: ${error.message}`);
			process.exit(1);
		}
		throw error;
	}
}
