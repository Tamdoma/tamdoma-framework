/**
 * rework-content-review.test.ts (satellite-gate-rework/rework-entry-phases)
 *
 * Pins criterion 3: entering satellite-network-v2 at content-review gives the
 * write-review-copy satellite lane a predecessor handoff and a network its
 * scripts already accept, with no completed content-finalize dispatch.
 *
 * Case 1 enters the real enter-blueprint.ts CLI at content-review bound to a
 * planted network, builds the exact handoff the runbook tells the operator to
 * write (previous_phase_handoff_path = the recorded last writer batch handoff
 * under the network's control root), validates it through
 * validateHandoffSchema with the same handoffPath/deliverySkill context the
 * Skill pretool rule supplies, asserts the new walk carries no completed
 * content-finalize dispatch, and reads the retained predecessor to check its
 * network-root inputs resolve to the bound network's artifact root.
 *
 * Case 2 replays the lane's machine steps on the planted "to review" network
 * (client-voice-spine review/satellite/before + the satellite-write seed):
 *   record -> edit a body -> assemble-page (exit 1,
 *   anchor_judgment_body_mismatch, page untouched) -> refresh
 *   anchor_judgments_body_sha256 -> assemble-page ASSEMBLY_OK -> check -> 
 *   finalize-network -> verify-network on the recorded gate handoff. Every
 *   binary is the real CLI run by bun with the consumer temp root as
 *   CLAUDE_PROJECT_DIR and TAMDOMA_TEST_SPEC_ROOT.
 *
 * Both cases run under setTestSpecRoot: bun shares module state across test
 * files in one invocation, so rebinding CLAUDE_PROJECT_DIR in-process would
 * leave a stale memoized repoRoot for whatever runs next; the spawned CLIs
 * get env-passed roots instead.
 */

import { spawnSync } from 'node:child_process';
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
	cpSync,
	readdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { setTestSpecRoot, resolveRepoPathField } from '../../../../hooks/infrastructure/paths';
import {
	createHandoffValidationContext,
	validateHandoffSchema,
} from '../../../../hooks/validation/validate-handoff-schema';
import { networkArtifactRoot } from '../lib/network-paths';
import { CONSUMER_PLACEHOLDER } from '../../../../workflow/scripts/record-satellite-write-stage';

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const SKILLS = '.claude/skills';
const FIXTURES = join(REPO, '.claude/hooks/tests/fixtures/client-voice-spine');
const SEED_CONTROL = join(FIXTURES, 'satellite-write/seed/control');
const SEED_BUSINESS = join(FIXTURES, 'satellite-write/seed/business');
const SEED_ARTIFACT = join(FIXTURES, 'satellite-write/seed/artifact');
const WRITER_HANDOFF = join(
	FIXTURES,
	'satellite-write/recording/handoffs/round-1/content-summit-notes-2026-q4-r1-b1.json'
);
const GATE_HANDOFF = join(FIXTURES, 'satellite-write/recording/verify/gate-handoff.json');
const REVIEW_BEFORE = join(FIXTURES, 'review/satellite/before');
const REVIEW_BEFORE_RECORD = join(FIXTURES, 'review/satellite/before.json');
const NETWORK_ID = 'summit-notes-2026-q4';
const ENTER_CLI = join(REPO, '.claude/workflow/scripts/enter-blueprint.ts');
const ASSEMBLE_SCRIPT = join(REPO, SKILLS, 'write-satellite-content/scripts/assemble-page.ts');
const FINALIZE_SCRIPT = join(REPO, SKILLS, 'write-satellite-content/scripts/finalize-network.ts');
const VERIFY_SCRIPT = join(REPO, SKILLS, 'write-satellite-content/scripts/verify-network.ts');
const CHECK_REVIEW_EDIT = join(REPO, SKILLS, 'write-review-copy/scripts/check-review-edit.ts');
// Copied into the consumer like client-voice-spine.test.ts makeRepo: the batch
// slot pool and the writer skill the recording was produced under.
const COPIED_FROM_REPO: string[] = [
	SKILLS + '/_shared/constants/batch-slot-pool.json',
	SKILLS + '/write-satellite-batch/SKILL.md',
];

interface RunResult { code: number; stdout: string; stderr: string }

const tmpRoots: string[] = [];

afterAll(() => {
	while (tmpRoots.length > 0) rmSync(tmpRoots.pop() as string, { recursive: true, force: true });
});

function makeTmp(prefix: string): string {
	const root = mkdtempSync(join(tmpdir(), prefix));
	tmpRoots.push(root);
	return root;
}

function writeText(file: string, content: string): void {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, content);
}

function runScript(root: string, script: string, args: string[]): RunResult {
	const proc = spawnSync(
		process.execPath,
		[script, ...args],
		{
			encoding: 'utf8',
			cwd: root,
			env: {
				...process.env,
				CLAUDE_PROJECT_DIR: root,
				TAMDOMA_TEST_SPEC_ROOT: join(root, '.spec'),
			},
			timeout: 120000,
		}
	);
	return {
		code: proc.status ?? -1,
		stdout: String(proc.stdout ?? ''),
		stderr: String(proc.stderr ?? ''),
	};
}

function expectOk(result: RunResult, label: string): void {
	expect(
		result.code,
		label + ' exit ' + result.code + ': ' + result.stderr + result.stdout
	).toBe(0);
}

// Built-network control root: the recorded seed's config and ledger with the
// network+site states a network waiting at network-human-gate actually holds.
function placeControl(root: string): void {
	// The artifact prefix /seo/... is legal only while the root state names
	// the seo workspace (isActiveNamedWorkspaceArtifactPath).
	writeText(join(root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: seo\n---\n');
	const control = join(root, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID);
	cpSync(SEED_CONTROL, control, { recursive: true });
	const ledgerPath = join(control, 'ledger.json');
	const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as {
		current_state: string;
		sites: Array<{ current_state: string }>;
	};
	ledger.current_state = 'awaiting_approval';
	for (const site of ledger.sites) site.current_state = 'built';
	writeText(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
}

describe('content-review predecessor handoff', () => {
	let specRoot = '';
	let restoreSpecRoot: (() => void) | undefined;

	beforeAll(() => {
		specRoot = makeTmp('rework-review-spec-');
		restoreSpecRoot = setTestSpecRoot(join(specRoot, '.spec'));
	});

	afterAll(() => {
		restoreSpecRoot?.();
	});

	test('an entered content-review accepts the operator-written handoff under the dispatch context, and the retained predecessor resolves the bound network', () => {
		placeControl(specRoot);
		const artifactRoot = networkArtifactRoot(NETWORK_ID);
		mkdirSync(artifactRoot, { recursive: true });
		try {
			// Enter the real CLI at content-review with the bound network, the
			// entry the runbook rework path prescribes.
			const wsStateDir = join(specRoot, '.spec/workspaces/seo/orchestrator');
			writeText(
				join(wsStateDir, 'state.md'),
				'---\nmode: blueprint\nblueprint: satellite-network-v2\nblueprint_version: "2.0.0"\n' +
				'workflow_state: phase_active\nphase: network-human-gate\ncurrent_phase_index: 11\n' +
				'phase_entered_at: 1\nblueprint_bindings: {"network_id":"' + NETWORK_ID + '"}\nselected_extension_ids: []\n---\n\n# state\n'
			);
			const enter = spawnSync(
				process.execPath,
				[ENTER_CLI, 'satellite-network-v2', '--bind', 'network_id=' + NETWORK_ID, '--at', 'content-review'],
				{
					encoding: 'utf8',
					timeout: 30000,
					env: {
						...process.env,
						CLAUDE_PROJECT_DIR: REPO,
						TAMDOMA_TEST_SPEC_ROOT: join(specRoot, '.spec')
					}
				}
			);
			expect(
				enter.status,
				'enter --at content-review exit ' + enter.status + ': ' + enter.stderr + enter.stdout
			).toBe(0);
			expect(readFileSync(join(wsStateDir, 'state.md'), 'utf8')).toContain('phase: content-review');

			// The new walk carries no completed content-finalize dispatch: entry
			// deleted the previous walk's blueprint records.
			const hookState = JSON.parse(
				readFileSync(join(wsStateDir, '.hook-state.json'), 'utf8')
			) as { skill_dispatches?: Record<string, { phase?: string }> };
			const dispatches = Object.values(hookState.skill_dispatches ?? {});
			expect(
				dispatches.every((record) => record.phase !== 'content-finalize'),
				'no completed content-finalize dispatch may exist in the new walk'
			).toBe(true);

			const handoffsDir = join(
				specRoot,
				'.spec/workspaces/seo/satellite-network',
				NETWORK_ID,
				'content-handoffs/round-1'
			);
			mkdirSync(handoffsDir, { recursive: true });
			cpSync(WRITER_HANDOFF, join(handoffsDir, 'content-summit-notes-2026-q4-r1-b1.json'));
			const phaseHandoffPath =
				'/.spec/workspaces/seo/orchestrator/handoffs/review-summit-rework.json';
			const phaseHandoff = join(
				specRoot,
				'.spec/workspaces/seo/orchestrator/handoffs/review-summit-rework.json'
			);
			// The shape recorded in the live review-satellite-001 handoff, pointed
			// at this network's writer handoff per the runbook rework step.
			const handoff = {
				$schema: 'handoff-v1',
				id: 'review-summit-rework',
				mode: 'blueprint',
				skill: 'write-review-copy',
				blueprint: 'satellite-network-v2',
				phase: 'content-review',
				route: 'satellite',
				objective: 'Review the finished satellite copy for ' + NETWORK_ID + ' and fix concrete defects in place.',
				inputs: {
					writer_brief_path: '/.claude/skills/write-satellite-content/kit/quickref.md',
					writer_brief_section: 'Writing brief',
					previous_phase_handoff_path:
						'/.spec/workspaces/seo/satellite-network/' + NETWORK_ID +
						'/content-handoffs/round-1/content-' + NETWORK_ID + '-r1-b1.json',
					phase_handoff_path: phaseHandoffPath
				},
				verified_inputs: [
					'writer_brief_path',
					'previous_phase_handoff_path',
					'phase_handoff_path'
				],
				outputs: {
					deliverable_dir: '/seo/satellite-network/' + NETWORK_ID + '/',
					log_path: '/.spec/workspaces/seo/logs/writing/write-review-copy/2026-10-09-' + NETWORK_ID + '-content-review.md'
				}
			};
			writeText(phaseHandoff, JSON.stringify(handoff, null, 2) + '\n');

			// Validate with the same context the Skill pretool rule supplies
			// (handoff-schema.ts): handoffPath + deliverySkill, with
			// CLAUDE_PROJECT_DIR at the repo so the fit branch builds.
			const previousProjectDir = process.env.CLAUDE_PROJECT_DIR;
			process.env.CLAUDE_PROJECT_DIR = REPO;
			try {
				const context = createHandoffValidationContext(undefined, {
					handoffPath: phaseHandoffPath,
					deliverySkill: 'write-review-copy'
				});
				const result = validateHandoffSchema(handoff, 'write-review-copy', context);
				expect(
					result.valid,
					'dispatch-context schema errors: ' + result.errors.join('; ')
				).toBe(true);
			} finally {
				if (previousProjectDir === undefined) {
					delete process.env.CLAUDE_PROJECT_DIR;
				} else {
					process.env.CLAUDE_PROJECT_DIR = previousProjectDir;
				}
			}

			// The retained predecessor exists on disk and its network-root inputs
			// resolve to the bound network's artifact root.
			const predecessor = JSON.parse(
				readFileSync(join(handoffsDir, 'content-summit-notes-2026-q4-r1-b1.json'), 'utf8')
			) as { inputs: Record<string, unknown> };
			for (const key of ['manifest_path', 'batch_assignments_path', 'output_path']) {
				const value = predecessor.inputs[key];
				expect(typeof value, 'predecessor inputs.' + key).toBe('string');
				const resolved = resolveRepoPathField(value as string);
				expect(
					resolved === artifactRoot || resolved.startsWith(artifactRoot + '/'),
					'predecessor ' + key + ' must resolve under the bound network root: ' + resolved
				).toBe(true);
			}
		} finally {
			rmSync(artifactRoot, { recursive: true, force: true });
		}
	});
});

describe('satellite lane rerun on a built network', () => {
	function makeConsumer(): { root: string; networkRoot: string; contentDir: string } {
		const root = makeTmp('rework-review-consumer-');
		spawnSync('git', ['init', '-q'], { cwd: root });
		for (const rel of COPIED_FROM_REPO) {
			writeText(join(root, rel), readFileSync(join(REPO, rel), 'utf8'));
		}
		placeControl(root);
		cpSync(SEED_BUSINESS, join(root, '.spec', 'shared', 'business'), { recursive: true });
		// The planted to-review network replaces the seed's pre-content artifact.
		const networkRoot = join(root, 'seo', 'satellite-network', NETWORK_ID);
		rmSync(networkRoot, { recursive: true, force: true });
		cpSync(REVIEW_BEFORE, networkRoot, { recursive: true });
		const contentDir = join(networkRoot, 'site-1', '04-content');
		return { root, networkRoot, contentDir };
	}

	// Rescues at 2026-11-28/2026-12-01 were bun's default 5000ms test timeout
	// expiring mid-subprocess under parallel verify load, not a product failure:
	// the lane runs five CLI subprocesses. The explicit budget keeps the suite
	// green at verify concurrency (satellite-ledger-cli precedent).
	test('edited body blocks assemble, refreshed evidence converges, finalize and verify pass', { timeout: 30000 }, () => {
		const { root, networkRoot, contentDir } = makeConsumer();

		const record = runScript(root, CHECK_REVIEW_EDIT, [
			'record', 'satellite', networkRoot, join(root, 'review.before.json')
		]);
		expectOk(record, 'check-review-edit record');

		const bodyPath = join(contentDir, 'bodies', 'home.body.md');
		const pagePath = join(contentDir, 'pages', 'home.md');
		const briefPath = join(contentDir, 'briefs', 'home.json');
		const evidencePath = join(contentDir, 'evidence', 'home.json');
		const originalBody = readFileSync(bodyPath, 'utf8');
		const originalPage = readFileSync(pagePath, 'utf8');
		const needle = 'She walks the routes she writes about, reads town and county parks pages, and quotes clinicians only from their published material.';
		expect(
			originalBody.includes(needle),
			'fixture body must contain the sentence the edit replaces'
		).toBe(true);
		// The sim edit keeps the link sentinel count and every link target, the
		// invariants compareLane pins.
		writeText(
			bodyPath,
			originalBody.replace(
				needle,
				'She walks the routes she writes about, reads the town and county parks pages, and quotes clinicians only from their published material.'
			)
		);

		const first = runScript(root, ASSEMBLE_SCRIPT, [briefPath, bodyPath]);
		expect(
			first.code,
			'edited body must fail anchor_judgment_body_mismatch: ' + first.stdout + first.stderr
		).toBe(1);
		expect(first.stdout + first.stderr).toContain('anchor_judgment_body_mismatch');
		// Findings abort before any write: the page must be byte-identical.
		expect(readFileSync(pagePath, 'utf8')).toBe(originalPage);

		const reported = (first.stdout + first.stderr).match(/body hashes to ([0-9a-f]{64})/);
		expect(reported, 'finding must report the final body hash').not.toBeNull();
		const finalHash = (reported as RegExpMatchArray)[1];
		const evidence = JSON.parse(readFileSync(evidencePath, 'utf8')) as Record<string, unknown>;
		evidence['anchor_judgments_body_sha256'] = finalHash;
		writeText(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

		const second = runScript(root, ASSEMBLE_SCRIPT, [briefPath, bodyPath]);
		expect(
			second.code,
			'refreshed evidence must assemble: ' + second.stdout + second.stderr
		).toBe(0);
		expect(second.stdout).toContain('ASSEMBLY_OK home ' + finalHash);

		const check = runScript(root, CHECK_REVIEW_EDIT, [
			'check', 'satellite', networkRoot, join(root, 'review.before.json')
		]);
		expectOk(check, 'check-review-edit check');
		expect(check.stdout + check.stderr).not.toContain('title_changed');
		expect(check.stdout + check.stderr).not.toContain('link_targets_changed');
		expect(check.stdout + check.stderr).not.toContain('link_sentinel_changed');

		const finalize = runScript(root, FINALIZE_SCRIPT, [NETWORK_ID]);
		expectOk(finalize, 'finalize-network');
		// Rework reruns produce no checkpoint/dispatch records of their own.
		expect(existsSync(join(networkRoot, 'phase-handoffs'))).toBe(false);
		expect(existsSync(join(networkRoot, 'manifests'))).toBe(false);

		const gateHandoffPath = join(root, 'gate-handoff.json');
		writeText(
			gateHandoffPath,
			readFileSync(GATE_HANDOFF, 'utf8').split(CONSUMER_PLACEHOLDER).join(root)
		);
		// The gate accepts only behind a bound copy verdict: a MISSING/STALE/
		// INVALID exit gets one hand-written pass verdict bound to the
		// collected evidence hash and one rerun.
		writeText(join(root, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md'),
			'---\nmode: blueprint\nblueprint: satellite-network-v2\nphase: content-verify\n' +
			'current_phase_index: 7\nphase_entered_at: 1000\nblueprint_bindings: {"network_id":"' + NETWORK_ID + '"}\nselected_extension_ids: []\n---\n');
		const collect = runScript(root, VERIFY_SCRIPT, [NETWORK_ID, gateHandoffPath]);
		let verify = collect;
		if (collect.code !== 0 && /VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)/.test(collect.stderr)) {
			const evidenceFile = join(networkRoot, '00-network', 'copy-evidence.json');
			const evidence = JSON.parse(readFileSync(evidenceFile, 'utf8')) as { evidence_sha256: string };
			writeText(
				join(networkRoot, '00-network', 'copy-verdict.json'),
				JSON.stringify({
					_schema_version: '1.0.0',
					verdict: 'pass',
					bound_evidence_sha256: evidence.evidence_sha256,
					provenance: 'hand-written',
					findings: []
				}, null, 2) + '\n'
			);
			verify = runScript(root, VERIFY_SCRIPT, [NETWORK_ID, gateHandoffPath]);
		}
		expectOk(verify, 'verify-network');
	});

	test('the planted before.json matches the recorded tree shape', () => {
		expect(existsSync(REVIEW_BEFORE_RECORD)).toBe(true);
		const record = JSON.parse(readFileSync(REVIEW_BEFORE_RECORD, 'utf8')) as {
			lane: string;
			pages: Record<string, unknown>;
		};
		expect(record.lane).toBe('satellite');
		expect(Object.keys(record.pages).length).toBeGreaterThan(0);
	});
});
