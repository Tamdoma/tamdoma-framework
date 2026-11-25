#!/usr/bin/env bun
/**
 * Image-slot-assignment stage-3 recording driver (brief-4 D9).
 *
 * Builds the trusted consumer at
 * .temp/proof-34b/consumer-image-slot from this worktree's committed HEAD per
 * run (createAcceptanceConsumer; deleted when the run ends — the shared
 * proof-34b consumer is raced by concurrent lanes, same reason
 * composition-spine uses consumer-u4), then
 * runs one real 'claude -p' session per recorded stage through
 * launchSkillSession (skipPermissions: false, parent model claude-sonnet-5-5,
 * effort matching the dispatched skill's pin).
 *
 *   audit:  one Skill dispatch of test-audit-design-impeccable on the
 *           composition-maps-impeccable-audit / composition-slots route over
 *           the seeded criterion-8 fixture pack; the run must mint
 *           findings.json + repairs.json under the minted run dir.
 *   repair: one Skill dispatch of design-compose-batch over a missing_slots
 *           repair unit rebased from the audit recording's repairs.json; the
 *           worker fills the named slot from assignment-manifest.json.
 *
 * Replay-test containment (lesson 2026-10-08, capture-child-reads-replay-test):
 * the consumer carries the lane's synced .claude tree, so before launch the
 * replay test file and this leaf's fixture dir are deleted from the consumer
 * only (never the lane), and after each session the child transcript is
 * scanned for reads of them.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts audit
 *   bun .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts repair
 *   (repair consumes the audit recording; run audit first)
 */
import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  launchSkillSession,
  checkChildTier,
  type SessionRecord,
  type TranscriptEntry,
} from '../../../../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../../../../../hooks/infrastructure/frontmatter-utils';
import { createAcceptanceConsumer, type AcceptanceConsumer } from '../../../../../workflow/scripts/lib/context-acceptance-consumer';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-image-slot';
const FIXTURE_REL = '.claude/hooks/tests/fixtures/image-slot-assignment';
const PACK_REL = FIXTURE_REL + '/pack';
const REC_REL = FIXTURE_REL + '/recordings';
const WORK_TMP = '.temp/proof-34b/isa';
const WS_REL = '.spec/workspaces/isa';
const BLUEPRINT = 'local-business-website';
const COMP_REL = WS_REL + '/deliverables/design/compositions';
const POOL_REL = '.spec/shared/business/media/web/photo-map.json';
const AUDIT_PHASE = 'composition-maps-impeccable-audit';
const AUDIT_SKILL = 'test-audit-design-impeccable';
const REPAIR_SKILL = 'design-compose-batch';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

function fail(msg: string): never {
  throw new Error('capture: ' + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function writeText(abs: string, v: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, v);
}

function readJson(abs: string): unknown {
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

// Build the consumer from this worktree's committed HEAD so the recorded
// run sees exactly this lane's skill docs and hooks; the builder owns the
// read-only trust check, the .claude sync, injector rewrite, git init and
// bun install, and empties the consumer on dispose.
async function syncConsumer(): Promise<AcceptanceConsumer> {
  const consumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER });
  try {
    // Fresh capture state (acceptance-consumer precedent): wipe runtime .spec
    // (hook state, leases), prior captures, and this
    // lane's scratch. The built tree's skill docs and manifests are untouched.
    fs.rmSync(path.join(consumer.root, '.spec'), { recursive: true, force: true });
    fs.rmSync(path.join(consumer.root, '.temp', 'hook-capture'), { recursive: true, force: true });
    fs.rmSync(path.join(consumer.root, WORK_TMP), { recursive: true, force: true });
    // Replay-test containment (criterion 7): the replay test and this leaf's
    // fixture pack must not be readable by the captured child. Consumer only.
    for (const rel of [
      '.claude/hooks/tests/media-intake-spine.test.ts',
      '.claude/hooks/tests/image-slot-assignment.test.ts',
      FIXTURE_REL,
    ]) {
      fs.rmSync(path.join(consumer.root, rel), { recursive: true, force: true });
    }
  } catch (error) {
    consumer.dispose();
    throw error;
  }
  return consumer;
}

// Blueprint-mode dispatches are phase-sequence checked against the workspace
// state's current_phase_index; set the seeded pointer before each launch.
// Returning to an earlier phase is always legal, so repair re-dispatching
// composition-maps under the audit phase pointer passes.
function setWorkspacePhase(phaseName: string): void {
  const statePath = path.join(CONSUMER, WS_REL, 'orchestrator/state.md');
  const bpPath = path.join(CONSUMER, '.claude/workspaces/website/blueprints/' + BLUEPRINT + '.md');
  const bpText = fs.readFileSync(bpPath, 'utf8');
  const fm = extractFrontmatter(bpText) as { phases?: { name?: string }[] };
  const index = (fm.phases ?? []).findIndex((p) => p.name === phaseName);
  if (index < 0) fail('blueprint ' + BLUEPRINT + ' has no phase ' + phaseName);
  const lines = fs.readFileSync(statePath, 'utf8').split('\n').map((line) => {
    if (line.startsWith('phase:')) return 'phase: ' + phaseName;
    if (line.startsWith('current_phase_index:')) return 'current_phase_index: ' + index;
    return line;
  });
  fs.writeFileSync(statePath, lines.join('\n'));
}

// .spec seed files: the consumer archive ships no .spec (consumer-owned
// runtime state), so capture writes the minimum config/state the spec lane
// checks need. Shapes mirror record-composition-spine seeds.
function seedSpec(): void {
  const nowIso = new Date().toISOString();
  writeText(path.join(CONSUMER, '.spec/config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "image-slot-assignment-capture"',
    'last_updated: "' + nowIso + '"',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    '---',
    '',
    '# Project Config',
    '',
    'Recording consumer for the image-slot-assignment stage-3 runs.',
    '',
  ].join('\n'));
  writeText(path.join(CONSUMER, '.spec/orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "image-slot-assignment-capture"',
    'last_updated: "' + nowIso + '"',
    'workspace: isa',
    '---',
    '',
    '# Orchestrator State',
    '',
  ].join('\n'));
  writeText(path.join(CONSUMER, WS_REL, 'orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "image-slot-assignment-capture"',
    'workflow_state: ready',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    'phase: ' + AUDIT_PHASE,
    'current_phase_index: 0',
    'active_agent: null',
    'blocked: false',
    'blocked_reason: null',
    'resume_state_path: null',
    'pending_units: []',
    'failed_units: []',
    'selected_extension_ids: []',
    'last_updated: "' + nowIso + '"',
    '---',
    '',
    '# Workspace State - isa',
    '',
  ].join('\n'));
  writeText(path.join(CONSUMER, '.spec/orchestrator/git-config.yaml'), 'git_automation:\n  enabled: false\n');
  setWorkspacePhase(AUDIT_PHASE);
}

// Materialize the committed fixture pack into the consumer's workspace .spec
// tree at the paths the seeded handoffs and manifest.yaml declare.
function seedPack(): void {
  const pack = path.join(ROOT, PACK_REL);
  for (const [from, to] of [
    ['compositions', COMP_REL],
    ['content', WS_REL + '/deliverables/content'],
    ['component-library', WS_REL + '/deliverables/design/component-library'],
    ['design-system', WS_REL + '/deliverables/design/design-system'],
    ['unit-specs', WS_REL + '/context/writing/isa/unit-specs'],
    ['wireframes', WS_REL + '/deliverables/architecture/wireframes'],
    ['ia.md', WS_REL + '/deliverables/architecture/ia.md'],
  ] as [string, string][]) {
    const src = path.join(pack, from);
    const dst = path.join(CONSUMER, to);
    if (fs.statSync(src).isDirectory()) copyDir(src, dst);
    else copyFile(src, dst);
  }
  copyFile(path.join(pack, 'pool/photo-map.json'), path.join(CONSUMER, POOL_REL));
}

function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(CONSUMER, '.claude', 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== 'string' || typeof fm.effort !== 'string') {
    fail('skill ' + skill + ' missing model/effort pin');
  }
  return { model: fm.model as string, effort: fm.effort as string };
}

function saveCaptureSnapshot(recordingDir: string, session: SessionRecord): void {
  const captureDir = path.join(CONSUMER, '.temp', 'hook-capture');
  const ids = new Set<string>();
  for (const d of session.dispatches) {
    ids.add('pretool-' + d.tool_use_id + '.json');
    ids.add('posttool-' + d.tool_use_id + '.json');
    ids.add('subagentstop-' + d.agent_id + '.json');
  }
  for (const name of ids) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyFile(src, path.join(recordingDir, 'captures', name));
  }
}

function verifyDispatches(recordingDir: string, session: SessionRecord, expectedSkill: string): { model: string; effort: string; pass: boolean; failure: string | null } {
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== expectedSkill) {
    fail('expected exactly one ' + expectedSkill + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  const transcriptAbs = dispatch.child_transcript_path;
  const entries = fs.readFileSync(transcriptAbs, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
  const expected = skillPin(expectedSkill);
  const tier = checkChildTier(dispatch, { path: transcriptAbs, entries }, expected);
  if (!tier.pass) fail('checkChildTier failed: ' + tier.failure);
  copyFile(transcriptAbs, path.join(recordingDir, 'transcript-child.jsonl'));
  return { model: expected.model, effort: expected.effort, pass: tier.pass, failure: tier.failure };
}

// A captured child must never read the replay test or the fixture pack it is
// recorded against (lesson 2026-10-08). Scan the child transcript's raw bytes
// for the synced-test paths; a hit contaminates the recording, so refuse it.
function scanChildForTestReads(recordingDir: string): void {
  const transcript = fs.readFileSync(path.join(recordingDir, 'transcript-child.jsonl'), 'utf8');
  for (const needle of [
    'media-intake-spine.test.ts',
    'image-slot-assignment.test.ts',
    'fixtures/image-slot-assignment',
  ]) {
    if (transcript.includes(needle)) {
      fail('child transcript reads the replay surface (' + needle + '); recapture refused');
    }
  }
}

async function runSession(prompt: string, recordingDir: string, expectedSkill: string): Promise<{ session: SessionRecord; tier: { model: string; effort: string; pass: boolean; failure: string | null } }> {
  // launchSkillSession spawns inherit process.env; strip launcher-affecting
  // vars (same list as the acceptance consumer) for the session duration.
  const saved: Record<string, string> = {};
  for (const key of STRIPPED_ENV) {
    if (process.env[key] !== undefined) {
      saved[key] = process.env[key] as string;
      delete process.env[key];
    }
  }
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: CONSUMER, prompt, ...LAUNCH });
  } finally {
    for (const [k, v] of Object.entries(saved)) process.env[k] = v;
  }
  writeJson(path.join(recordingDir, 'session.json'), session);
  const tier = verifyDispatches(recordingDir, session, expectedSkill);
  saveCaptureSnapshot(recordingDir, session);
  scanChildForTestReads(recordingDir);
  return { session, tier };
}

function writeMeta(recordingDir: string, stage: string, skill: string, prompt: string, tier: { model: string; effort: string; pass: boolean; failure: string | null }): void {
  writeJson(path.join(recordingDir, 'meta.json'), {
    stage,
    skill,
    capture_command: 'bun ' + FIXTURE_REL + '/scripts/capture.ts ' + stage,
    captured_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    launch: { ...LAUNCH, prompt },
    child: { model: tier.model, effort: tier.effort },
    tier_checks: [{ model: tier.model, effort: tier.effort, pass: tier.pass, failure: tier.failure }],
  });
}

const GATE_ID = 'isa-audit';
const PHASE_HANDOFF_REL = WS_REL + '/orchestrator/handoffs/isa-finalize.json';
const GATE_HANDOFF_REL = WS_REL + '/orchestrator/handoffs/' + GATE_ID + '.json';
const RUNS_REL = WS_REL + '/deliverables/design/composition-slot-audit';

async function stageAudit(): Promise<void> {
  const consumer = await syncConsumer();
  try {
    const recDir = path.join(ROOT, REC_REL, 'audit');
    fs.rmSync(recDir, { recursive: true, force: true });
    seedSpec();
    seedPack();
    setWorkspacePhase(AUDIT_PHASE);

    const phaseHandoff = {
      $schema: 'handoff-v1',
      id: 'isa-finalize',
      mode: 'blueprint',
      skill: 'design-create-compositions',
      blueprint: BLUEPRINT,
      phase: 'composition-maps-finalize',
      objective: 'Finalize composition maps for the image-slot-assignment fixture family.',
      inputs: {
        output_path: '/' + COMP_REL + '/',
        component_map: '/' + WS_REL + '/deliverables/design/component-library/_component-map.json',
        component_library_path: '/' + WS_REL + '/deliverables/design/component-library',
        content_path: '/' + WS_REL + '/deliverables/content',
        unit_specs_path: '/' + WS_REL + '/context/writing/isa/unit-specs',
        ia_path: '/' + WS_REL + '/deliverables/architecture/ia.md',
        design_system_path: '/' + WS_REL + '/deliverables/design/design-system',
      },
      verified_inputs: ['output_path', 'component_map', 'content_path'],
      outputs: {
        deliverable_dir: '/' + COMP_REL + '/',
        log_path: '/' + WS_REL + '/logs/design/design-create-compositions/isa-finalize.md',
      },
      user_confirmation: { proceed: true },
    };
    writeJson(path.join(CONSUMER, PHASE_HANDOFF_REL), phaseHandoff);
    writeJson(path.join(recDir, 'inputs', 'phase-handoff.json'), phaseHandoff);

    const gateHandoff = {
      $schema: 'handoff-v1',
      id: GATE_ID,
      mode: 'blueprint',
      skill: AUDIT_SKILL,
      blueprint: BLUEPRINT,
      phase: AUDIT_PHASE,
      route: 'composition-slots',
      objective: 'Audit the image-slot-assignment fixture compositions for unfilled slots and emit missing_slots repairs.',
      inputs: { phase_handoff_path: '/' + PHASE_HANDOFF_REL },
      verified_inputs: ['phase_handoff_path'],
      outputs: {
        deliverable_dir: '/' + RUNS_REL + '/',
        log_path: '/' + WS_REL + '/logs/testing/' + AUDIT_SKILL + '/isa-audit.md',
      },
      user_confirmation: { proceed: true },
    };
    writeJson(path.join(CONSUMER, GATE_HANDOFF_REL), gateHandoff);
    writeJson(path.join(recDir, 'handoff.json'), gateHandoff);

    const prompt = 'Invoke the Skill tool with skill "' + AUDIT_SKILL + '" and args "/' + GATE_HANDOFF_REL + '". Then stop.';
    const { tier: auditTier } = await runSession(prompt, recDir, AUDIT_SKILL);

    const runParent = path.join(CONSUMER, RUNS_REL);
    const runDirs = fs.existsSync(runParent)
      ? fs.readdirSync(runParent).filter((d) => d.startsWith(AUDIT_PHASE + '-')).sort()
      : [];
    if (runDirs.length !== 1) fail('expected one minted run dir under ' + runParent + ', got ' + JSON.stringify(runDirs));
    const runDir = path.join(runParent, runDirs[0]);
    for (const name of ['findings.json', 'repairs.json']) {
      if (!fs.existsSync(path.join(runDir, name))) fail('audit did not write ' + path.join(runDir, name));
      copyFile(path.join(runDir, name), path.join(recDir, 'output', name));
    }
    const findings = readJson(path.join(runDir, 'findings.json')) as {
      verdict?: unknown;
      findings?: { unit_id?: unknown; items?: unknown[] }[];
    };
    if (findings.verdict !== 'fail') fail('audit verdict is not fail: ' + JSON.stringify(findings));
    const itemTexts = (findings.findings ?? []).flatMap((f) =>
      (Array.isArray(f.items) ? f.items : []).map((i) => String(i)));
    const codes = new Set(
      itemTexts.map((i) => /:\s*(\w+)\s*$/.exec(i)?.[1] ?? ''),
    );
    for (const code of ['suggestion_only', 'empty_plural', 'missing']) {
      if (!codes.has(code)) fail('recorded findings miss the ' + code + ' gap; items: ' + JSON.stringify(itemTexts));
    }
    const repairs = readJson(path.join(runDir, 'repairs.json')) as { repairs?: Record<string, unknown>[] };
    if (!Array.isArray(repairs.repairs) || repairs.repairs.length === 0) {
      fail('repairs.json carries no repair units');
    }
    for (const unit of repairs.repairs) {
      if (typeof unit.photo_map_path !== 'string' || unit.photo_map_path === '') {
        fail('repair unit missing photo_map_path: ' + JSON.stringify(unit));
      }
    }

    // Inputs snapshot = the compositions dir the audit's own check call read:
    // post-assign, assignment-manifest.json included.
    copyDir(path.join(CONSUMER, COMP_REL), path.join(recDir, 'inputs', 'compositions'));
    copyFile(path.join(CONSUMER, POOL_REL), path.join(recDir, 'inputs', 'pool', 'photo-map.json'));
    const log = path.join(CONSUMER, WS_REL, 'logs/testing', AUDIT_SKILL, 'isa-audit.md');
    if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'output', 'log.md'));
    writeMeta(recDir, 'audit', AUDIT_SKILL, prompt, auditTier);
    console.log('audit captured: ' + path.join(recDir, 'output'));
  } finally {
    consumer.dispose();
  }
}

async function stageRepair(): Promise<void> {
  const auditRepairs = path.join(ROOT, REC_REL, 'audit', 'output', 'repairs.json');
  if (!fs.existsSync(auditRepairs)) fail('audit recording missing; run audit first');
  const consumer = await syncConsumer();
  try {
    const recDir = path.join(ROOT, REC_REL, 'repair');
    fs.rmSync(recDir, { recursive: true, force: true });
    seedSpec();
    seedPack();
    setWorkspacePhase(AUDIT_PHASE);

    // Derive the reviewed fixture assignment, then present the flagged hero
    // without its fill. The repair must restore the member from the pool.
    const grownMap = readJson(path.join(CONSUMER, POOL_REL)) as {
      revision: string;
      entries: Record<string, unknown>[];
    };
    grownMap.revision = 'isa-pool-r2';
    const source: string = '.spec/shared/business/media/photos/plumbing-team.jpg';
    const derivative: string = '.spec/shared/business/media/web/photos/plumbing-team.webp';
    const seed: string = path.join(CONSUMER, COMP_REL, source);
    copyFile(seed, path.join(CONSUMER, derivative));
    grownMap.entries.push({
      source_path: source,
      source_hash: 'sh-plumbing-team',
      output_path: derivative,
      output_hash: 'oh-plumbing-team',
      width: 1920,
      height: 1280,
      bytes: fs.statSync(seed).size,
      kind: 'photo',
    });
    writeJson(path.join(CONSUMER, POOL_REL), grownMap);
    const assign = spawnSync(
      'bun',
      [
        '.claude/skills/_shared/scripts/image-slot-assignment.ts', 'assign',
        '--compositions', COMP_REL + '/',
        '--writer-manifest', WS_REL + '/deliverables/content/manifest.yaml',
        '--secondary', COMP_REL + '/_secondary-units.txt',
      ],
      { cwd: CONSUMER, encoding: 'utf8' },
    );
    if (assign.status !== 0) fail('seeded assign failed: ' + assign.stderr);
    const assignmentManifest = path.join(CONSUMER, COMP_REL, 'assignment-manifest.json');
    if (!fs.existsSync(assignmentManifest)) fail('seeded assign wrote no manifest');
    const servicePath: string = path.join(CONSUMER, COMP_REL, 'templates/service.json');
    const service = readJson(servicePath) as {
      contentArea: { sections: [{ images?: object[] }] };
    };
    delete service.contentArea.sections[0].images;
    writeJson(servicePath, service);

    const recordedEnvelope = readJson(auditRepairs) as { output_dir?: unknown; repairs?: Record<string, unknown>[] };
    const recorded = (recordedEnvelope.repairs ?? []).find((u) => u.unit_id === 'service');
    if (recorded === undefined) fail('audit repairs.json carries no service unit');
    const { kind, items, ...rest } = recorded;
    if (kind !== 'missing_slots' || !Array.isArray(items)) {
      fail('audit service repair unit is not a missing_slots item list: ' + JSON.stringify(recorded));
    }
    const outdirRel = '/' + COMP_REL + '/';
    const unitRel = typeof recorded.path === 'string' && recorded.path !== '' ? recorded.path : 'templates/service.json';
    const unitOut = outdirRel + unitRel;
    const photoMapPath: string = '/' + POOL_REL;
    const repairUnit = {
      ...rest,
      repair: { kind, items },
      photo_map_path: photoMapPath,
      photo_notes_path: null,
      source_paths: [photoMapPath],
      path: unitOut,
      output_path: unitOut,
    };

    const handoff = {
      $schema: 'handoff-v1',
      id: 'isa-repair-b1',
      mode: 'blueprint',
      skill: REPAIR_SKILL,
      blueprint: BLUEPRINT,
      phase: 'composition-maps',
      objective: 'Repair the composition-maps-impeccable-audit missing_slots findings: fill each named image slot from the assignment manifest, never from suggestion text.',
      inputs: {
        batch_id: 1,
        manifest_path: '/' + WORK_TMP + '/repairs.json',
        batch_assignments_path: outdirRel + '_batch-assignments.yaml',
        business_data_path: '/.spec/shared/business/',
        output_path: outdirRel,
      },
      verified_inputs: ['output_path'],
      outputs: {
        deliverable_dir: outdirRel,
        // Skill-lane logs are unwritable for a repair batch: the handoff's
        // route context carries parent-mapped repair subroutine ids
        // (targeted/missing-slots) that validate-log-route resolves against
        // design-compose-batch/subroutines/, which does not exist, so every
        // skill-lane log write is blocked. The sanctioned freeform lane is
        // .spec/workspaces/<ws>/user/. (Substrate finding F3 in the report.)
        log_path: '/' + WS_REL + '/user/isa-repair-b1-log.md',
      },
      work: { batchId: 'b1', parallel_max: 1, items: [repairUnit] },
      user_confirmation: { proceed: true },
    };
    const handoffRel = WS_REL + '/orchestrator/handoffs/isa-repair-b1.json';
    fs.mkdirSync(path.join(CONSUMER, WS_REL, 'user'), { recursive: true });
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);
    copyFile(auditRepairs, path.join(CONSUMER, WORK_TMP, 'repairs.json'));

    // Inputs snapshot = what the worker's turn-1 reads resolve to.
    copyDir(path.join(CONSUMER, COMP_REL), path.join(recDir, 'inputs', 'compositions'));
    copyFile(assignmentManifest, path.join(recDir, 'inputs', 'assignment-manifest.json'));
    copyFile(path.join(CONSUMER, POOL_REL), path.join(recDir, 'inputs', 'photo-map.json'));
    copyFile(path.join(CONSUMER, WS_REL, 'context/writing/isa/unit-specs/service.yaml'), path.join(recDir, 'inputs', 'unit-specs', 'service.yaml'));
    copyFile(path.join(CONSUMER, WS_REL, 'deliverables/design/component-library/_component-map.json'), path.join(recDir, 'inputs', 'component-map.json'));
    copyFile(path.join(CONSUMER, WS_REL, 'deliverables/design/design-system/tokens.yaml'), path.join(recDir, 'inputs', 'tokens.yaml'));
    copyFile(path.join(CONSUMER, WS_REL, 'deliverables/architecture/wireframes/service.md'), path.join(recDir, 'inputs', 'wireframes', 'service.md'));
    copyFile(path.join(CONSUMER, WS_REL, 'deliverables/content/pages/plumbing.md'), path.join(recDir, 'inputs', 'content', 'plumbing.md'));

    const prompt = 'Invoke the Skill tool with skill "' + REPAIR_SKILL + '" and args "/' + handoffRel + '". Then stop.';
    const { tier: repairTier } = await runSession(prompt, recDir, REPAIR_SKILL);

    const produced = path.join(CONSUMER, COMP_REL, 'templates', 'service.json');
    if (!fs.existsSync(produced)) fail('repair worker did not write ' + produced);
    copyFile(produced, path.join(recDir, 'output', 'templates', 'service.json'));
    const log = path.join(CONSUMER, WS_REL, 'user', 'isa-repair-b1-log.md');
    if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'output', 'log.md'));
    writeMeta(recDir, 'repair', REPAIR_SKILL, prompt, repairTier);
    console.log('repair captured: ' + path.join(recDir, 'output', 'templates', 'service.json'));
  } finally {
    consumer.dispose();
  }
}

const stage = process.argv[2];
if (stage === 'audit') await stageAudit();
else if (stage === 'repair') await stageRepair();
else fail('usage: capture.ts audit|repair');
