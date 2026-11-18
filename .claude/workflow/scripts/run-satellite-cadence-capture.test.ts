/**
 * run-satellite-cadence-capture.test.ts — criterion tests for the bounded
 * cadence capture driver. Covers the seam guard, stage/boundary declaration,
 * session-role separation, the synthetic live-equivalent ledger update, the
 * machinery deletion list and the verdict record.
 */
import { describe, expect, test } from 'bun:test';
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
	assertNoReplaySeams,
	buildVerdict,
	captureNetworkFiles,
	LOCAL_BOUNDARY,
	SESSION_ROLES,
	STAGES,
	syntheticLedgerUpdate,
} from './run-satellite-cadence-capture';
import {
	CONSUMER_EXCLUDED_DIRS,
	CONSUMER_EXCLUDED_GLOBS,
	CONSUMER_EXCLUDED_RELS,
} from './lib/consumer-exclusions';

const REPO = path.resolve(import.meta.dir, '..', '..', '..');

const tmpControl = (): string => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadence-guard-'));
	return path.join(dir, 'net');
};

// Criterion 4: a canned-ideas file or config alias present in the consumer
// fails the capture by name before any launch.
describe('assertNoReplaySeams', () => {
	test('passes on a clean control root', () => {
		const control = tmpControl();
		fs.mkdirSync(control, { recursive: true });
		expect(() => assertNoReplaySeams(control)).not.toThrow();
	});

	test('names a planted canned-ideas file', () => {
		const control = tmpControl();
		const canned = path.join(path.dirname(control), 'canned-llm-output');
		fs.mkdirSync(canned, { recursive: true });
		fs.mkdirSync(control, { recursive: true });
		fs.writeFileSync(path.join(canned, 'deadbeef.json'), '{}');
		expect(() => assertNoReplaySeams(control)).toThrow(/canned-llm-output\/deadbeef\.json/);
	});

	test('names a planted config alias', () => {
		const control = tmpControl();
		fs.mkdirSync(control, { recursive: true });
		fs.writeFileSync(path.join(control, 'network-config.json'), '{}');
		expect(() => assertNoReplaySeams(control)).toThrow(/network-config\.json/);
	});

	// cadence-ideation D11: approved-pool envelopes are retired seams too; a
	// planted pool file in the consumer must fail by name.
	test('names a planted approved-pool file', () => {
		const control = tmpControl();
		fs.mkdirSync(control, { recursive: true });
		fs.writeFileSync(path.join(control, 'approved-authority-pool.json'), '{}');
		fs.writeFileSync(path.join(control, 'approved-dilutor-pool.json'), '{}');
		expect(() => assertNoReplaySeams(control)).toThrow(/approved-authority-pool\.json/);
		expect(() => assertNoReplaySeams(control)).toThrow(/approved-dilutor-pool\.json/);
	});
});

test('network file captures keep prior and resulting ledger and site bytes', () => {
	const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'cadence-files-'));
	const controlRoot: string = path.join(dir, 'control');
	const artifactRoot: string = path.join(dir, 'sites');
	const ledger: string = path.join(controlRoot, 'ledger.json');
	const sitemap: string = path.join(artifactRoot, 'site-2/03-ia/sitemap.json');
	const removed: string = path.join(artifactRoot, 'site-2/04-content/old.html');
	try {
		fs.mkdirSync(controlRoot, { recursive: true });
		fs.mkdirSync(path.dirname(sitemap), { recursive: true });
		fs.mkdirSync(path.dirname(removed), { recursive: true });
		fs.writeFileSync(ledger, '{"update_cycles":[]}');
		fs.writeFileSync(sitemap, '{"pages":[]}');
		fs.writeFileSync(removed, 'prior page');
		captureNetworkFiles({ controlRoot, artifactRoot }, path.join(dir, 'before'));
		fs.writeFileSync(ledger, '{"update_cycles":[{"cycle_id":"cycle-1"}]}');
		fs.writeFileSync(sitemap, '{"pages":[{"slug":"new-page"}]}');
		fs.rmSync(removed);
		captureNetworkFiles({ controlRoot, artifactRoot }, path.join(dir, 'after'));
		expect(fs.readFileSync(path.join(dir, 'before/control/ledger.json'), 'utf8')).toBe('{"update_cycles":[]}');
		expect(fs.readFileSync(path.join(dir, 'before/sites/site-2/03-ia/sitemap.json'), 'utf8')).toBe('{"pages":[]}');
		expect(fs.readFileSync(path.join(dir, 'before/sites/site-2/04-content/old.html'), 'utf8')).toBe('prior page');
		expect(fs.readFileSync(path.join(dir, 'after/control/ledger.json'), 'utf8')).toBe(fs.readFileSync(ledger, 'utf8'));
		expect(fs.readFileSync(path.join(dir, 'after/sites/site-2/03-ia/sitemap.json'), 'utf8')).toBe(fs.readFileSync(sitemap, 'utf8'));
		expect(fs.existsSync(path.join(dir, 'after/sites/site-2/04-content/old.html'))).toBe(false);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

// Criterion 1: the capture stops at its declared boundary and never names a
// purchase, deploy or Cloudflare stage.
test('stage order and declared local boundary', () => {
	expect(LOCAL_BOUNDARY).toBe('network-human-gate');
	const names = STAGES.map((stage) => stage.name);
	expect(names[0]).toBe('materialize');
	expect(names.at(-1)).toBe('final');
	expect(names).toEqual(
		expect.arrayContaining(['content-build', 'live-equivalent', 'cadence', 'update-run']),
	);
	expect(names.indexOf('cadence')).toBeLessThan(names.indexOf('update-run'));
	expect(JSON.stringify(STAGES)).not.toMatch(/domain-purchase|network-deploy|dev-cf-/);
});

// Criterion 1: the shared exclusion list covers the trial machinery the
// capture once deleted, and every named path still exists in the repo so the
// list cannot drift from the files it names.
test('shared exclusion list covers capture machinery and exists in repo', () => {
	const verbatim: readonly string[] = [
		'.claude/workflow/scripts/lib/satellite-trial.ts',
		'.claude/workflow/scripts/lib/satellite-trial-ledger.ts',
		'.claude/workflow/scripts/lib/satellite-trial-cases.ts',
		'.claude/workflow/scripts/trial-segment-guard.ts',
		'.claude/workflow/scripts/run-satellite-live-replay.ts',
		'.claude/workflow/scripts/check-satellite-live-replay.ts',
		'.claude/workflow/scripts/run-satellite-update-replay.ts',
		'.claude/workflow/scripts/run-satellite-cadence-capture.ts',
	];
	for (const rel of verbatim) {
		expect(CONSUMER_EXCLUDED_RELS, 'machinery file not excluded verbatim: ' + rel).toContain(rel);
	}
	// Leaf worktrees are sparse (issues/ is not checked out), so membership
	// is read from HEAD, not the working tree.
	const inRepo = (rel: string): boolean => {
		try {
			execFileSync('git', ['cat-file', '-e', 'HEAD:' + rel], { cwd: REPO, stdio: 'ignore' });
			return true;
		} catch {
			return false;
		}
	};
	for (const rel of CONSUMER_EXCLUDED_DIRS) {
		expect(inRepo(rel), 'excluded dir missing in repo: ' + rel).toBe(true);
	}
	for (const rel of CONSUMER_EXCLUDED_RELS) {
		expect(inRepo(rel), 'excluded file missing in repo: ' + rel).toBe(true);
	}
	expect(CONSUMER_EXCLUDED_GLOBS).toContain('**/*.test.*');
	expect(CONSUMER_EXCLUDED_DIRS).toContain('.claude/workflow/scripts/fixtures');
	expect(CONSUMER_EXCLUDED_DIRS).toContain('.claude/workflow/scripts/recordings');
});

// Criterion 2: setup, cadence and update sessions are separated by role.
test('session roles are the three declared groups', () => {
	expect(SESSION_ROLES).toEqual(['setup', 'cadence', 'update']);
});

// Criterion 2/3: the synthetic live-equivalent ledger update flips state to
// live with pending drip and a labelled deploy log line, never a schema enum.
test('syntheticLedgerUpdate marks live, pending drip, labelled deliverable', () => {
	const ledger = {
		sites: [
			{
				site_id: 'site-1',
				current_state: 'planned',
				drip_state: 'pending',
				drip_last_run_ts: null,
				domain: { name: 'a.example', status: 'planned', mode: 'new' },
			},
		],
		phase_log: [] as Record<string, unknown>[],
	} as never;
	const out = syntheticLedgerUpdate(ledger, 'site-1', 'deadbeef', '2026-10-18T00:00:00Z');
	const site = out.sites[0];
	expect(site.current_state).toBe('live');
	expect(site.drip_state).toBe('pending');
	expect((site.domain as { status: string }).status).toBe('configured');
	const log = out.phase_log.at(-1) as unknown as Record<string, unknown>;
	expect(log.phase).toBe('09-deploy');
	expect(log.status).toBe('completed');
	expect(log.output_hash).toBe('deadbeef');
	expect((log.deliverables as string[]).join(',')).toContain('synthetic-deploy/site-1');
	expect(log.event_type).toBeUndefined();
});

// Criterion 2/3: a site the engine cannot draft (no topic_hub group, not
// partner_business) enters the synthetic state paused — the designed
// operator state — so the cycle still processes it as typed_empty.
test('syntheticLedgerUpdate accepts the paused drip state', () => {
	const ledger = {
		sites: [
			{
				site_id: 'site-2',
				current_state: 'planned',
				drip_state: 'pending',
				drip_last_run_ts: null,
				domain: { name: 'b.example', status: 'planned', mode: 'new' },
			},
		],
		phase_log: [] as Record<string, unknown>[],
	} as never;
	const out = syntheticLedgerUpdate(ledger, 'site-2', 'deadbeef', '2026-10-18T00:00:00Z', '', 'paused');
	expect(out.sites[0].drip_state).toBe('paused');
	expect(out.sites[0].current_state).toBe('live');
});

// Criterion 5: the verdict record carries revision, date, command, the engine
// invocation actually used and the cadence outcome.
test('buildVerdict carries revision, date, command, engine and outcome', () => {
	const verdict = buildVerdict({
		revision: 'abc123',
		command: 'bun run replay:satellite-cadence',
		engineInvocation: 'bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-id <id> --apply',
		cadenceOutcome: { kind: 'refused', detail: 'MISSING_INPUT: network config' },
		updateOutcome: { kind: 'not_run', detail: 'cadence stage failed' },
		boundary: LOCAL_BOUNDARY,
		sessionsByRole: { setup: 3, cadence: 1, update: 0 },
		syntheticFiles: ['approved-authority-pool.json'],
		trapHits: 0,
	});
	expect(verdict.revision).toBe('abc123');
	expect(verdict.date).toMatch(/^\d{4}-\d{2}-\d{2}T/);
	expect(verdict.command).toContain('replay:satellite-cadence');
	expect(verdict.engine_invocation).toContain('run-drip-cadence');
	expect(verdict.cadence_outcome.kind).toBe('refused');
});

test('final refuses success after cadence refusal leaves update at foundation-init', () => {
	const evidenceDir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'cadence-final-'));
	const consumerRoot: string = path.join(evidenceDir, 'consumer');
	const workspaceState: string = path.join(consumerRoot, '.spec/workspaces/seo/orchestrator/state.md');
	try {
		fs.mkdirSync(path.dirname(workspaceState), { recursive: true });
		fs.writeFileSync(workspaceState, '---\nphase: foundation-init\nphase_entered_at: 1\n---\n');
		fs.mkdirSync(path.join(evidenceDir, 'cycle'));
		fs.writeFileSync(path.join(evidenceDir, 'cycle/cadence-outcome.json'), JSON.stringify({
			outcome: { kind: 'refused', detail: 'MISSING_INPUT: site-2: no topic_hub group in sitemap' },
		}));
		fs.writeFileSync(path.join(evidenceDir, 'run-state.json'), JSON.stringify({
			consumer: { root: consumerRoot, revision: 'a4b880c4f', env: {}, trap_log_path: path.join(evidenceDir, 'trap.log'), trap_preload_flag: '', tracked_bytes: [] },
			network_id: 'fixture-network-2026-q1',
			stages: { materialize: 'completed', 'content-build': 'completed', 'live-equivalent': 'completed', cadence: 'completed', 'update-run': 'completed' },
			sessions: [],
			boundary_at_update: 'review-prep',
		}));
		const run: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([
			process.execPath, path.join(import.meta.dir, 'run-satellite-cadence-capture.ts'),
			'--evidence-dir', evidenceDir, '--from-stage', 'final',
		], { cwd: REPO, stdout: 'pipe', stderr: 'pipe' });
		expect(run.exitCode).toBe(1);
		const verdict: { boundary: string; cadence_outcome: { kind: string } } = JSON.parse(fs.readFileSync(path.join(evidenceDir, 'verdict.json'), 'utf8'));
		expect(verdict.boundary).toBe('foundation-init');
		expect(verdict.cadence_outcome.kind).toBe('refused');
		const receipt: { stage_error: string } = JSON.parse(fs.readFileSync(path.join(evidenceDir, 'run-receipt.json'), 'utf8'));
		expect(receipt.stage_error).toContain(LOCAL_BOUNDARY);
	} finally {
		fs.rmSync(evidenceDir, { recursive: true, force: true });
	}
});
