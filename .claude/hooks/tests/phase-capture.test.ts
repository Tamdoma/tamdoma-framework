/**
 * phase-capture test
 *
 * Covers the shared stage-capture entry
 * .claude/workflow/scripts/lib/phase-capture.ts end to end at the smallest
 * real boundary: a minimal private consumer (mkdtemp root, git init, a
 * .claude symlink to this checkout's .claude, launcher vars stripped),
 * seeded .spec state, the real handoff-resolver draft subprocess, the real
 * validate-handoff and release-session-lease scripts, and an injected
 * launch seam so the session it starts can be asserted without a live
 * model call. Spawned scripts resolve .claude paths through the symlink
 * and bare imports (js-yaml) through the script's real path, so no
 * archive, install or node_modules copy is needed.
 *
 * Proves the leaf's done-criteria at machinery level:
 *   - a RESOLVED draft writes the resolver handoff and launches (criterion 1's
 *     machinery; the real session recording is the capture run itself)
 *   - a MISSING draft stops before launch, naming the unresolved fields, and
 *     an AMBIGUOUS draft never launches either (criterion 2)
 *   - every required key in the written handoff is accounted for by the
 *     resolver draft or the recorded operator values (criterion 3)
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  captureStage,
  type CaptureStageResult,
  type StageSpec,
} from '../../workflow/scripts/lib/phase-capture';
import type { ReplayConsumer } from '../../workflow/scripts/lib/satellite-replay-consumer';
import type { SessionRecord } from '../../workflow/scripts/lib/session-trace';
import type { ResolverReport, UserOverlay } from '../types/contracts';

const REPO = join(import.meta.dir, '..', '..', '..');
const WS_REL = '.spec/workspaces/landing-pages';
const HANDOFF_REL = WS_REL + '/orchestrator/handoffs/landing-research-001.json';
const EXEC_HANDOFF_REL = WS_REL + '/orchestrator/handoffs/landing-execution-missing-copy-execution-001.json';
const BUSINESS_REL = '.spec/shared/business';

const LANDING_TARGET = { workspace: 'landing-pages', blueprint: 'advertising-landing-page', bindings: { offer_slug: 'month-end-close-review' } };
const PROJECT = 'month-end-close-review';

const date = (): string => new Date().toISOString().slice(0, 10);

function runGit(args: string[], cwd: string): string {
  const run = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (run.status !== 0) throw new Error('git ' + args.join(' ') + ' failed: ' + run.stderr);
  return run.stdout.trim();
}

// Minimal private consumer: an empty mkdtemp root with git init and a
// .claude symlink to this checkout. Resolver subprocesses walkUpFind the
// root through the symlink; bun resolves their bare imports from each
// script's real path, so no node_modules is installed or linked.
function makeConsumer(scratch: string): ReplayConsumer {
  const root = join(scratch, 'consumer');
  mkdirSync(root, { recursive: true });
  runGit(['init', '-q'], root);
  symlinkSync(join(REPO, '.claude'), join(root, '.claude'), 'dir');
  const env: Record<string, string | undefined> = { ...process.env, CLAUDE_PROJECT_DIR: undefined, TAMDOMA_TEST_SPEC_ROOT: undefined, ANTHROPIC_API_KEY: undefined };
  return { root, revision: runGit(['rev-parse', 'HEAD'], REPO), env: env as Record<string, string>, trap_log_path: join(scratch, 'trap.log'), trap_preload_flag: '--preload=nope', tracked_bytes: [] };
}

function seed(consumer: ReplayConsumer, rels: readonly string[]): void {
  for (const rel of rels) {
    const abs = join(consumer.root, rel);
    if (rel.endsWith('/')) mkdirSync(abs, { recursive: true });
    else {
      mkdirSync(join(abs, '..'), { recursive: true });
      writeFileSync(abs, 'seed\n');
    }
  }
}

const RESEARCH_VALUES: UserOverlay = {
  objective: "Find verbatim customer words for this business's offer, audience and market, and keep /.spec/shared/business/voc/research.md current.",
  route: 'default',
  outputs: {
    log_path: '/' + WS_REL + '/logs/writing/write-research-voc/' + date() + '-' + PROJECT + '-research.md',
    deliverable_dir: '/' + WS_REL + '/user/research/' + PROJECT + '/',
    business_paths: ['/' + BUSINESS_REL + '/voc/research.md'],
  },
};

// Mirrors the recorded execution-missing operator-values.json: the execution
// route carries only outputs; every input resolves from the blueprint.
const EXEC_VALUES_NO_PREP = {
  objective: 'Write the Ledgerline free month-end close review landing page copy from the prepared packet.',
  route: 'execution',
  outputs: {
    deliverable_dir: '/' + WS_REL + '/deliverables/writing/landing-page-copy/' + PROJECT + '/',
    log_path: '/' + WS_REL + '/logs/writing/write-draft-landing-copy/' + date() + '-' + PROJECT + '-execution-missing-execution.md',
  },
};

// A launch seam: writes a minimal transcript the tier check accepts, returns a
// session record naming the spec's skill; records each call.
function fakeLaunch(calls: { launch: unknown[] }): (args: { consumer: string; prompt: string; model: string; effort: string }) => Promise<SessionRecord> {
  return async (args) => {
    calls.launch.push(args);
    const session_id = 'session-fake-1';
    const tool_use_id = 'toolu_fake_1';
    const agent_id = 'agent-fake-1';
    const child_transcript_path = join(args.consumer, '.temp', 'fake-child.jsonl');
    mkdirSync(join(child_transcript_path, '..'), { recursive: true });
    writeFileSync(
      child_transcript_path,
      JSON.stringify({ type: 'assistant', agentId: agent_id, sessionId: session_id, effort: 'medium', message: { model: 'claude-opus-5-5' } }) + '\n',
    );
    return {
      argv: ['claude'],
      cwd: args.consumer,
      session_id,
      dispatches: [
        {
          session_id,
          skill: 'write-research-voc',
          handoff_path: '/' + HANDOFF_REL,
          tool_use_id,
          agent_id,
          child_transcript_path,
          dispatched_at: 't0',
          stopped_at: 't1',
        },
      ],
    };
  };
}

describe('phase-capture captureStage', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'phase-capture-'));
  const consumer = makeConsumer(scratch);
  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  test('the consumer fixture carries no whole-checkout archive or install', () => {
    const entries = readdirSync(consumer.root);
    expect(entries.length, 'minimal private consumer root, got ' + entries.join(', ')).toBeLessThanOrEqual(8);
    const nm = join(consumer.root, 'node_modules');
    expect(
      !existsSync(nm) || lstatSync(nm).isSymbolicLink(),
      'consumer must not hold an installed node_modules',
    ).toBe(true);
  });

  test('resolved research draft writes the handoff, launches, and every required input is draft- or operator-sourced', async () => {
    seed(consumer, [BUSINESS_REL + '/']);
    const calls = { launch: [] as unknown[] };
    const staged = { from: join(consumer.root, 'x-recorded.md'), to: BUSINESS_REL + '/voc/research.md' };
    writeFileSync(staged.from, 'consumer path <consumer>/p\n');
    const spec: StageSpec = {
      label: 'research',
      skill: 'write-research-voc',
      phase: 'info-gathering-research',
      project: PROJECT,
      handoffRel: HANDOFF_REL,
      operatorValues: RESEARCH_VALUES,
      stageArtifacts: [staged],
    };
    const result: CaptureStageResult = await captureStage(consumer, LANDING_TARGET, spec, { launch: fakeLaunch(calls) });
    expect(result.status).toBe('resolved');
    expect(calls.launch.length).toBe(1);

    // Staged artifact landed with the <consumer> token rewritten.
    const stagedText = readFileSync(join(consumer.root, BUSINESS_REL, 'voc', 'research.md'), 'utf8');
    expect(stagedText).toBe('consumer path ' + consumer.root + '/p\n');

    // The written handoff is the resolver draft, validated in place.
    const handoff = JSON.parse(readFileSync(join(consumer.root, HANDOFF_REL), 'utf8')) as Record<string, unknown>;
    expect(handoff.skill).toBe('write-research-voc');
    expect(handoff.phase).toBe('info-gathering-research');
    expect(handoff.blueprint).toBe('advertising-landing-page');
    const inputs = handoff.inputs as Record<string, unknown>;
    expect(inputs.business_data_path).toBe('/.spec/shared/business/');

    // Criterion 3: every required key came from resolved_fields (real resolver
    // sources) or the recorded operator values, never a hand-built literal.
    const report = result.report;
    for (const key of Object.keys(inputs)) {
      const resolved = report.resolved_fields.some((f) => f.key === key);
      const operatorSupplied = Object.prototype.hasOwnProperty.call(RESEARCH_VALUES.inputs ?? {}, key);
      expect(resolved || operatorSupplied, 'required input ' + key + ' has no draft/operator provenance').toBe(true);
      if (operatorSupplied) {
        const field = report.resolved_fields.find((f) => f.key === key);
        expect(field?.source, 'operator value ' + key + ' must resolve through user_overlay').toBe('user_overlay');
        expect(inputs[key]).toBe((RESEARCH_VALUES.inputs as Record<string, unknown>)[key]);
      }
    }
  });

  test('copy-execution draft without the prep packet stops MISSING before launch, naming the field', async () => {
    // The execution handoff resolves section_sequence_path from the skill's
    // produces declaration; the business inputs exist, the prep packet does
    // not, so the draft reports it MISSING and no session launches. Mirrors
    // the recorded execution-missing case.
    seed(consumer, [
      BUSINESS_REL + '/voc/research.md',
      BUSINESS_REL + '/campaigns/brief.md',
      BUSINESS_REL + '/goals/audience.md',
      BUSINESS_REL + '/goals/conversion.md',
      WS_REL + '/deliverables/writing/landing-page-copy/' + PROJECT + '/',
    ]);
    const calls = { launch: [] as unknown[] };
    const spec: StageSpec = {
      label: 'copy-execution',
      skill: 'write-draft-landing-copy',
      phase: 'copy-execution',
      project: PROJECT,
      handoffRel: EXEC_HANDOFF_REL,
      operatorValues: EXEC_VALUES_NO_PREP,
      stageArtifacts: [],
    };
    const result = await captureStage(consumer, LANDING_TARGET, spec, { launch: fakeLaunch(calls) });
    expect(result.status).toBe('stopped');
    expect(result.report.status).toBe('MISSING');
    const names = result.report.missing_fields.map((f) => f.key);
    expect(names).toContain('section_sequence_path');
    expect(calls.launch.length).toBe(0);
    expect(existsSync(join(consumer.root, EXEC_HANDOFF_REL))).toBe(false);
  });

  test('an ambiguous draft never launches (synthetic report through the launch gate)', async () => {
    const calls = { launch: [] as unknown[] };
    const ambiguousReport: ResolverReport = {
      status: 'AMBIGUOUS' as const,
      draft_handoff: { $schema: 'handoff-v1', id: 'x', mode: 'blueprint', skill: 'write-draft-landing-copy', inputs: {} },
      resolved_fields: [],
      ambiguous_fields: [{ key: 'wireframe_path', status: 'AMBIGUOUS', source: 'canonical_path', verification_required: true }],
      missing_fields: [],
      verification_actions: [],
      orchestrator_next_steps: [],
    };
    const spec: StageSpec = {
      label: 'copy-prep',
      skill: 'write-draft-landing-copy',
      phase: 'copy-prep',
      project: PROJECT,
      handoffRel: EXEC_HANDOFF_REL,
      operatorValues: EXEC_VALUES_NO_PREP,
      stageArtifacts: [],
    };
    const result = await captureStage(consumer, LANDING_TARGET, spec, { launch: fakeLaunch(calls), draft: () => ambiguousReport });
    expect(result.status).toBe('stopped');
    expect(result.report.status).toBe('AMBIGUOUS');
    expect(calls.launch.length).toBe(0);
  });
});
