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
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IntegrationContext, IntegrationConfig } from '../../../../integrations/_internal/types';
import dataforseo from '../../../../integrations/dataforseo/index';
import { setDataforseoRuntimeForTests } from '../../../../integrations/dataforseo/shared';
import { runDeliverableVerification } from '../../../hooks/infrastructure/deliverable-verification';
import { createHandoffValidationContext, validateHandoffSchema } from '../../../hooks/validation/validate-handoff-schema';
import { parseBlueprintPhases } from '../../../hooks/infrastructure/phase-actor';
import { createTempProjectRoot, type TempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { seedWorkspaceState } from '../../../hooks/tests/harness/state-fixtures';
import type { HandoffObject } from '../../../hooks/types/contracts';
import { planAudit, renderSummary, type AuditFetch } from '../scripts/plan-audit';
import { writeEvidence } from '../scripts/build-evidence';
import { finalizeFixList, FinalizeError } from '../scripts/finalize-fix-list';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const PHRASES_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo');
const IA_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run');
const BUSINESS_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/buffalo/business');
const LOCATIONS_FILE = join(REPO, 'integrations/tests/fixtures/dataforseo/locations-us.json');
const DATAFORSEO_FIXTURES = join(REPO, 'integrations/tests/fixtures/dataforseo');
const AUDIT_ROOT: string = '.spec/workspaces/seo/deliverables/seo/live-site-audit';
const PROJECT_LOCATIONS: string = '.temp/locations-us.json';
const SITE = 'https://buffaloexterminators.test';
const BIZ_FIXTURES = ['buffalo', 'niagara-falls', 'sanborn'].map(
	(name) => `business-info-buffalo-exterminators-${name}-ny.json`,
);

const cleanups: (() => void)[] = [];

function tempDir(prefix: string): string {
	const dir: string = mkdtempSync(join(tmpdir(), `audit-blueprint-${prefix}-`));
	cleanups.push((): void => rmSync(dir, { recursive: true, force: true }));
	return dir;
}

function blueprintProjectRoot(): string {
	const project: TempProjectRoot = createTempProjectRoot('audit-blueprint-project-');
	cleanups.push(project.cleanup);
	symlinkSync(join(REPO, '.claude'), join(project.root, '.claude'), 'dir');
	mkdirSync(join(project.root, '.temp'));
	cpSync(LOCATIONS_FILE, join(project.root, PROJECT_LOCATIONS));
	return project.root;
}

function repoTempDir(root: string, prefix: string): string {
	return mkdtempSync(join(root, '.temp', `${prefix}-`));
}

afterEach(() => {
	setDataforseoRuntimeForTests(null);
	for (const cleanup of cleanups.splice(0)) cleanup();
});

function readJson<T = Record<string, unknown>>(file: string): T {
	return JSON.parse(readFileSync(file, 'utf8')) as T;
}

// ---- setup: a real plan-audit run on committed fixtures, stub fetches ----

interface Assembled {
	runDir: string;
	keywordRun: string;
	iaRun: string;
	business: string;
}

function assembleKeywordRun(dir: string): string {
	writeFileSync(join(dir, 'phrases.yaml'), readFileSync(join(PHRASES_FIXTURE, 'run/phrases.yaml'), 'utf8'));
	cpSync(join(PHRASES_FIXTURE, 'answers'), join(dir, 'answers'), { recursive: true });
	return dir;
}

function assembleIaRun(dir: string): string {
	cpSync(join(IA_FIXTURE, 'page-plan.yaml'), join(dir, 'page-plan.yaml'));
	return dir;
}

function assembleBusiness(dir: string): string {
	cpSync(BUSINESS_FIXTURE, dir, { recursive: true });
	return dir;
}

// The live reads replay committed captures: one sitemap listing every planned
// route plus one unplanned row, one page body served for every loc.
const LIVE_SITE_FIXTURE = join(HERE, 'fixtures', 'live-site');
const SITEMAP_XML: string = readFileSync(join(LIVE_SITE_FIXTURE, 'sitemap.xml'), 'utf8');
const PAGE_HTML: string = readFileSync(join(LIVE_SITE_FIXTURE, 'page.html'), 'utf8');

const stubLiveSite: AuditFetch = async (url) => {
	const { pathname } = new URL(url);
	if (pathname === '/sitemap.xml') {
		return { finalUrl: url, status: 200, contentType: 'application/xml', body: SITEMAP_XML };
	}
	return { finalUrl: url, status: 200, contentType: 'text/html', body: PAGE_HTML };
};

async function makeRun(temp: (prefix: string) => string = tempDir): Promise<Assembled> {
	const keywordRun = assembleKeywordRun(temp('keyword-run'));
	const iaRun = assembleIaRun(temp('ia-run'));
	const business = assembleBusiness(temp('business'));
	const result = await planAudit({
		site: SITE,
		keywordRun,
		iaRun,
		business,
		serpList: LOCATIONS_FILE,
		outRoot: temp('audit-root'),
		fetchPage: stubLiveSite,
		now: new Date('2026-11-21T05:00:00Z'),
	});
	return { runDir: result.runDir, keywordRun, iaRun, business };
}

// ---- blueprint handoffs: the path the orchestrator binds through routes ----

const phases = parseBlueprintPhases('seo/live-site-audit');
if (phases === null) throw new Error('seo/live-site-audit phases did not parse');
const validationContext = createHandoffValidationContext(() => ({
	status: 'resolved',
	blueprint: 'seo/live-site-audit',
	phases,
	selectionFingerprint: 'test',
}));

function blueprintHandoff(id: string, phase: string, inputs: Record<string, string>, deliverableDir: string): HandoffObject {
	const scope = phases.find((entry) => entry.name === phase)!.scope ?? undefined;
	return {
		$schema: 'handoff-v1',
		id,
		mode: 'blueprint',
		skill: 'test-audit-live-site',
		blueprint: 'seo/live-site-audit',
		phase,
		scope,
		objective: `${phase} for ${id}`,
		inputs,
		outputs: {
			log_path: `/.temp/audit-blueprint-logs/${id}.md`,
			deliverable_dir: `/${deliverableDir}`,
		},
	};
}

function admitted(handoff: HandoffObject): void {
	const result = validateHandoffSchema(handoff, 'test-audit-live-site', validationContext);
	expect(result.errors, `${handoff.phase} handoff errors`).toEqual([]);
	expect(result.valid).toBe(true);
}

test('the setup-produced run folder binds through the pull and analysis handoffs', async () => {
	const root: string = blueprintProjectRoot();
	const keywordRun: string = assembleKeywordRun(repoTempDir(root, 'keyword-run'));
	const iaRun: string = assembleIaRun(repoTempDir(root, 'ia-run'));
	const business: string = assembleBusiness(repoTempDir(root, 'business'));

	// Setup admits its own handoff under the blueprint context.
	admitted(blueprintHandoff('e2e-setup', 'live-audit-preflight', {
		site_url: SITE,
		keyword_run: relative(root, keywordRun),
		ia_run: relative(root, iaRun),
		business_dir: relative(root, business),
		serp_list: PROJECT_LOCATIONS,
	}, AUDIT_ROOT));

	// The setup route's plan call: committed page captures in, run folder out.
	// The log's `run folder:` line is what the orchestrator binds downstream.
	const result = await planAudit({
		site: SITE,
		keywordRun,
		iaRun,
		business,
		serpList: join(root, PROJECT_LOCATIONS),
		outRoot: join(root, AUDIT_ROOT),
		fetchPage: stubLiveSite,
		now: new Date('2026-11-21T05:00:00Z'),
	});
	const runFolderLine = renderSummary(result).find((line) => line.startsWith('run folder: '));
	expect(runFolderLine, 'summary carries the run folder line').toBeDefined();
	const boundRunDir = runFolderLine!.slice('run folder: '.length);
	expect(boundRunDir).toBe(result.runDir);
	expect(boundRunDir).not.toStartWith(`${REPO}${sep}`);

	stubRecordings();
	const runDir: string = relative(root, boundRunDir);
	const pullHandoff: HandoffObject = blueprintHandoff('e2e-pull', 'live-audit-pull', {
		run_dir: runDir,
	}, runDir);
	admitted(pullHandoff);
	const first = await pull(boundRunDir);
	expect(first.serp.totals.spent).toBeGreaterThan(0);

	admitted(blueprintHandoff('e2e-analysis', 'live-audit-analysis', {
		run_dir: runDir,
	}, runDir));
	writeEvidence(boundRunDir);
	writeFileSync(join(boundRunDir, 'fix-list.json'), JSON.stringify({ items: [] }));
	const { file } = finalizeFixList(boundRunDir);
	expect(file).toBe(join(boundRunDir, 'fix-list.md'));

	seedWorkspaceState({
		workspace: 'seo', mode: 'blueprint', blueprint: 'seo/live-site-audit',
		phase: 'live-audit-pull', currentPhaseIndex: 1, selectedExtensionIds: [],
	});
	const logPath: string = pullHandoff.outputs!.log_path!;
	const logFile: string = join(root, logPath);
	const answers: string = join(boundRunDir, 'answers');
	const manifests: string[] = readdirSync(answers).filter((name) => name.startsWith('manifest-'));
	mkdirSync(dirname(logFile), { recursive: true });
	writeFileSync(logFile, `---\nskill: test-audit-live-site\nresult: DONE\ncoverage: complete\n---\n\n${manifests.join('\n')}\n`);
	expect(runDeliverableVerification(logPath, pullHandoff, 'test-audit-live-site').passed).toBe(true);

	renameSync(answers, join(root, '.temp', 'saved-answers'));
	const missing = runDeliverableVerification(logPath, pullHandoff, 'test-audit-live-site');
	expect(missing.passed).toBe(false);
	expect(missing.failed.map(({ path }) => path)).toEqual([`${runDir}/answers/`]);
});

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

	// Criterion 4: the header opens with record-read lines, not literals. Each
	// office's search point keeps its own device/depth and each command's spend,
	// skipped and unanswered counts and cost state travel on that command's
	// line, all before the first fix item.
	const rendered = readFileSync(join(runDir, 'fix-list.md'), 'utf8');
	const firstItem = rendered.indexOf('- **');
	expect(firstItem, 'header precedes the fix items').toBeGreaterThan(-1);
	const header = rendered.slice(0, firstItem);
	expect(header).toContain('Organic rank is not measured; arch-extract-competition-data');
	expect(header).toContain(`Keyword run ${keywordRun}: volumes are as recorded, not re-measured.`);
	const plan = readJson<{ offices: { read_place: string }[] }>(join(runDir, 'plan.json'));
	const serpTask = readJson<{ device: string; depth: number }[]>(join(runDir, 'tasks/serp.json'))[0]!;
	for (const office of plan.offices) {
		expect(header, `office ${office.read_place} search point with its device/depth`).toContain(
			`Search point ${office.read_place}, device ${serpTask.device}, depth: ${serpTask.depth}.`,
		);
	}
	for (const row of charges) {
		const detail = row as unknown as {
			command: string; spent_usd: number; skipped_tasks: number; unanswered_attempts: number; cost_state: string;
		};
		expect(header, `charge line for ${detail.command}`).toContain(
			`charges/${detail.command}: spent $${Number(detail.spent_usd.toFixed(6))}, skipped ${detail.skipped_tasks}, unanswered attempts ${detail.unanswered_attempts}, cost ${detail.cost_state}.`,
		);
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
	const root: string = blueprintProjectRoot();
	const business: string = repoTempDir(root, 'business-broken');
	const keywordRun: string = assembleKeywordRun(repoTempDir(root, 'keyword-run'));
	const iaRun: string = assembleIaRun(repoTempDir(root, 'ia-run'));
	// The setup route admits the dispatch that will halt on this input.
	admitted(blueprintHandoff('e2e-setup-halt', 'live-audit-preflight', {
		site_url: SITE,
		keyword_run: relative(root, keywordRun),
		ia_run: relative(root, iaRun),
		business_dir: relative(root, business),
		serp_list: PROJECT_LOCATIONS,
	}, AUDIT_ROOT));
	const result = spawnSync(
		'bun',
		[
			join(REPO, '.claude/skills/test-audit-live-site/scripts/plan-audit.ts'),
			'--site', SITE,
			'--keyword-run', keywordRun,
			'--ia-run', iaRun,
			'--business', business,
			'--serp-list', join(root, PROJECT_LOCATIONS),
			'--out-root', join(root, AUDIT_ROOT),
		],
		{ cwd: root, encoding: 'utf8' },
	);
	expect(result.status).toBe(1);
	// The whole-skill-setup route halts with this exact line: stderr carries it
	// verbatim and nothing else, no run folder is created.
	expect(String(result.stderr).trimEnd()).toBe('plan-audit: MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml');
	expect(String(result.stdout)).toBe('');
});
