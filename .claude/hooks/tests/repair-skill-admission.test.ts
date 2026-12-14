/**
 * repair-skill-admission Test (repair-skill-admission brief)
 *
 * End-to-end coverage for the named-phase admission rule
 * (phase.skill || phase.repairs_with) through the real hook entry point:
 * - C1: a batch-lane.ts repair handoff for content-verify (seo/satellite-network-v2,
 *   repairs_with: write-satellite-batch) dispatched through a meta-batch-slot is
 *   admitted while content-verify is the current phase.
 * - C2: the phase's own skill stays admitted; a batch skill not named by the
 *   phase is refused with a block naming both admitted skills.
 * - C6: a pending checkpoint judges the named gate phase's slot, not the batch
 *   skill's own earlier phase (website/local-business-website, dev-assemble-batch).
 *
 * Harness: scratch repo (.claude symlinked to the real tree) + spawned
 * pretool-skill.ts, mirroring slot-dispatch.test.ts and batch-lane-fixtures.test.ts.
 * Handoffs are emitted by the real batch-lane.ts repair.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import { createScratchRepo } from './harness/scratch-repo';
import { resetWorkspaceCache, setTestSpecRoot } from '../infrastructure/paths';

const SOURCE_ROOT = process.cwd();
const scratch = createScratchRepo('repair-skill-admission-');
const TEMP_ROOT = scratch.root;
// CLAUDE_PROJECT_DIR stays at the real checkout in-process: the scratch is a
// git repo and detectRepoRoot refuses an env dir whose checkout differs from
// cwd. Blueprint parsing anchors at the real tree (identical files through
// the .claude symlink); only spawned hooks get CLAUDE_PROJECT_DIR=TEMP_ROOT.
const restoreSpecRoot = setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const PRETOOL = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const BATCH_LANE = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/batch-lane.ts');
const OBJECTIVE_REL = '.temp/repair-skill-admission-test/objective.txt';

const hookStateCore = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const { mutateHookStateStrict, invalidateCache } = hookStateCore;
const { parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');

afterAll(() => {
  scratch.cleanup();
  // Other test files share this process; hand their spec root back.
  restoreSpecRoot();
});

function writeFile(rel: string, content: string): string {
  const file = path.join(TEMP_ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const rel = (p: string): string => path.relative(TEMP_ROOT, p);

// Blueprint phase index straight from the real blueprint file.
function blueprintPhaseIndexOf(blueprint: string, phase: string): number {
  const phases = parseBlueprintPhases(blueprint);
  const index = phases?.findIndex((candidate) => candidate.name === phase) ?? -1;
  if (index < 0) throw new Error(`blueprint ${blueprint} has no phase ${phase}`);
  return index;
}

function activateWorkspace(workspace: string): void {
  writeFile('.spec/orchestrator/state.md', `---\nworkspace: ${workspace}\n---\n`);
  // activeWorkspace caches in-process; specPath (hook state, logs) must
  // resolve under the workspace this test just activated.
  resetWorkspaceCache();
}

function writeWorkspaceState(workspace: string, phase: string, blueprint: string): void {
  writeFile(
    `.spec/workspaces/${workspace}/orchestrator/state.md`,
    '---\n' +
    'mode: blueprint\n' +
    `blueprint: ${blueprint}\n` +
    'workflow_state: ready\n' +
    `phase: ${phase}\n` +
    `current_phase_index: ${blueprintPhaseIndexOf(blueprint, phase)}\n` +
    `phase_entered_at: ${Date.now()}\n` +
    'blueprint_bindings: {}\n' +
    'selected_extension_ids: []\n' +
    '---\n# state\n'
  );
}

// A gate handoff whose only receipt dir is <logs>/<gate-id>/, matching
// gate-repairs gateReceiptDirs' last candidate. Log paths must satisfy the
// workspace log lane: .spec/workspaces/<ws>/logs/<category>/<skill>/<date>-<task>.md
function writeGateFixture(workspace: string, gateId: string): { handoffRel: string; logDirRel: string } {
  const logDirRel = `.spec/testing/logs/gate`;
  const logPath = `/${logDirRel}/2026-10-21-gate-run.md`;
  writeFile(`${logDirRel}/2026-10-21-gate-run.md`, [
    '---',
    'skill: gate-fixture',
    'status: success',
    '---',
    '',
    '# gate run',
    '',
    '## Summary',
    '',
    'All units checked.',
    '',
    'Coverage: complete',
    ''
  ].join('\n'));
  writeFile(
    `.temp/repair-skill-admission-test/${gateId}-handoff.json`,
    JSON.stringify({ id: gateId, phase: 'gate-fixture', outputs: { log_path: logPath } }, null, 2) + '\n'
  );
  return { handoffRel: `.temp/repair-skill-admission-test/${gateId}-handoff.json`, logDirRel };
}

// Runs the real batch-lane.ts repair inside the scratch root; the repairs
// envelope lands under the bound receipt dir (<log-dir>/<gate-id>/).
function runBatchLaneRepair(
  workspace: string,
  gateId: string,
  repairsYaml: string,
  opts: { prefix: string; phase: string; skill: string; gateHandoffRel: string; logDirRel: string }
): { handoffAbs: string; handoffRel: string } {
  const receiptDirRel = `${opts.logDirRel}/${gateId}`;
  const repairsRel = `${receiptDirRel}/repairs-${opts.prefix}.yaml`;
  writeFile(repairsRel, repairsYaml);
  const envelopeBlueprint = /^blueprint:\s*(\S+)\s*$/m.exec(repairsYaml)?.[1] ?? 'test-blueprint';
  const parentRel = `.temp/repair-skill-admission-test/parent-${opts.prefix}.json`;
  writeFile(parentRel, JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
    blueprint: envelopeBlueprint, phase: opts.phase,
    inputs: {}, outputs: { log_path: '/.temp/repair-skill-admission-test/parent.md' },
  }, null, 2) + '\n');
  const handoffDirRel = `.temp/repair-skill-admission-test/${opts.prefix}-handoffs`;
  const result = spawnSync('bun', [
    BATCH_LANE, 'repair',
    repairsRel,
    handoffDirRel,
    opts.prefix, '1',
    OBJECTIVE_REL,
    `.spec/testing/logs/${opts.skill}`,
    parentRel,
    opts.skill,
    opts.gateHandoffRel
  ], { cwd: TEMP_ROOT, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT }, timeout: 60000 });
  const emitted = fs.existsSync(path.join(TEMP_ROOT, handoffDirRel))
    ? fs.readdirSync(path.join(TEMP_ROOT, handoffDirRel)).filter((f) => f.endsWith('.json')).sort()
    : [];
  if (result.status !== 0 || emitted.length !== 1) {
    throw new Error(`batch-lane repair failed (${result.status}) emitted=${emitted.join(',')}: ${result.stderr}`);
  }
  const handoffAbs = path.join(TEMP_ROOT, handoffDirRel, emitted[0]);
  return { handoffAbs, handoffRel: `/${handoffDirRel}/${emitted[0]}` };
}

function runPretool(slot: string, handoffRel: string, sessionId: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [PRETOOL], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'Skill',
      session_id: sessionId,
      tool_input: { skill: slot, args: handoffRel }
    }),
    encoding: 'utf8',
    timeout: 60000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

// ---------------------------------------------------------------------------
// seo/satellite-network-v2: content-verify repairs_with write-satellite-batch;
// write-satellite-batch's own phase is content-writing.
// ---------------------------------------------------------------------------

const SEO_BP = 'seo/satellite-network-v2';
const WEBSITE_BP = 'website/local-business-website';

// One session lease per checkout lives at .spec/orchestrator/session-lease.json;
// each dispatched test session must start from a free lease.
function clearSessionLease(): void {
  fs.rmSync(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'session-lease.json'), { force: true });
}

function seedSeo(): void {
  clearSessionLease();
  activateWorkspace('seo');
  writeWorkspaceState('seo', 'content-verify', SEO_BP);
  writeFile(OBJECTIVE_REL, 'Repair the flagged units.\n');
}

test('content-verify slot dispatch admits a batch-lane repair handoff for write-satellite-batch', () => {
  seedSeo();
  const gate = writeGateFixture('seo', 'gate-seo-1');
  writeFile('.temp/repair-skill-admission-test/sc/out/site-1/04-content/pages/page-01.md', '# page 01 body\n');
  writeFile('.temp/repair-skill-admission-test/sc/specs/page-01.json', '{ "slug": "page-01" }\n');
  const { handoffRel } = runBatchLaneRepair('seo', 'gate-seo-1', `blueprint: ${SEO_BP}
output_dir: /.temp/repair-skill-admission-test/sc/out
units_per_batch: 8
gate_handoff_id: gate-seo-1
repairs:
- unit_id: site-1/page-01
  unit_type: article
  path: site-1/04-content/pages/page-01.md
  spec_path: /.temp/repair-skill-admission-test/sc/specs/page-01.json
  kind: paragraphs
  items:
  - paragraph_drift: section 2 repeats the intro
  group: site-1
`, { prefix: 'screp', phase: 'content-verify', skill: 'write-satellite-batch', gateHandoffRel: gate.handoffRel, logDirRel: gate.logDirRel });

  // write-satellite-batch pins claude-sonnet-5-5/high -> sonnet-group slot 6.
  const pre = runPretool('meta-batch-slot-6', handoffRel, 'sess-repair-seo-c1');
  expect(pre.status, 'repair dispatch to the gate phase is admitted: ' + pre.stderr + pre.stdout).toBe(0);
});

test('content-verify slot dispatch still admits the phase own skill write-satellite-content', () => {
  seedSeo();
  const handoffRel = writeFile(
    '.temp/repair-skill-admission-test/own-skill-handoff.json',
    JSON.stringify({
      $schema: 'handoff-v1',
      id: 'own-skill-verify-1',
      mode: 'blueprint',
      skill: 'write-satellite-content',
      objective: 'Verify the network pages.',
      blueprint: SEO_BP,
      phase: 'content-verify',
      inputs: {
        mode: 'verify',
        network_config_path: '/.temp/repair-skill-admission-test/network-config.json',
        providers_path: '/.temp/repair-skill-admission-test/providers.json',
        network_id: 'net-2026-09',
        network_root: 'seo/satellite-network/net-2026-09',
        gate_handoff_path: '/.temp/repair-skill-admission-test/own-skill-handoff.json'
      },
      outputs: {
        deliverable_dir: '/.temp/repair-skill-admission-test/own-skill-out/',
        log_path: '/.spec/workspaces/seo/logs/testing/write-satellite-content/2026-10-21-own-verify.md'
      }
    }, null, 2) + '\n'
  );
  writeFile('.temp/repair-skill-admission-test/network-config.json', '{}\n');
  writeFile('.temp/repair-skill-admission-test/providers.json', '{}\n');
  const pre = runPretool('meta-batch-slot-7', '/' + rel(handoffRel), 'sess-repair-seo-c2a');
  expect(pre.status, 'own-skill dispatch stays admitted: ' + pre.stderr + pre.stdout).toBe(0);
});

test('content-verify slot dispatch refuses a foreign batch skill naming both admitted skills', () => {
  seedSeo();
  const handoffRel = writeFile(
    '.temp/repair-skill-admission-test/foreign-skill-handoff.json',
    JSON.stringify({
      $schema: 'handoff-v1',
      id: 'foreign-skill-1',
      mode: 'blueprint',
      skill: 'test-rendered-satellite-batch',
      objective: 'Repair the flagged units.',
      blueprint: SEO_BP,
      phase: 'content-verify',
      inputs: { batch_id: 1, manifest_path: '/.temp/repair-skill-admission-test/manifest.yaml', batch_assignments_path: '/.temp/repair-skill-admission-test/batches.yaml', output_path: '/.temp/repair-skill-admission-test/sc/out/' },
      outputs: { deliverable_dir: '/.temp/repair-skill-admission-test/sc/out/', log_path: '/.spec/workspaces/seo/logs/testing/test-rendered-satellite-batch/2026-10-21-foreign.md' },
      work: { batchId: 'b1', parallel_max: 4, items: [{ unit_id: 'site-1', unit_type: 'site', path: 'site-1/review.json' }] }
    }, null, 2) + '\n'
  );
  const pre = runPretool('meta-batch-slot-1', '/' + rel(handoffRel), 'sess-repair-seo-c2b');
  const combined = String(pre.stderr) + String(pre.stdout);
  expect(pre.status, 'foreign batch skill must be refused').toBe(2);
  expect(combined.includes('write-satellite-content'), 'refusal names the phase skill: ' + combined).toBe(true);
  expect(combined.includes('write-satellite-batch'), 'refusal names the phase repairs_with: ' + combined).toBe(true);
});

// ---------------------------------------------------------------------------
// website/local-business-website: site-client-review (checkpoint gate phase)
// repairs_with dev-assemble-batch, whose own phase development-page-assembly
// sits earlier. A repair handoff naming the gate phase must be judged on the
// gate phase's slot, not the batch skill's own earlier phase.
// ---------------------------------------------------------------------------

function seedWebsite(atPhase: string): void {
  clearSessionLease();
  activateWorkspace('website');
  writeWorkspaceState('website', atPhase, WEBSITE_BP);
  writeFile(OBJECTIVE_REL, 'Apply client review annotations.\n');
}

function seedCheckpointGate(blueprint: string, phase: string, skill: string, scope: string | null): void {
  invalidateCache();
  mutateHookStateStrict((state) => {
    state.checkpoint_gate = {
      blueprint,
      phase,
      phaseIndex: blueprintPhaseIndexOf(blueprint, phase),
      skill,
      scope,
      status: 'awaiting_user',
      createdAt: Date.now(),
      resolvedAt: null,
      phase_entered_at: Date.now() - 5000
    };
  });
}

function emitReviewRepairHandoff(prefix: string): string {
  const gate = writeGateFixture('website', 'gate-web-1');
  writeFile('.temp/repair-skill-admission-test/sa/out/src/pages/index.astro', '<h1>Home</h1>\n');
  const { handoffRel } = runBatchLaneRepair('website', 'gate-web-1', `blueprint: ${WEBSITE_BP}
output_dir: /.temp/repair-skill-admission-test/sa/out
units_per_batch: 8
gate_handoff_id: gate-web-1
repairs:
- unit_id: homepage
  unit_type: page
  path: src/pages/index.astro
  kind: site_annotations
  items:
  - move the hero image above the fold
`, { prefix, phase: 'site-client-review', skill: 'dev-assemble-batch', gateHandoffRel: gate.handoffRel, logDirRel: gate.logDirRel });
  return handoffRel;
}

test('checkpoint gate refuses a repair handoff naming a gate phase later than the checkpoint', () => {
  // The engine runs phase-sequence before checkpoint-gate; parking the
  // workspace before site-client-review would let the sequence rule block
  // first and never exercise the gate. Park at the gate phase; the pending
  // checkpoint's stored phaseIndex still judges the named phase later.
  seedWebsite('site-client-review');
  seedCheckpointGate(WEBSITE_BP, 'deployment-prep', 'dev-cf-workers-deploy', 'prep');
  const handoffRel = emitReviewRepairHandoff('sarep-a');
  const pre = runPretool('meta-batch-slot-1', handoffRel, 'sess-repair-web-c6a');
  const combined = String(pre.stderr) + String(pre.stdout);
  expect(pre.status, 'later gate phase must be refused while the checkpoint is pending').toBe(2);
  expect(/checkpoint/i.test(combined), 'block comes from the checkpoint gate: ' + combined).toBe(true);
});

test('checkpoint gate admits a repair handoff naming the checkpoint own gate phase', () => {
  seedWebsite('site-client-review');
  seedCheckpointGate(WEBSITE_BP, 'site-client-review', 'dev-lens-connector', 'site-review');
  const handoffRel = emitReviewRepairHandoff('sarep-b');
  const pre = runPretool('meta-batch-slot-1', handoffRel, 'sess-repair-web-c6b');
  expect(pre.status, 'repair to the pending checkpoint own phase is admitted: ' + pre.stderr + pre.stdout).toBe(0);
});
