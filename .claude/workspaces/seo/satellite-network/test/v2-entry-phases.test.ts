/**
 * v2-entry-phases.test.ts (satellite-gate-rework/rework-entry-phases)
 *
 * Pins the rework path: satellite-network-v2 declares six entry phases
 * ([network-plan, content-review, network-photo-gate,
 * network-homepage-design, network-build, review-prep]) so an operator at
 * network-human-gate can re-enter the blueprint at an earlier phase with
 * the real enter-blueprint.ts CLI. Every declared entry must resolve; an
 * undeclared phase must refuse with ENTRY_PHASE_NOT_DECLARED; and entering
 * a blueprint must clear a pending network-human-gate checkpoint
 * (checkpoint_gate + the pending_checkpoint state.md line).
 *
 * Hermetic: every write lands under a per-file TAMDOMA_TEST_SPEC_ROOT; the
 * repo checkout is read-only (blueprint manifest, enter-blueprint.ts,
 * skills). setTestSpecRoot is used instead of createTempProjectRoot
 * because bun shares module state across test files in one invocation.
 * The network artifact dir is the one exception: networkArtifactRoot()
 * resolves under CLAUDE_PROJECT_DIR (the repo), so the fixture network's
 * empty artifact directory is created under the real checkout and removed
 * in afterAll.
 */

import { spawnSync } from 'node:child_process';
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { rootSpecDir, setTestSpecRoot } from '../../../../hooks/infrastructure/paths';
import {
	extractFrontmatter,
	isFrontmatterError,
} from '../../../../hooks/infrastructure/frontmatter-utils';
import { setCheckpointGate } from '../../../../hooks/infrastructure/hook-state-checkpoint';
import { writeActiveWorkspaceState } from '../../../../hooks/tests/harness/state-fixtures';
import { satelliteConfigFixture } from '../../../../hooks/tests/harness/satellite-config-fixture';
import {
	networkArtifactRoot,
	networkConfigPath,
	networkLedgerPath,
} from '../lib/network-paths';

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const ENTER_CLI = join(REPO, '.claude/workflow/scripts/enter-blueprint.ts');
const BLUEPRINT = 'satellite-network-v2';
const BLUEPRINT_PATH = join(REPO, '.claude/workspaces/seo/blueprints/satellite-network-v2.md');
const NETWORK_ID = 'fixture-entry-net-2026-q3';
const GATE_PHASE = 'network-human-gate';
const GATE_PHASE_INDEX = 14;

let specRoot = '';
let restoreSpecRoot: (() => void) | undefined;

function spec(): string {
	return rootSpecDir();
}

function wsStatePath(): string {
	return join(spec(), 'workspaces', 'seo', 'orchestrator', 'state.md');
}

function writeJson(path: string, value: object): void {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, JSON.stringify(value, null, 2), 'utf8');
}

function writeBlueprintState(phase: string, phaseIndex: number): void {
	mkdirSync(dirname(wsStatePath()), { recursive: true });
	writeFileSync(
		wsStatePath(),
		'---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nblueprint_version: "2.0.0"\n' +
		'workflow_state: phase_active\nphase: ' + phase + '\ncurrent_phase_index: ' + phaseIndex + '\n' +
		'phase_entered_at: 1\nblueprint_bindings: {"network_id":"' + NETWORK_ID + '"}\nselected_extension_ids: []\n---\n\n# state\n',
		'utf8'
	);
}

function writeNetworkFixture(): void {
	writeJson(networkConfigPath(NETWORK_ID), satelliteConfigFixture({ network_id: NETWORK_ID }));
	writeJson(networkLedgerPath(NETWORK_ID), {
		_schema_version: '0.4.0',
		network_id: NETWORK_ID,
		config_hash: 'hash',
		current_state: 'awaiting_approval',
		created_at: '2026-05-10T00:00:00.000Z',
		updated_at: '2026-05-10T00:00:00.000Z',
		sites: [{
			site_id: 'site-1',
			site_type: 'info_or_blog',
			current_state: 'built',
			artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/site-1',
			domain: null,
			drip_state: 'pending',
			drip_last_run_ts: null,
			last_updated_at: '2026-05-10T00:00:00.000Z'
		}],
		phase_log: [],
		drip_history: null,
		teardown: null,
		indexing: null,
		operator_intents: null,
		update_cycles: null
	});
	mkdirSync(networkArtifactRoot(NETWORK_ID), { recursive: true });
}

function runEnter(at: string): { status: number | null; stdout: string; stderr: string } {
	const result = spawnSync(
		process.execPath,
		[ENTER_CLI, BLUEPRINT, '--bind', 'network_id=' + NETWORK_ID, '--at', at],
		{
			encoding: 'utf8',
			timeout: 30000,
			env: {
				...process.env,
				CLAUDE_PROJECT_DIR: REPO,
				TAMDOMA_TEST_SPEC_ROOT: spec()
			}
		}
	);
	return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function statePhase(): { phase: string | null; index: number | null } {
	const content = readFileSync(wsStatePath(), 'utf8');
	const phase = content.match(/^phase: (.+)$/m)?.[1] ?? null;
	const index = content.match(/^current_phase_index: (\d+)$/m)?.[1] ?? null;
	return { phase, index: index === null ? null : Number(index) };
}

function declaredPhases(): string[] {
	const frontmatter = extractFrontmatter(readFileSync(BLUEPRINT_PATH, 'utf8'));
	if (frontmatter === null || isFrontmatterError(frontmatter)) {
		throw new Error('blueprint frontmatter unreadable');
	}
	return (Array.isArray(frontmatter.phases) ? frontmatter.phases : [])
		.map((phase) => (phase as { name?: string }).name)
		.filter((name): name is string => typeof name === 'string');
}

beforeAll(() => {
	specRoot = mkdtempSync(join(tmpdir(), 'v2-entry-phases-spec-'));
	restoreSpecRoot = setTestSpecRoot(specRoot);
	writeActiveWorkspaceState(join(spec(), 'orchestrator', 'state.md'), 'seo');
	writeNetworkFixture();
});

afterAll(() => {
	// bun shares module state across test files in one invocation: restore
	// hands the preload's spec root back instead of deleting the var.
	restoreSpecRoot?.();
	rmSync(specRoot, { recursive: true, force: true });
	rmSync(networkArtifactRoot(NETWORK_ID), { recursive: true, force: true });
});

describe('blueprint entry phases', () => {
	// entry_phases is a non-empty subset of declared phase names; the list
	// itself is a blueprint choice and this test never pins its members.
	test('the live blueprint declares entry phases from its own phase list', () => {
		const frontmatter = extractFrontmatter(readFileSync(BLUEPRINT_PATH, 'utf8'));
		expect(frontmatter !== null && !isFrontmatterError(frontmatter)).toBe(true);
		if (frontmatter === null || isFrontmatterError(frontmatter)) return;
		const phases = (Array.isArray(frontmatter.phases) ? frontmatter.phases : [])
			.map((phase) => (phase as { name?: string }).name);
		const entries = frontmatter.entry_phases;
		expect(Array.isArray(entries) && (entries as unknown[]).length > 0).toBe(true);
		for (const entry of Array.isArray(entries) ? entries as unknown[] : []) {
			expect(typeof entry).toBe('string');
			expect(phases).toContain(entry);
		}
	});

	test('every declared entry resolves through enter-blueprint.ts --at', () => {
		const phases = declaredPhases();
		const frontmatter = extractFrontmatter(readFileSync(BLUEPRINT_PATH, 'utf8'));
		if (frontmatter === null || isFrontmatterError(frontmatter)) {
			throw new Error('blueprint frontmatter unreadable');
		}
		const entries = Array.isArray(frontmatter.entry_phases)
			? (frontmatter.entry_phases as string[])
			: [];
		expect(entries.length).toBeGreaterThan(0);
		for (const entry of entries) {
			const result = runEnter(entry);
			expect(
				result.status,
				'--at ' + entry + ' exit ' + result.status + ': ' + result.stderr + result.stdout
			).toBe(0);
			const state = statePhase();
			expect(state.phase).toBe(entry);
			expect(state.index).toBe(phases.indexOf(entry));
		}
	});

	test('an undeclared phase refuses with ENTRY_PHASE_NOT_DECLARED', () => {
		writeBlueprintState(GATE_PHASE, GATE_PHASE_INDEX);
		const result = runEnter('content-verify');
		expect(result.status, 'undeclared entry should be refused').toBe(1);
		expect(result.stderr + result.stdout).toContain('ENTRY_PHASE_NOT_DECLARED');
	});

	// finalize-single-writer: the unstamped-evidence recovery re-enters the
	// writing phase, so content-writing must resolve as a declared entry.
	test('an entry at content-writing resolves through enter-blueprint.ts --at', () => {
		writeBlueprintState(GATE_PHASE, GATE_PHASE_INDEX);
		const phases = declaredPhases();
		const result = runEnter('content-writing');
		expect(
			result.status,
			'--at content-writing exit ' + result.status + ': ' + result.stderr + result.stdout
		).toBe(0);
		const state = statePhase();
		expect(state.phase).toBe('content-writing');
		expect(state.index).toBe(phases.indexOf('content-writing'));
	});
});

describe('walk c2: entry at network-plan on a live network', () => {
	const PLAN_CLI = join(REPO, '.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts');

	function networkBytes(): Map<string, string> {
		const map = new Map<string, string>();
		map.set('config', readFileSync(networkConfigPath(NETWORK_ID), 'utf8'));
		map.set('ledger', readFileSync(networkLedgerPath(NETWORK_ID), 'utf8'));
		const walk = (dir: string): void => {
			if (!existsSync(dir)) return;
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				const full = join(dir, entry.name);
				if (entry.isDirectory()) walk(full);
				else if (entry.isFile()) map.set('artifact/' + full, readFileSync(full, 'utf8'));
			}
		};
		walk(networkArtifactRoot(NETWORK_ID));
		return map;
	}

	test('the walk enters and the plan route refuses with every byte kept', () => {
		// A completed 09-deploy entry makes the fixture live with no cycle
		// history: entry is still declared, the route's refusal does the stop.
		const ledger = JSON.parse(readFileSync(networkLedgerPath(NETWORK_ID), 'utf8')) as {
			phase_log?: unknown[];
		};
		ledger.phase_log = [{
			phase: '09-deploy',
			site_id: 'site-1',
			started_at: '2026-05-10T00:00:00.000Z',
			completed_at: '2026-05-10T01:00:00.000Z',
			status: 'completed',
			input_hash: 'a'.repeat(64),
			output_hash: 'b'.repeat(64),
			deliverables: [],
			error: null,
		}];
		writeJson(networkLedgerPath(NETWORK_ID), ledger as object);
		writeBlueprintState('network-human-gate', GATE_PHASE_INDEX);

		const before = networkBytes();
		const entered = runEnter('network-plan');
		expect(
			entered.status,
			'declared entry resolves: ' + entered.stderr + entered.stdout
		).toBe(0);
		expect(statePhase().phase).toBe('network-plan');

		const plan = spawnSync(
			process.execPath,
			[
				PLAN_CLI,
				'--config', networkConfigPath(NETWORK_ID),
				'--control-root', dirname(networkLedgerPath(NETWORK_ID)),
				'--artifact-root', networkArtifactRoot(NETWORK_ID),
			],
			{
				encoding: 'utf8',
				timeout: 60000,
				env: {
					...process.env,
					CLAUDE_PROJECT_DIR: REPO,
					TAMDOMA_TEST_SPEC_ROOT: spec()
				}
			}
		);
		const planOut = `${plan.stdout ?? ''}${plan.stderr ?? ''}`;
		expect(plan.status, 'live network refuses: ' + planOut).not.toBe(0);
		expect(planOut).toContain('PLAN_NETWORK_LIVE');
		const after = networkBytes();
		for (const [key, bytes] of before) {
			expect(after.get(key), key + ' must keep its bytes').toBe(bytes);
		}
		for (const key of after.keys()) {
			expect(before.has(key), key + ' must not be created').toBe(true);
		}
	});
});

describe('walk c8: runbook rework route', () => {
	test('the rework section describes preview, entry at network-plan, the walk and the recovery pointer', () => {
		const runbook = readFileSync(
			join(REPO, '.claude/workspaces/seo/satellite-network/runbook.md'),
			'utf8'
		);
		const rework = runbook.slice(runbook.indexOf('## Rework'));
		const end = rework.indexOf('\n## ', '## Rework'.length);
		const section = end === -1 ? rework : rework.slice(0, end);
		const previewAt = section.indexOf('--preview');
		const enterAt = section.indexOf('--at network-plan');
		const recoveryAt = section.indexOf('ledger.json.lock');
		expect(previewAt, 'the route names the preview step').toBeGreaterThan(-1);
		expect(enterAt, 'the route names the network-plan entry').toBeGreaterThan(previewAt);
		expect(recoveryAt, 'the route points at the interrupted-replan recovery text').toBeGreaterThan(enterAt);
	});
});

describe('gate clear on entry', () => {
	test('entering at an earlier phase clears a pending network-human-gate checkpoint', () => {
		writeBlueprintState(GATE_PHASE, GATE_PHASE_INDEX);
		setCheckpointGate({
			blueprint: BLUEPRINT,
			phase: GATE_PHASE,
			phaseIndex: GATE_PHASE_INDEX,
			skill: 'dev-render-satellite'
		});
		// Hook state is workspace-scoped: .hook-state.json sits under the seo
		// workspace's orchestrator dir, not the root spec orchestrator dir.
		const hookStatePath = join(spec(), 'workspaces', 'seo', 'orchestrator', '.hook-state.json');
		expect(
			readFileSync(hookStatePath, 'utf8').includes('"checkpoint_gate"'),
			'checkpoint gate must be seeded'
		).toBe(true);

		const result = runEnter('network-build');
		expect(
			result.status,
			'entry should succeed: ' + result.stderr + result.stdout
		).toBe(0);
		expect(
			existsSync(hookStatePath) && readFileSync(hookStatePath, 'utf8').includes('"checkpoint_gate"'),
			'checkpoint_gate must be cleared by entry'
		).toBe(false);
		expect(
			readFileSync(wsStatePath(), 'utf8').includes('pending_checkpoint'),
			'pending_checkpoint line must be cleared by entry'
		).toBe(false);
		expect(statePhase().phase).toBe('network-build');
	});
});
