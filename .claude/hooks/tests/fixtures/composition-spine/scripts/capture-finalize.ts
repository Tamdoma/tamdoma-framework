#!/usr/bin/env bun
/**
 * Finalize recording driver (receiving-contract-draft leaf, done-criterion 5).
 *
 * Runs one real design-create-compositions composition-maps-finalize session
 * inside a replay consumer built from this worktree's committed HEAD
 * (createReplayConsumer). The stage's handoff is drafted by the real
 * handoff-resolver inside the consumer with this case's recorded operator
 * values as its --overlay, then admitted by the real validate-handoff hook
 * before the session launches through launchSkillSession. A draft that is
 * not RESOLVED stops the case and the report is recorded instead of a
 * session (.claude/workflow/scripts/lib/phase-capture.ts).
 *
 * Staged upstream recordings compose the finalize input surface — the
 * locked stage-2/family set from the leaf design ("that recording's
 * composer output", D7), whose own recorded validation passed all gates:
 *   - output_path          recordings/stage-2/output/ (templates/ + _secondary-units.txt)
 *   - component_map        family/component-library/_component-map.json
 *   - component_root       family/component-library/ (operator-bound input)
 *   - ia_path              family/ia/architecture.md (staged at the producer pattern)
 *   - content_path         finalize-inputs/content/ (family's writer units + an
 *                          authored home unit so Gate 11's orphan check resolves
 *                          the IA's only CUSTOM page)
 *   - design_system_path   family/design-system/tokens.yaml
 *   - unit_specs_path      recordings/write-content/artifacts/unit-specs/
 *   - asset surface        family/public/ (heater.png resolves under repo root)
 *
 * The worktree must be clean and committed: the consumer archives HEAD.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts
 *     [--evidence-root <dir>]   default: a fresh mkdtemp under os.tmpdir()
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  argValue,
  applySessionEnv,
  cleanup,
  fail,
  log,
  mergeAvailableModels,
  record,
  writeJson,
  writeSpecRoots,
} from '../../client-voice-spine/scripts/capture-shared';
import {
  captureStage,
  CONSUMER_TOKEN,
  type CaptureStageResult,
  type StageSpec,
} from '../../../../../workflow/scripts/lib/phase-capture';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import type { ResolverReport, UserOverlay } from '../../../../../hooks/types/contracts';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURES = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'composition-spine');
const REC = path.join(FIXTURES, 'recordings');
const REC_DIR = path.join(REC, 'finalize');

const WORKSPACE = 'website';
const BLUEPRINT = 'local-business-website';
const PHASE = 'composition-maps-finalize';
const SKILL = 'design-create-compositions';
const PROJECT = 'spine';
const TARGET = { workspace: WORKSPACE, blueprint: BLUEPRINT } as const;

const WS_REL = '.spec/workspaces/' + WORKSPACE;
const HANDOFF_REL = WS_REL + '/orchestrator/handoffs/spine-compositions-finalize.json';
const DELIV = WS_REL + '/deliverables';
const OUT_DIR_REL = DELIV + '/design/compositions/' + PROJECT;

// The consumer's fixture tree is removed so the session's tool surface stays
// on the staged .spec inputs; staged copies come from this tree's committed
// recordings, never from inside the consumer's fixture dir.
const STRIP_RELS: readonly string[] = [
  '.claude/hooks/tests/fixtures/composition-spine',
  '.claude/hooks/tests/composition-spine.test.ts',
  '.claude/hooks/tests/receiving-contract-draft.test.ts',
];

interface JsonObject {
  [key: string]: unknown;
}

// Recorded operator values for the finalize dispatch: objective, the
// operator-bound inputs (output_path is operator/workspace territory;
// component_root has no producer or canonical pattern), and the two handoff
// destinations.
const OPERATOR_VALUES: UserOverlay = {
  objective:
    'Validate the composition deliverables for the Spine Fixture Plumbing site. ' +
    'Run every composition-validator gate in order over the staged ' +
    'templates/service.json and custom/home.json, write the validation report ' +
    'to _composition-notes.md and the vocabulary manifest to _vocabulary-manifest.json ' +
    'under output_path, and record the run in the handoff log.',
  inputs: {
    output_path: '/' + OUT_DIR_REL + '/',
    component_root: '/' + DELIV + '/design/components/' + PROJECT + '/component-library/',
  },
  outputs: {
    deliverable_dir: '/' + OUT_DIR_REL + '/',
    log_path: '/' + WS_REL + '/logs/design/' + SKILL + '/2026-10-18-spine-compositions-finalize.md',
  },
};

function stageSpec(): StageSpec {
  return {
    label: 'finalize',
    skill: SKILL,
    phase: PHASE,
    project: PROJECT,
    handoffRel: HANDOFF_REL,
    operatorValues: OPERATOR_VALUES,
    stageArtifacts: [
      // The composition deliverables the finalize run validates: stage-2's
      // composer output (the only recorded all-gates-YES composition set).
      { from: path.join(REC, 'stage-2', 'output', 'templates'), to: OUT_DIR_REL + '/templates' },
      // Gate 1 requires a composition for every CUSTOM IA page; the family IA
      // lists Home `/` as CUSTOM but the recorded walk never composed it (out
      // of stage-2's objective scope). finalize-inputs/custom/home.json is the
      // composer-shaped coverage file the live run validates — props-only
      // literal bindings, verified against check-candidate-bindings.js.
      { from: path.join(FIXTURES, 'finalize-inputs', 'custom'), to: OUT_DIR_REL + '/custom' },
      // Pre-staged SECONDARY list (contact) so Gate 0's --secondary file exists.
      { from: path.join(REC, 'stage-2', 'output', '_secondary-units.txt'), to: OUT_DIR_REL + '/_secondary-units.txt' },
      // Producer-pattern destinations the resolver's canonical bindings hit.
      {
        from: path.join(FIXTURES, 'family', 'component-library', '_component-map.json'),
        to: DELIV + '/design/components/' + PROJECT + '/_component-map.json',
      },
      {
        from: path.join(FIXTURES, 'family', 'component-library', '_component-library.html'),
        to: DELIV + '/design/components/' + PROJECT + '/_component-library.html',
      },
      // component_root: the operator-bound input whose astroComponent paths
      // (sections/*.astro) resolve under this staged library dir.
      {
        from: path.join(FIXTURES, 'family', 'component-library'),
        to: DELIV + '/design/components/' + PROJECT + '/component-library',
      },
      { from: path.join(FIXTURES, 'family', 'ia', 'architecture.md'), to: DELIV + '/architecture/ia/' + PROJECT + '.md' },
      // finalize-inputs/content = family's writer units + manifest plus the
      // authored `home` unit Gate 11 resolves for custom/home.json.
      { from: path.join(FIXTURES, 'finalize-inputs', 'content'), to: DELIV + '/writing/pages/' + PROJECT },
      {
        from: path.join(FIXTURES, 'family', 'design-system', 'tokens.yaml'),
        to: DELIV + '/design/systems/' + PROJECT + '/tokens.yaml',
      },
      // Asset surface: the binding's /public/heater.png resolves beneath the
      // repo root when the gate's asset_root is the checkout root.
      { from: path.join(FIXTURES, 'family', 'public'), to: 'public' },
      // Writer unit specs at the interpolated phase-input path
      // (the draft emits [workspace]/[project] substituted).
      {
        from: path.join(REC, 'write-content', 'artifacts', 'unit-specs'),
        to: WS_REL + '/context/writing/' + PROJECT + '/unit-specs',
      },
    ],
  };
}

function seedConsumer(consumer: string): void {
  for (const rel of STRIP_RELS) fs.rmSync(path.join(consumer, rel), { recursive: true, force: true });
  writeSpecRoots(consumer, TARGET);
}

function writeStopped(dir: string, result: CaptureStageResult, spec: StageSpec): void {
  writeJson(path.join(dir, 'draft-report.json'), result.report);
  writeJson(path.join(dir, 'operator-values.json'), spec.operatorValues);
  writeJson(path.join(dir, 'stop.json'), {
    status: result.report.status,
    phase: spec.phase,
    skill: spec.skill,
    unresolved_fields: [...result.report.missing_fields, ...result.report.ambiguous_fields].map((f) => f.key),
  });
  fail('draft ' + result.report.status + ': recorded the stop at ' + dir + ' without launching a session');
}

// Flat per-case layout: recording root itself is the stage dir (one stage).
function writeRecording(consumer: ReplayConsumer, dir: string, result: CaptureStageResult, spec: StageSpec, caseWallMs: number): void {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  writeJson(path.join(dir, 'draft-report.json'), result.report);
  writeJson(path.join(dir, 'operator-values.json'), spec.operatorValues);
  const session = result.session;
  if (session === undefined) fail('resolved result without a session record');
  const dispatch = session.record.dispatches[0];
  record(consumer.root, dispatch.child_transcript_path, path.join(dir, 'transcript-child.jsonl'));
  const captureDir = path.join(consumer.root, '.temp', 'hook-capture');
  for (const name of [
    'pretool-' + dispatch.tool_use_id + '.json',
    'posttool-' + dispatch.tool_use_id + '.json',
    'subagentstop-' + dispatch.agent_id + '.json',
  ]) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) record(consumer.root, src, path.join(dir, 'captures', name));
  }
  record(consumer.root, path.join(consumer.root, spec.handoffRel), path.join(dir, 'handoff.json'));
  writeJson(path.join(dir, 'claude-result.json'), JSON.parse(session.claude_result.split(consumer.root).join(CONSUMER_TOKEN)));
  const relativized = JSON.parse(JSON.stringify(session.record).split(consumer.root).join(CONSUMER_TOKEN)) as JsonObject;
  (relativized.dispatches as { child_transcript_path?: string }[])[0].child_transcript_path = 'transcript-child.jsonl';
  writeJson(path.join(dir, 'session.json'), relativized);

  // The validator writes its report and, when the run reaches Gate 7, the
  // vocabulary manifest under output_path. A run that never reached Gate 7
  // failed the criterion, so a missing manifest stops the driver.
  const notes = path.join(consumer.root, OUT_DIR_REL, '_composition-notes.md');
  if (!fs.existsSync(notes)) fail('validator did not write ' + OUT_DIR_REL + '/_composition-notes.md');
  record(consumer.root, notes, path.join(dir, 'output', '_composition-notes.md'));
  const vocab = path.join(consumer.root, OUT_DIR_REL, '_vocabulary-manifest.json');
  if (!fs.existsSync(vocab)) fail('validator halted before Gate 7: ' + OUT_DIR_REL + '/_vocabulary-manifest.json not written');
  record(consumer.root, vocab, path.join(dir, 'output', '_vocabulary-manifest.json'));
  const logSrc = path.join(consumer.root, String(OPERATOR_VALUES.outputs?.log_path).replace(/^\//, ''));
  if (fs.existsSync(logSrc)) record(consumer.root, logSrc, path.join(dir, 'output', 'log.md'));

  writeJson(path.join(dir, 'meta.json'), {
    case: 'finalize',
    capture_command: 'bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts',
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    blueprint: BLUEPRINT,
    workspace: WORKSPACE,
    project: PROJECT,
    phase: PHASE,
    artifact_root: OUT_DIR_REL,
    wall_ms: caseWallMs,
    session: {
      skill: SKILL,
      phase: PHASE,
      handoff_rel: spec.handoffRel,
      session_id: session.record.session_id,
      wall_ms: session.wall_ms,
      total_cost_usd: session.total_cost_usd,
      expected_child: session.expected_child,
    },
  });
  log('recorded ' + path.relative(ROOT, dir));
}

async function capture(consumer: ReplayConsumer): Promise<void> {
  seedConsumer(consumer.root);
  const spec = stageSpec();
  const started = Date.now();
  const result: CaptureStageResult = await captureStage(consumer, TARGET, spec);
  const wallMs = Date.now() - started;
  if (result.status === 'stopped') {
    writeStopped(REC_DIR, result, spec);
    return;
  }
  writeRecording(consumer, REC_DIR, result, spec, wallMs);
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const evidenceRoot = path.resolve(
    argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'composition-finalize-')),
  );
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, 'finalize-sonnet-5-5-high');
  let status = 0;
  let consumer: ReplayConsumer | null = null;
  try {
    consumer = await createReplayConsumer(evidenceDir);
    mergeAvailableModels(consumer.root);
    applySessionEnv(consumer);
    await capture(consumer);
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    status = 1;
  } finally {
    if (!cleanup(evidenceRoot, evidenceDir)) status = 1;
  }
  return status;
}

if (import.meta.main) process.exit(await main());
