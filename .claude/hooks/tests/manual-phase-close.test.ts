/**
 * manual-phase-close Test (done-criteria 1, 2, 4, 5, 6, 7)
 *
 * Every `skill: manual` phase is a checkpoint: entry and advance arm the gate,
 * approval or CHECKPOINT OVERRIDE: SKIP resolves it with no dispatch record.
 * Scenario-driven against the real shipped blueprint files on a temp git root:
 * blueprint entry (enterBlueprintChecked), gate arming
 * (armManualCheckpointGate), gate resolution (resolveCheckpointGate) and
 * worker-phase completion (openDeclaredOutputAuthority + completeDispatch),
 * the same in-process surfaces manual-gate-entry.test.ts and
 * step-commit-baseline.test.ts drive. The seo excursion runs caller and
 * callee as two workspace spec trees under one root sentinel, exactly the
 * shape blueprint-call.md describes.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import {
  applyPendingCheckpointToStateContent,
  armManualCheckpointGate,
  enterBlueprintChecked,
  getCheckpointGate,
  invalidateCache as hookStateInvalidateCache,
  readHookState,
  reconcileChecked,
  resolveCheckpointGate,
  withProgression
} from '../infrastructure/hook-state';
import type { BlueprintEntryResult, ReconcilePhaseResult, StampedCheckpointGate } from '../infrastructure/hook-state';
import type { CheckpointGateState } from '../infrastructure/hook-state-core';
import {
  invalidatePhaseSkillCache,
  parseBlueprintPhases,
  parseEffectivePhases
} from '../infrastructure/phase-actor';
import { resetWorkspaceCache, rootSpecDir, rootSpecPath } from '../infrastructure/paths';
import { invalidateCache as skillRegistryInvalidateCache } from '../infrastructure/skill-registry';
import { invalidateGitConfigCache } from '../infrastructure/git-config';
import { openDeclaredOutputAuthority } from '../pretool/declared-output-window';
import { completeDispatch } from '../posttool/skill-completion';
import { mutateHookStateStrict, type SkillDispatch } from '../infrastructure/hook-state-core';
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts');
const SESSION = 'session-manual-phase-close';
let project: TempProjectRoot;
let tempRoot = '';
let previousCwd = '';
let handoffSeq = 0;

const PHASE0_BLUEPRINTS: Array<{ bp: string; ws: string; bindings: Record<string, string>; file: string }> = [
  { bp: 'landing-pages/advertising-landing-page', ws: 'landing-pages', bindings: { offer_slug: 'offer-x' }, file: 'landing-pages/blueprints/advertising-landing-page.md' },
  { bp: 'website/ecommerce-website', ws: 'website', bindings: {}, file: 'website/blueprints/ecommerce-website.md' },
  { bp: 'website/local-business-website', ws: 'website', bindings: {}, file: 'website/blueprints/local-business-website.md' },
  { bp: 'website/national-brand-website', ws: 'website', bindings: {}, file: 'website/blueprints/national-brand-website.md' }
];

// ---------------------------------------------------------------------------
// Fixture plumbing
// ---------------------------------------------------------------------------

function writeFile(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function specRoot(): string {
  return rootSpecDir();
}

function wsSpecDir(ws: string): string {
  return path.join(specRoot(), 'workspaces', ws);
}

function wsStatePath(ws: string): string {
  return path.join(wsSpecDir(ws), 'orchestrator', 'state.md');
}

function invalidateCaches(): void {
  resetWorkspaceCache();
  hookStateInvalidateCache();
  invalidatePhaseSkillCache();
  skillRegistryInvalidateCache();
  invalidateGitConfigCache();
}

function writeSentinel(frontmatter: string): void {
  writeFile(rootSpecPath('orchestrator', 'state.md'), `---\n${frontmatter}\n---\n\n# Root State\n`);
  invalidateCaches();
}

function writeWorkspaceState(ws: string, frontmatter: string): void {
  writeFile(wsStatePath(ws), `---\n${frontmatter}\n---\n\n# Workspace State\n`);
  invalidateCaches();
}

function readWorkspaceFrontmatter(ws: string): Record<string, string> {
  const raw = fs.readFileSync(wsStatePath(ws), 'utf8');
  const fm = raw.split('---')[1] ?? '';
  const out: Record<string, string> = {};
  for (const line of fm.split('\n')) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

function wsPhase(ws: string): string {
  return readWorkspaceFrontmatter(ws).phase ?? '';
}

function wsHookState(ws: string): Record<string, any> {
  const p = path.join(wsSpecDir(ws), 'orchestrator', '.hook-state.json');
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}

function seedWorkspaceAt(ws: string, blueprint: string, phase: string, index: number, enteredAt = 1750000000000, extensionIds: string[] = []): void {
  writeWorkspaceState(ws, [
    'mode: blueprint',
    `blueprint: ${blueprint}`,
    'workflow_state: ready',
    `phase: ${phase}`,
    `current_phase_index: ${index}`,
    `phase_entered_at: ${enteredAt}`,
    'blueprint_bindings: {}',
    `selected_extension_ids: ${JSON.stringify(extensionIds)}`
  ].join('\n'));
}

function seedEmptyWorkspace(ws: string): void {
  writeWorkspaceState(ws, 'mode: direct');
}

/** One orchestration lease per checkout, at the root control plane. */
function seedSessionLease(): void {
  writeFile(rootSpecPath('orchestrator', 'session-lease.json'),
    JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));
}

/** Fresh blueprint walk start through the real progression writer. */
function enterBlueprint(blueprint: string, bindings: Record<string, string> = {}): BlueprintEntryResult {
  return withProgression<BlueprintEntryResult>((state, snapshot, content) =>
    enterBlueprintChecked(state, snapshot, content, { blueprint, bindings, atPhase: null }));
}

/**
 * Arm the manual gate for the current phase the way phase entry does:
 * armManualCheckpointGate bound to the live snapshot's phase_entered_at,
 * written into state.md's pending-checkpoint body.
 */
function armCurrentGate(blueprint: string): CheckpointGateState | null {
  return withProgression<CheckpointGateState | null>((state, snapshot) => {
    const resolution = parseEffectivePhases(snapshot);
    if (resolution.status !== 'resolved' || snapshot.currentPhaseIndex === null || snapshot.phaseEnteredAt === null) {
      return { result: null, write: null };
    }
    const armed = armManualCheckpointGate(state, blueprint, resolution.phases, snapshot.currentPhaseIndex, snapshot.phaseEnteredAt);
    return {
      result: armed,
      write: armed ? (c: string) => applyPendingCheckpointToStateContent(c, armed) : null
    };
  });
}

function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt }),
    env: { ...process.env },
    cwd: tempRoot,
    encoding: 'utf8',
    timeout: 30000
  });
  if (reply.status !== 0) throw new Error('prompt hook failed: ' + String(reply.stderr));
}

function stampedGateProof(): { kind: 'stamp'; stampedGate: StampedCheckpointGate } {
  hookStateInvalidateCache();
  const gate = getCheckpointGate();
  if (gate?.prompt_stamp === undefined) {
    throw new Error('checkpoint gate has no prompt stamp: ' + JSON.stringify(gate));
  }
  return { kind: 'stamp', stampedGate: gate as StampedCheckpointGate };
}

function approve(): Extract<ReturnType<typeof resolveCheckpointGate>, { status: 'resolved' }> {
  runPrompt('approve');
  const stampedGate = stampedGateProof().stampedGate;
  const resolution = resolveCheckpointGate({ action: 'approve', phase: stampedGate.phase, owner: 'approve-checkpoint', proof: { kind: 'stamp', stampedGate } });
  if (resolution.status !== 'resolved') throw new Error('gate resolution refused: ' + JSON.stringify(resolution));
  return resolution;
}

function skip(): Extract<ReturnType<typeof resolveCheckpointGate>, { status: 'resolved' }> {
  const resolution = resolveCheckpointGate({ action: 'skip' });
  if (resolution.status !== 'resolved') throw new Error('gate resolution refused: ' + JSON.stringify(resolution));
  return resolution;
}

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: tempRoot, encoding: 'utf8' }).replace(/\n$/, '');
}

function headSha(): string {
  return git(['rev-parse', 'HEAD']);
}

function resetRuntime(): void {
  fs.rmSync(specRoot(), { recursive: true, force: true });
  resetHookState();
  writeFile(path.join(specRoot(), 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
  seedSessionLease();
  invalidateCaches();
}

interface WorkerPhaseOpts {
  ws: string;
  blueprint: string;
  phase: string;
  skill: string;
  /** Repo-relative deliverable dir; the step's files are written inside it. */
  deliverableDir: string;
  inputs?: Record<string, unknown>;
  /** Extra files written inside the dispatch window, keyed by repo-relative path. */
  extraOutputs?: Record<string, string>;
}

/**
 * One realistic worker-phase lifecycle: handoff + admission (baseline
 * capture), step writes, success log, verified completion. Commits the
 * phase's declared outputs, then arms or advances per the phase's flag.
 */
function completeWorkerPhase(opts: WorkerPhaseOpts): void {
  const n = ++handoffSeq;
  const handoffRel = `.spec/workspaces/${opts.ws}/orchestrator/handoffs/h-${n}-${opts.phase}.json`;
  const logRel = `.spec/workspaces/${opts.ws}/logs/testing/${opts.skill}/2026-11-12-${opts.phase}-${n}.md`;
  const handoff = {
    $schema: 'handoff-v1',
    id: `h-${n}-${opts.phase}`,
    mode: 'blueprint',
    skill: opts.skill,
    blueprint: opts.blueprint,
    phase: opts.phase,
    objective: `${opts.phase} work`,
    inputs: opts.inputs ?? {},
    outputs: { log_path: logRel, deliverable_dir: opts.deliverableDir },
    user_confirmation: { proceed: true }
  } as unknown as ParsedHandoff;
  writeFile(path.join(tempRoot, handoffRel), JSON.stringify(handoff, null, 2));

  openDeclaredOutputAuthority(handoffRel, handoff, {
    sessionId: SESSION,
    skillName: opts.skill,
    toolUseId: `tu-${n}`
  });

  // The checked progression refuses dispatches opened at the same ms tick
  // the phase was entered (the restart case). Real hook processes are
  // separated enough to never collide; in-process this fixture does, so the
  // record is stamped strictly after phase_entered_at, matching production.
  const enteredAt = Number(readWorkspaceFrontmatter(opts.ws).phase_entered_at);
  mutateHookStateStrict((state) => {
    const rec = state.skill_dispatches?.[handoffRel];
    if (rec !== undefined && rec.opened_at <= enteredAt) rec.opened_at = enteredAt + 1;
  });

  // The step's outputs: files under the declared deliverable dir plus any
  // route-declared extras, then the execution log the verifier reads.
  writeFile(path.join(tempRoot, opts.deliverableDir, `${opts.phase}-output.md`), `# ${opts.phase} output\n`);
  for (const [rel, content] of Object.entries(opts.extraOutputs ?? {})) {
    writeFile(path.join(tempRoot, rel), content);
  }
  writeFile(path.join(specRoot(), logRel.replace(/^\.spec\//, '')),
    `---\nskill: ${opts.skill}\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid ${opts.phase}.\n\nCoverage: complete\n`);

  const record = readHookState(true).skill_dispatches?.[handoffRel];
  expect(record, `dispatch record for ${opts.phase}`).toBeDefined();
  completeDispatch(record!, { skillName: opts.skill, argsPath: handoffRel, handoff });
  // A checkpointed phase keeps its credited records; a non-checkpoint phase
  // auto-advances and purges them. Either way the completion passed.
  const after = readHookState(true).skill_dispatches?.[handoffRel];
  expect(after === undefined || after.completed_at !== undefined,
    `${opts.phase} dispatch credited`).toBe(true);
}

function hookDispatches(): Record<string, SkillDispatch> {
  return readHookState(true).skill_dispatches ?? {};
}

// ---------------------------------------------------------------------------
// Fixture root
// ---------------------------------------------------------------------------

beforeAll(() => {
  project = createTempProjectRoot('manual-phase-close-');
  tempRoot = project.root;
  previousCwd = process.cwd();
  process.chdir(tempRoot);

  for (const subtree of [
    ['workspaces'],
    ['extensions'],
    ['schemas'],
    ['skills', 'test-verify'],
    ['skills', 'test-audit-technical-seo'],
    ['skills', 'write-research-voc'],
    ['workflow', 'orchestrator', 'blueprint-call.md']
  ]) {
    fs.cpSync(
      path.join(SOURCE_ROOT, '.claude', ...subtree),
      path.join(tempRoot, '.claude', ...subtree),
      { recursive: true }
    );
  }
  // walk-rewind fixture blueprint: two manual checkpoint phases wrapped in
  // worker phases plus a parallel_with cohort slot. Rewind tests drive the
  // composed sequence in-process.
  writeFile(path.join(tempRoot, '.claude', 'workspaces', 'global', 'blueprints', 'test-rewind.md'), `---
workspace_package: global
workspace_scope: global
artifact_root: test-rewind/
phases:
  - name: p1
    skill: manual
    checkpoint: true
  - name: w1
    skill: test-verify
    parallel-with: w1b
  - name: w1b
    skill: test-verify
  - name: p2
    skill: manual
    checkpoint: true
  - name: w2
    skill: test-verify
  - name: p3
    skill: manual
    checkpoint: true
  - name: w3
    skill: test-verify
    parallel-with: w3b
  - name: w3b
    skill: test-verify
  - name: p4
    skill: manual
    checkpoint: true
  - name: w4
    skill: test-verify
    checkpoint: true
  - name: p5
    skill: manual
    checkpoint: true
extension_points:
  - after_phase: p5
    extension_ids:
      - fixture-extension-proof
---
# test-rewind
`);

  const nodeModulesRoot = path.dirname(path.dirname(require.resolve('js-yaml/package.json')));
  fs.symlinkSync(nodeModulesRoot, path.join(tempRoot, 'node_modules'), 'junction');

  execFileSync('git', ['init', tempRoot], { stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: tempRoot, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: tempRoot, stdio: 'pipe' });
  fs.writeFileSync(path.join(tempRoot, 'README.md'), '# test\n');
  execFileSync('git', ['add', '.'], { cwd: tempRoot, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: tempRoot, stdio: 'pipe' });
});

beforeEach(() => {
  resetRuntime();
});

afterAll(() => {
  process.chdir(previousCwd);
  invalidateCaches();
  resetHookState();
  project.cleanup();
});

// ---------------------------------------------------------------------------
// C1: fresh entry arms project-init; approval advances with no dispatch
// ---------------------------------------------------------------------------

for (const { bp, ws, bindings } of PHASE0_BLUEPRINTS) {
  test(`C1 ${bp}: project-init enters armed, approval reaches info-gathering with no dispatch record`, () => {
    writeSentinel(`workspace: ${ws}`);
    seedEmptyWorkspace(ws);

    const entry = enterBlueprint(bp, bindings);
    expect(entry.status).toBe('entered');
    expect(entry.status === 'entered' && entry.phase).toBe('project-init');

    const gate = getCheckpointGate();
    expect(gate, 'project-init checkpoint armed on entry').not.toBeNull();
    expect(gate?.phase).toBe('project-init');
    expect(gate?.skill).toBe('manual');
    expect(gate?.status).toBe('awaiting_user');

    const resolution = approve();
    expect(resolution.status).toBe('resolved');
    expect(resolution.advancement?.status === 'advanced' && resolution.advancement.to).toBe('info-gathering');
    expect(wsPhase(ws)).toBe('info-gathering');

    // C1's second half: approval moved the walk with no dispatch record for
    // the manual phase.
    expect(Object.values(hookDispatches()).filter((d) => d.handoff_path.includes('project-init')),
      'project-init opened no skill dispatch').toHaveLength(0);
    // The next manual checkpoint phase arms awaiting its own answer.
    expect(getCheckpointGate()?.phase).toBe('info-gathering');
  });
}

// ---------------------------------------------------------------------------
// C2: project-init prose keeps business-input setup, drops pre-entry commands
// ---------------------------------------------------------------------------

test('C2: project-init prose asks for no pre-entry command and keeps business-input setup', () => {
  for (const { bp, file } of PHASE0_BLUEPRINTS) {
    const text = fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'workspaces', file), 'utf8');
    const section = text.slice(text.indexOf('### Phase 0'));
    const phase0 = section.slice(0, section.indexOf('### Phase 1') === -1 ? section.length : section.indexOf('### Phase 1'));
    expect(phase0.length, `${bp} Phase 0 section found`).toBeGreaterThan(0);
    expect(phase0, `${bp} business-input structure stays`).toContain('/.spec/shared/business/');
    for (const command of ['admin-project-init', 'admin-activate-workspace', 'admin-select-blueprint']) {
      expect(phase0, `${bp} must not re-run ${command}`).not.toContain(command);
    }
    expect(phase0, `${bp} checkpoint prose`).toMatch(/Checkpoint:\*\*\s*Yes/);
  }
});

// ---------------------------------------------------------------------------
// C4: terminal manual phases finish on operator approval
// ---------------------------------------------------------------------------

const TERMINAL_PHASES: Array<{ ws: string; bp: string; phase: string }> = [
  { ws: 'seo', bp: 'seo/data-led-pr-campaign', phase: 'pr-final-review' },
  { ws: 'website', bp: 'website/technical-seo-fix', phase: 'consumption-finalize' }
];

for (const { ws, bp, phase } of TERMINAL_PHASES) {
  test(`C4 ${bp}: ${phase} approval completes the walk`, () => {
    const phases = parseBlueprintPhases(bp);
    expect(phases, `${bp} phases parse`).not.toBeNull();
    const index = phases!.findIndex((p) => p.name === phase);
    expect(index, `${phase} exists`).toBeGreaterThanOrEqual(0);
    expect(index, `${phase} is the last phase`).toBe(phases!.length - 1);

    writeSentinel(`workspace: ${ws}`);
    seedWorkspaceAt(ws, bp, phase, index);
    expect(armCurrentGate(bp)?.phase).toBe(phase);

    const resolution = approve();
    expect(resolution.status).toBe('resolved');
    expect(resolution.advancement?.status === 'advanced' && resolution.advancement.to).toBe('completed');
    expect(wsPhase(ws)).toBe('completed');
    expect(getCheckpointGate(), 'no gate survives blueprint completion').toBeNull();
  });
}

// ---------------------------------------------------------------------------
// C5: seo-audit-call stays armed through the excursion; approval after the
//     return moves the caller on
// ---------------------------------------------------------------------------

test('C5: seo-audit-call gate survives the seo excursion; approval lands at url-indexing-quote (seo-fix-call removed)', () => {
  const CALLER_BP = 'website/ecommerce-website';
  const CALLEE_BP = 'seo/technical-seo-audit';
  const callerPhases = parseBlueprintPhases(CALLER_BP)!;
  const offerIdx = callerPhases.findIndex((p) => p.name === 'seo-audit-offer');
  const callIdx = callerPhases.findIndex((p) => p.name === 'seo-audit-call');
  const indexingIdx = callerPhases.findIndex((p) => p.name === 'url-indexing-quote');
  expect(offerIdx).toBeGreaterThanOrEqual(0);
  expect(callIdx).toBe(offerIdx + 1);
  expect(indexingIdx).toBe(callIdx + 1);
  expect(callerPhases[indexingIdx + 1]?.name).toBe('url-indexing');

  writeSentinel('workspace: website');
  seedWorkspaceAt('website', CALLER_BP, 'seo-audit-offer', offerIdx);
  expect(armCurrentGate(CALLER_BP)?.phase).toBe('seo-audit-offer');

  // The offer's approval arms the call phase's gate: the gate exists before
  // the excursion opens.
  expect(approve().advancement?.status).toBe('advanced');
  expect(wsPhase('website')).toBe('seo-audit-call');
  const callGate = getCheckpointGate();
  expect(callGate, 'call gate armed on arrival').not.toBeNull();
  expect(callGate?.phase).toBe('seo-audit-call');
  expect(callGate?.skill).toBe('manual');

  // Drive rule steps 4-5: frame written, callee workspace activated.
  writeSentinel(`workspace: seo
blueprint_call:
  caller_workspace: website
  caller_blueprint: ecommerce-website
  caller_phase: seo-audit-call
  caller_phase_index: ${callIdx}
  callee_workspace: seo
  callee_blueprint: technical-seo-audit
  opened_at: "2026-10-17T00:00:00.000Z"`);
  seedEmptyWorkspace('seo');
  const calleeEntry = enterBlueprint(CALLEE_BP);
  expect(calleeEntry.status === 'entered' && calleeEntry.phase).toBe('seo-spider-preflight');
  // Non-manual checkpoints arm nothing at entry: the phase dispatches first
  // and its verified completion arms the gate.
  expect(getCheckpointGate(), 'entry arms no gate for a checkpointed worker phase').toBeNull();

  // The caller's gate lives in the caller workspace's hook state, untouched
  // by the callee workspace's excursion.
  const callerHook = wsHookState('website');
  expect(callerHook.checkpoint_gate?.phase, 'caller gate survives in caller hook state').toBe('seo-audit-call');

  const shaAtOpen = headSha();
  completeWorkerPhase({
    ws: 'seo', blueprint: CALLEE_BP, phase: 'seo-spider-preflight',
    skill: 'test-audit-technical-seo', deliverableDir: 'seo/audit-fixture/preflight'
  });
  expect(getCheckpointGate()?.phase).toBe('seo-spider-preflight');
  expect(approve().advancement?.status).toBe('advanced');
  expect(wsPhase('seo')).toBe('seo-spider-crawl');

  completeWorkerPhase({
    ws: 'seo', blueprint: CALLEE_BP, phase: 'seo-spider-crawl',
    skill: 'test-audit-technical-seo', deliverableDir: 'seo/audit-fixture/crawl'
  });
  expect(getCheckpointGate(), 'non-checkpoint phase arms nothing').toBeNull();
  expect(wsPhase('seo')).toBe('seo-analysis');

  // The analysis route's findings.json carries ownership: shared, so its
  // deliverable dir must be the canonical workspace deliverable pack; the
  // completion promotes it to .spec/shared/deliverables.
  const analysisDir = '.spec/workspaces/seo/deliverables/seo/technical-seo-audit/fixture-site';
  const shaBeforeAnalysis = headSha();
  completeWorkerPhase({
    ws: 'seo', blueprint: CALLEE_BP, phase: 'seo-analysis',
    skill: 'test-audit-technical-seo', deliverableDir: analysisDir,
    inputs: { deliverable_dir: analysisDir },
    extraOutputs: {
      [`${analysisDir}/findings.json`]: '{"findings":[],"provenance":{"target_host":"fixture.test"}}\n',
      [`${analysisDir}/remediation-plan.md`]: '# Remediation plan\n'
    }
  });
  expect(wsPhase('seo')).toBe('seo-review');
  const reviewGate = getCheckpointGate();
  expect(reviewGate?.phase).toBe('seo-review');
  expect(reviewGate?.skill).toBe('manual');

  // Criterion 5's final step commit, verified phase-locally: the analysis
  // outputs are promoted to .spec/shared (runtime state, never committed),
  // so HEAD does not move and the durable evidence is the promoted pack at
  // the shared root carrying the route's declared outputs before the caller
  // is restored. A non-'.spec' declared path would show up as a new commit
  // here; none exists for this route by design.
  expect(headSha(), 'analysis commits no git-visible outputs (its pack promotes to .spec/shared)').toBe(shaBeforeAnalysis);
  // The promotion root is the audit pack dir (category 'seo', name
  // 'technical-seo-audit'); the site slug lives beneath it.
  const promotedRoot = path.join(tempRoot, '.spec/shared/deliverables/seo/technical-seo-audit');
  for (const file of ['promotion.yaml', 'fixture-site/findings.json', 'fixture-site/remediation-plan.md']) {
    expect(fs.existsSync(path.join(promotedRoot, file)), `promoted pack carries ${file}`).toBe(true);
  }
  const promotionMeta = fs.readFileSync(path.join(promotedRoot, 'promotion.yaml'), 'utf8');
  expect(promotionMeta).toContain('original_path: .spec/workspaces/seo/deliverables/seo/technical-seo-audit/');

  // Drive rule step 7: the callee's final-phase completion (the step commit
  // above) must finish before the caller is restored. seo-review is manual:
  // its approval carries no step commit and completes the callee.
  expect(approve().advancement?.status).toBe('advanced');
  expect(wsPhase('seo')).toBe('completed');
  expect(getCheckpointGate()).toBeNull();

  // Drive rule step 8: restore the caller, then the caller's approval comes.
  writeSentinel('workspace: website');
  const restoredGate = getCheckpointGate();
  expect(restoredGate?.phase, 'caller gate survived the excursion').toBe('seo-audit-call');
  expect(restoredGate?.skill).toBe('manual');

  const resolution = approve();
  expect(resolution.status).toBe('resolved');
  expect(resolution.advancement?.status === 'advanced' && resolution.advancement.to).toBe('url-indexing-quote');
  expect(wsPhase('website')).toBe('url-indexing-quote');
  // url-indexing-quote is a dev-index-urls worker phase: no manual gate arms on
  // entry; the checkpoint arms only after the quote worker completes.
  expect(getCheckpointGate(), 'no checkpoint gate armed on landing at url-indexing-quote').toBeNull();
});

// ---------------------------------------------------------------------------
// C6: decline/abort — the operator's own checkpoint skip of the caller's armed
//     seo-audit-call moves the caller on with a skipped outcome
// ---------------------------------------------------------------------------

test('C6 abort: operator skip of the call gate records skipped and lands at url-indexing-quote (seo-fix-call removed)', () => {
  const CALLER_BP = 'website/local-business-website';
  const callerPhases = parseBlueprintPhases(CALLER_BP)!;
  const offerIdx = callerPhases.findIndex((p) => p.name === 'seo-audit-offer');
  const callIdx = offerIdx + 1;

  writeSentinel('workspace: website');
  seedWorkspaceAt('website', CALLER_BP, 'seo-audit-offer', offerIdx);
  expect(armCurrentGate(CALLER_BP)?.phase).toBe('seo-audit-offer');
  expect(approve().advancement?.status).toBe('advanced');
  expect(wsPhase('website')).toBe('seo-audit-call');
  expect(getCheckpointGate()?.phase_entered_at, 'call gate bound to its entry').toBeDefined();

  // Excursion opened, then abandoned: restore the caller and give the skip on
  // the caller's own armed seo-audit-call gate (CHECKPOINT OVERRIDE: SKIP).
  writeSentinel(`workspace: seo
blueprint_call:
  caller_workspace: website
  caller_blueprint: local-business-website
  caller_phase: seo-audit-call
  caller_phase_index: ${callIdx}
  callee_workspace: seo
  callee_blueprint: technical-seo-audit
  opened_at: "2026-10-17T00:00:00.000Z"`);
  writeSentinel('workspace: website');

  const resolution = skip();
  expect(resolution.status).toBe('resolved');
  expect(resolution.advancement?.status === 'advanced' && resolution.advancement.to).toBe('url-indexing-quote');
  expect(wsPhase('website')).toBe('url-indexing-quote');

  const outcomes = readHookState(true).checkpoint_outcomes ?? {};
  const skipped = Object.values(outcomes).find((o) => o.phase === 'seo-audit-call');
  expect(skipped, 'skipped outcome recorded for seo-audit-call').toBeDefined();
  expect(skipped!.outcome).toBe('skipped');
  expect(skipped!.origin).toBe('user-command');
  expect(getCheckpointGate(), 'no checkpoint gate armed on landing at url-indexing-quote').toBeNull();
});

test('C6 decline: offer skip plus call skip lands at url-indexing-quote (seo-fix-call removed)', () => {
  const CALLER_BP = 'website/national-brand-website';
  const callerPhases = parseBlueprintPhases(CALLER_BP)!;
  const offerIdx = callerPhases.findIndex((p) => p.name === 'seo-audit-offer');

  writeSentinel('workspace: website');
  seedWorkspaceAt('website', CALLER_BP, 'seo-audit-offer', offerIdx);
  expect(armCurrentGate(CALLER_BP)?.phase).toBe('seo-audit-offer');

  // The offer's own answer declines the excursion; the caller still stands at
  // the call phase, and the second answer skips the armed call gate.
  expect(skip().advancement?.status).toBe('advanced');
  expect(wsPhase('website')).toBe('seo-audit-call');
  expect(getCheckpointGate()?.phase).toBe('seo-audit-call');

  expect(skip().advancement?.status).toBe('advanced');
  expect(wsPhase('website')).toBe('url-indexing-quote');
  const outcomes = Object.values(readHookState(true).checkpoint_outcomes ?? {});
  const skippedCalls = outcomes.filter((o) => o.phase === 'seo-audit-call' && o.outcome === 'skipped');
  expect(skippedCalls, 'call skip recorded').toHaveLength(1);
  expect(getCheckpointGate(), 'no checkpoint gate armed on landing at url-indexing-quote').toBeNull();
});

test('C6 runbook: blueprint-call.md names the operator skip on the caller gate and approval after the return', () => {
  const runbook = fs.readFileSync(path.join(tempRoot, '.claude', 'workflow', 'orchestrator', 'blueprint-call.md'), 'utf8');
  const drive = runbook.slice(runbook.indexOf('## Drive Rule'), runbook.indexOf('## Abort Rule'));
  const abort = runbook.slice(runbook.indexOf('## Abort Rule'), runbook.indexOf('## Related Runbooks'));
  expect(drive).toContain('CHECKPOINT OVERRIDE: SKIP');
  expect(abort).toContain('CHECKPOINT OVERRIDE: SKIP');
  expect(drive, 'approval follows the return').toMatch(/approv\w*[^.\n]*after[^.\n]*(restor|return)/i);
});

const URL_INDEXING_BUILDERS: Array<{ bp: string; file: string }> = [
  { bp: 'website/ecommerce-website', file: 'website/blueprints/ecommerce-website.md' },
  { bp: 'website/local-business-website', file: 'website/blueprints/local-business-website.md' },
  { bp: 'website/national-brand-website', file: 'website/blueprints/national-brand-website.md' }
];

for (const { bp, file } of URL_INDEXING_BUILDERS) {
  test(`C8 ${bp}: url-indexing checkpoint presentation names technical-seo-fix next and dev-index-urls Direct Mode resubmit`, () => {
    const text = fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'workspaces', file), 'utf8');
    const checkpoints = text.slice(text.indexOf('## User Checkpoints'));
    const item = checkpoints.split('\n').find((line) => /\(URL Indexing\)/.test(line));
    expect(item, `${bp} url-indexing checkpoint item exists`).toBeDefined();
    expect(item!, `${bp} url-indexing names the technical-seo-fix walk`).toContain('website/technical-seo-fix');
    expect(item!, `${bp} url-indexing names the Direct Mode resubmit`).toMatch(/dev-index-urls[^.\n]*Direct Mode|Direct Mode[^.\n]*dev-index-urls/);
  });
}

// ---------------------------------------------------------------------------
// C7: fixture-setup closes on approval; walk reaches fixture-final-check
// ---------------------------------------------------------------------------

test('C7: fixture-setup approval advances through the extension phases to fixture-final-check', () => {
  const BP = 'global/fixture-extension-proof';
  writeSentinel('workspace: global');
  seedEmptyWorkspace('global');

  const entry = enterBlueprint(BP);
  expect(entry.status === 'entered' && entry.phase).toBe('fixture-setup');
  const setupGate = getCheckpointGate();
  expect(setupGate, 'fixture-setup checkpoint armed on entry').not.toBeNull();
  expect(setupGate?.phase).toBe('fixture-setup');
  expect(setupGate?.skill).toBe('manual');

  // The operator selects the shipped extension; the effective sequence gains
  // its two inserted phases after fixture-setup.
  const fm = readWorkspaceFrontmatter('global');
  writeWorkspaceState('global', [
    'mode: blueprint',
    `blueprint: ${BP}`,
    'workflow_state: ready',
    `phase: ${fm.phase}`,
    `current_phase_index: ${fm.current_phase_index}`,
    `phase_entered_at: ${fm.phase_entered_at}`,
    'blueprint_bindings: {}',
    'selected_extension_ids: [fixture-extension-proof]'
  ].join('\n'));

  expect(approve().advancement?.status).toBe('advanced');
  expect(wsPhase('global')).toBe('fixture-evidence-capture');


  completeWorkerPhase({
    ws: 'global', blueprint: BP, phase: 'fixture-evidence-capture',
    skill: 'test-verify', deliverableDir: 'fixture-extension-proof/capture'
  });
  expect(getCheckpointGate(), 'inserted capture phase is not checkpointed').toBeNull();
  expect(wsPhase('global')).toBe('fixture-evidence-review');

  completeWorkerPhase({
    ws: 'global', blueprint: BP, phase: 'fixture-evidence-review',
    skill: 'test-verify', deliverableDir: 'fixture-extension-proof/review'
  });
  expect(getCheckpointGate()?.phase).toBe('fixture-evidence-review');
  expect(approve().advancement?.status).toBe('advanced');

  const fmAfter = readWorkspaceFrontmatter('global');
  expect(fmAfter.phase).toBe('fixture-final-check');
  expect(fmAfter.current_phase_index).toBe('3');
  expect(getCheckpointGate(), 'fixture-final-check arms no checkpoint').toBeNull();
});

// ---------------------------------------------------------------------------
// C9: journey-strategy-audit-call — the extension's call phase is a manual
//     checkpoint phase: entry arms its gate on the composed sequence, and a
//     stranded state at that phase with blueprint_call: null arms on reconcile
// ---------------------------------------------------------------------------

test('C9a: completing info-gathering-research enters journey-strategy-audit-call armed when journey-strategy-buildout is selected', () => {
  const BP = 'website/national-brand-website';
  const callerPhases = parseBlueprintPhases(BP)!;
  const researchIdx = callerPhases.findIndex((p) => p.name === 'info-gathering-research');
  expect(researchIdx).toBeGreaterThanOrEqual(0);

  writeSentinel('workspace: website');
  seedWorkspaceAt('website', BP, 'info-gathering-research', researchIdx, 1750000000000, ['journey-strategy-buildout']);

  completeWorkerPhase({
    ws: 'website', blueprint: BP, phase: 'info-gathering-research',
    skill: 'write-research-voc', deliverableDir: 'website/voc-fixture/research'
  });

  // The extension's inserted call phase follows the research phase in the
  // composed sequence; entry arms its manual checkpoint gate.
  expect(wsPhase('website')).toBe('journey-strategy-audit-call');
  const gate = getCheckpointGate();
  expect(gate, 'journey-strategy-audit-call gate armed on entry').not.toBeNull();
  expect(gate?.phase).toBe('journey-strategy-audit-call');
  expect(gate?.skill).toBe('manual');
  expect(gate?.status).toBe('awaiting_user');
  expect(gate?.phaseIndex).toBe(researchIdx + 1);
});

test('C9b: reconcile on a stranded journey-strategy-audit-call state with blueprint_call: null arms the missing gate', () => {
  const BP = 'website/national-brand-website';
  const callerPhases = parseBlueprintPhases(BP)!;
  const researchIdx = callerPhases.findIndex((p) => p.name === 'info-gathering-research');

  writeSentinel(`workspace: website
blueprint_call: null`);
  seedWorkspaceAt('website', BP, 'journey-strategy-audit-call', researchIdx + 1, 1750000000000, ['journey-strategy-buildout']);

  const result = withProgression<ReconcilePhaseResult>((state, snapshot, content) =>
    reconcileChecked(state, snapshot, content));

  expect(result.status).toBe('realigned');
  expect(result.status === 'realigned' && result.armed).toBe('journey-strategy-audit-call');
  const gate = getCheckpointGate();
  expect(gate, 'reconcile arms the missing manual gate').not.toBeNull();
  expect(gate?.phase).toBe('journey-strategy-audit-call');
  expect(gate?.skill).toBe('manual');
  expect(gate?.status).toBe('awaiting_user');
});

// ---------------------------------------------------------------------------
// walk-rewind: rewindChecked moves the tuple back, prunes records at and
// after the target, re-arms a manual target's gate, and refuses under the
// three refusals the brief names. The phase-sequence validator checks the
// target is admitted as the current phase right after the rewind.
// ---------------------------------------------------------------------------

const REWIND_BP = 'global/test-rewind';
const REWIND_INDEX: Record<string, number> = {
  p1: 0, w1: 1, w1b: 2, p2: 3, w2: 4, p3: 5, w3: 6, w3b: 7, p4: 8, w4: 9, p5: 10
};

function rewindTo(phase: string): any {
  const { rewindChecked } = require('../infrastructure/hook-state');
  return withProgression((state, snapshot, content) =>
    rewindChecked(state, snapshot, content, phase));
}

function validatePhaseSeq(request: { skillName: string; phaseName: string }): { allowed: boolean; message: string } {
  const { validatePhaseSequence } = require('../validation/validate-phase-sequence');
  return validatePhaseSequence(request);
}

interface RewindSeedResult {
  dispatchKey: string;
  handoffPath: string;
}

/** One completed blueprint dispatch record at `phase` with its on-disk handoff. */
function seedDispatchAt(phase: string, tag: string): RewindSeedResult {
  const handoffRel = `.spec/workspaces/global/orchestrator/handoffs/rw-${tag}-${phase}.json`;
  writeFile(path.join(tempRoot, handoffRel), JSON.stringify({
    $schema: 'handoff-v1',
    id: `rw-${tag}-${phase}`,
    mode: 'blueprint',
    skill: 'test-verify',
    blueprint: REWIND_BP,
    phase,
    inputs: {},
    outputs: {
      log_path: `.spec/workspaces/global/logs/test-verify/${tag}-${phase}.md`,
      deliverable_dir: `test-rewind/${phase}-outputs`
    }
  }));
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches ?? {};
    state.skill_dispatches[handoffRel] = {
      session_id: SESSION,
      skill: 'test-verify',
      handoff_path: handoffRel,
      log_path: `.spec/workspaces/global/logs/test-verify/${tag}-${phase}.md`,
      window_key: handoffRel,
      opened_at: 1,
      completed_at: 2
    } as unknown as SkillDispatch;
  });
  return { dispatchKey: handoffRel, handoffPath: handoffRel };
}

function seedRecordsForPhase(phase: string, tag: string): void {
  const { handoffPath } = seedDispatchAt(phase, tag);
  mutateHookStateStrict((state) => {
    state.attempt_records = state.attempt_records ?? {};
    state.attempt_records[`${handoffPath}:1`] = {
      dispatch_id: `${SESSION}:${handoffPath}`,
      handoff_path: handoffPath,
      units: [],
      opened_at: 1,
      completed_at: 2,
      termination: null,
      preserved_at: 3
    } as any;
    state.attempt_records[`${handoffPath}:2`] = {
      dispatch_id: `${SESSION}:${handoffPath}`,
      handoff_path: handoffPath,
      units: [],
      opened_at: 4,
      completed_at: 5,
      failure_evidence: 'attempt failed',
      termination: null,
      preserved_at: 6
    } as any;
    state.deferred_progressions = state.deferred_progressions ?? {};
    state.deferred_progressions[`${SESSION}:${handoffPath}`] = {
      skillName: 'test-verify',
      logPath: `.spec/workspaces/global/logs/test-verify/${tag}-${phase}.md`,
      handoff_path: handoffPath,
      opened_at: 7
    } as any;
    state.triage_problems = state.triage_problems ?? {};
    state.triage_problems[`prob-${tag}`] = {
      problem_id: `prob-${tag}`,
      kind: 'leftover',
      location: 'x',
      obligation: 'x',
      phase,
      effect: 'x',
      recommendation: 'fix',
      evidence: 'x',
      uncertainty: 'x',
      evidence_revision: 'x',
      scope: { obligations: [], artifact_revision: 'x' },
      acceptable: false
    } as any;
    state.residue_acceptances = state.residue_acceptances ?? {};
    state.residue_acceptances[`acc-${tag}`] = {
      problem_id: `prob-${tag}`,
      phase
    } as any;
    state.hard_breaks = state.hard_breaks ?? {};
    state.hard_breaks[`hb-${tag}`] = {
      boundary: { kind: 'test' },
      category: 'c',
      detail: 'd',
      phase,
      dispatch: null,
      recorded_at: 1
    } as any;
    state.effort_failures = state.effort_failures ?? {};
    state.effort_failures[`ef-${tag}`] = {
      skill: 'test-verify',
      phase,
      handoff_path: handoffPath,
      status: 'mismatch',
      record_id: `ef-${tag}`
    } as any;
    state.pending_verification_gates = state.pending_verification_gates ?? {};
    state.pending_verification_gates[`g-${tag}::default`] = {
      skill: 'test-verify',
      gateId: `g-${tag}`,
      finding_id: 'default',
      script: 'x',
      phase,
      output: 'x',
      set_at: 1
    } as any;
    state.gate_runs = state.gate_runs ?? {};
    state.gate_runs[`gr-${tag}`] = {
      skill: 'test-verify',
      gateId: `g-${tag}`,
      phase,
      at: 1,
      artifacts: {}
    } as any;
    state.checkpoint_outcomes = state.checkpoint_outcomes ?? {};
    state.checkpoint_outcomes[`${REWIND_BP}:${REWIND_INDEX[phase]}:${phase}:1`] = {
      blueprint: REWIND_BP,
      phase,
      phaseIndex: REWIND_INDEX[phase],
      outcome: 'approved',
      origin: 'user-command',
      resolvedAt: 1
    } as any;
  });
}

function seedRewindWalk(phase: string): void {
  writeSentinel('workspace: global');
  seedWorkspaceAt('global', REWIND_BP, phase, REWIND_INDEX[phase]);
}

function seedRewindHandoff(phase: string): void {
  const handoffRel = `.spec/workspaces/global/orchestrator/handoffs/done-${phase}.json`;
  const logRel = `logs/test-verify/done-${phase}.md`;
  writeFile(path.join(tempRoot, handoffRel), JSON.stringify({
    $schema: 'handoff-v1',
    id: `done-${phase}`,
    mode: 'blueprint',
    skill: 'test-verify',
    blueprint: REWIND_BP,
    phase,
    inputs: {},
    outputs: { log_path: `.spec/workspaces/global/${logRel}` }
  }));
  writeFile(path.join(specRoot(), 'workspaces', 'global', logRel),
    `---\nskill: test-verify\nstatus: success\n---\n\n# Log\n\nCoverage: complete\n`);
}

test('RW1: rewind to an earlier phase freshens entered_at, re-arms the manual gate, and admits the target as current', () => {
  seedRewindWalk('p5');
  const before = readWorkspaceFrontmatter('global');
  const oldEnteredAt = Number(before.phase_entered_at);

  const result = rewindTo('p2');
  expect(result.status).toBe('rewound');

  const after = readWorkspaceFrontmatter('global');
  expect(after.phase).toBe('p2');
  expect(after.current_phase_index).toBe(String(REWIND_INDEX.p2));
  expect(Number(after.phase_entered_at), 'fresh phase_entered_at').toBeGreaterThan(oldEnteredAt);
  expect(after.blueprint).toBe(REWIND_BP);

  const gate = getCheckpointGate();
  expect(gate, 'manual target re-armed').not.toBeNull();
  expect(gate?.phase).toBe('p2');
  expect(gate?.skill).toBe('manual');
  expect(gate?.phaseIndex).toBe(REWIND_INDEX.p2);
  expect(gate?.phase_entered_at).toBe(Number(after.phase_entered_at));

  const admission = validatePhaseSeq({ skillName: 'manual', phaseName: 'p2' });
  expect(admission.allowed, `target phase admitted as current: ${admission.message}`).toBe(true);
});

test('RW2: rewind preserves bindings and selected_extension_ids', () => {
  writeSentinel('workspace: global');
  writeWorkspaceState('global', [
    'mode: blueprint',
    `blueprint: ${REWIND_BP}`,
    'workflow_state: ready',
    'phase: p5',
    `current_phase_index: ${REWIND_INDEX.p5}`,
    'phase_entered_at: 1750000000000',
    'blueprint_bindings:',
    '  offer_slug: "kept-binding"',
    'selected_extension_ids: [fixture-extension-proof]'
  ].join('\n'));

  const result = rewindTo('p2');
  expect(result.status).toBe('rewound');
  const after = readWorkspaceFrontmatter('global');
  expect(after.selected_extension_ids).toBe('[fixture-extension-proof]');
  const state = fs.readFileSync(wsStatePath('global'), 'utf8');
  expect(state).toContain('offer_slug');
  expect(state).toContain('kept-binding');
});

test('RW3: rewind prunes records at and after the target, keeps earlier ones, clears the stale gate, drops the target-slot cohort tracker, and stages deleted dispatch files', () => {
  seedRewindWalk('w4');
  seedRecordsForPhase('p1', 'early');
  seedRecordsForPhase('p5', 'late');
  mutateHookStateStrict((state) => {
    state.cohort_tracker = {
      slotIndex: 3,
      phases: ['w3', 'w3b'],
      completed: ['w3'],
      blueprint: REWIND_BP,
      set_at: 1
    };
    state.checkpoint_gate = {
      blueprint: REWIND_BP,
      phase: 'w4',
      phaseIndex: REWIND_INDEX.w4,
      skill: 'test-verify',
      scope: null,
      status: 'awaiting_user',
      createdAt: 1,
      resolvedAt: null
    } as any;
  });

  const result = rewindTo('p2');
  expect(result.status).toBe('rewound');

  const state = readHookState(true);
  const dispatches = Object.values(state.skill_dispatches ?? {}) as SkillDispatch[];
  const phases = dispatches.map((d) => d.handoff_path);
  expect(phases.some((p) => p.includes('early-p1')), 'early dispatch kept').toBe(true);
  expect(phases.some((p) => p.includes('late-p5')), 'late dispatch pruned').toBe(false);
  const attempts = Object.keys(state.attempt_records ?? {});
  expect(attempts.some((k) => k.includes('early-p1')), 'early attempts kept').toBe(true);
  expect(attempts.some((k) => k.includes('late-p5')), 'late attempts pruned, failed included').toBe(false);
  expect(Object.keys(state.deferred_progressions ?? {}).some((k) => k.includes('early-p1')), 'early deferred kept').toBe(true);
  expect(Object.keys(state.deferred_progressions ?? {}).some((k) => k.includes('late-p5')), 'late deferred pruned').toBe(false);
  for (const [key, names] of Object.entries({
    triage_problems: 'prob', residue_acceptances: 'acc', hard_breaks: 'hb',
    effort_failures: 'ef', pending_verification_gates: 'g', gate_runs: 'gr'
  })) {
    const entries = Object.keys((state as any)[key] ?? {});
    expect(entries.filter((e) => e.startsWith(`${names}-early`)), `${key}: early kept`).toHaveLength(1);
    expect(entries.filter((e) => e.startsWith(`${names}-late`)), `${key}: late pruned`).toHaveLength(0);
  }
  const outcomes = Object.values(state.checkpoint_outcomes ?? {}) as { phase: string }[];
  expect(outcomes.some((o) => o.phase === 'p1'), 'early outcome kept').toBe(true);
  expect(outcomes.some((o) => o.phase === 'p5'), 'late outcome pruned').toBe(false);
  expect(state.cohort_tracker, 'target-slot cohort tracker dropped').toBeUndefined();

  const gate = getCheckpointGate();
  expect(gate, 'stale gate replaced by the re-armed target gate').not.toBeNull();
  expect(gate?.phase).toBe('p2');

  const fm = readWorkspaceFrontmatter('global');
  expect(fm.phase).toBe('p2');
  const md = fs.readFileSync(wsStatePath('global'), 'utf8');
  expect(md).toContain('pending_checkpoint');

  const held = state.held_files ?? {};
  const heldRoots = Object.values(held).filter((h) => h.kind === 'root');
  expect(heldRoots.length, 'late dispatch commit evidence staged in held_files').toBeGreaterThan(0);
});

test('RW4: rewind keeps a cohort tracker whose slot stays before the target', () => {
  seedRewindWalk('p5');
  mutateHookStateStrict((state) => {
    state.cohort_tracker = {
      slotIndex: 1,
      phases: ['w1', 'w1b'],
      completed: ['w1'],
      blueprint: REWIND_BP,
      set_at: 1
    };
  });
  const result = rewindTo('p2');
  expect(result.status).toBe('rewound');
  const state = readHookState(true);
  expect(state.cohort_tracker?.phases, 'earlier cohort tracker kept').toEqual(['w1', 'w1b']);
});

test('RW5: dispatch of the phase after the target is refused until the target completes again', () => {
  seedRewindWalk('p5');
  seedRewindHandoff('p2');
  const enteredAt = Number(readWorkspaceFrontmatter('global').phase_entered_at);
  const handoffAbs = path.join(tempRoot, '.spec/workspaces/global/orchestrator/handoffs/done-p2.json');
  const logAbs = path.join(specRoot(), 'workspaces/global/logs/test-verify/done-p2.md');
  const stale = new Date(enteredAt - 60_000);
  fs.utimesSync(handoffAbs, stale, stale);
  fs.utimesSync(logAbs, stale, stale);

  expect(rewindTo('p2').status).toBe('rewound');
  const refused = validatePhaseSeq({ skillName: 'test-verify', phaseName: 'w2' });
  expect(refused.allowed, `stale DONE evidence must not admit w2: ${refused.message}`).toBe(false);
});

test('RW6: rewind refuses, changing nothing, on an unfinished dispatch', () => {
  seedRewindWalk('p5');
  const handoffRel = `.spec/workspaces/global/orchestrator/handoffs/rw-open-w4.json`;
  writeFile(path.join(tempRoot, handoffRel), JSON.stringify({
    $schema: 'handoff-v1', id: 'rw-open-w4', mode: 'blueprint', skill: 'test-verify',
    blueprint: REWIND_BP, phase: 'w4', inputs: {},
    outputs: { log_path: '.spec/workspaces/global/logs/test-verify/open-w4.md' }
  }));
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches ?? {};
    state.skill_dispatches[handoffRel] = {
      session_id: SESSION, skill: 'test-verify', handoff_path: handoffRel,
      log_path: 'x', window_key: handoffRel, opened_at: 1
    } as unknown as SkillDispatch;
  });
  const mdBefore = fs.readFileSync(wsStatePath('global'), 'utf8');

  const result = rewindTo('p2');
  expect(result.status).toBe('refused');
  expect(result.message).toContain('unfinished');
  expect(fs.readFileSync(wsStatePath('global'), 'utf8')).toBe(mdBefore);
  expect(readHookState(true).skill_dispatches?.[handoffRel], 'unfinished record kept').toBeDefined();
});

test('RW7: rewind refuses, changing nothing, on a target that is not an earlier phase', () => {
  seedRewindWalk('p3');
  const mdBefore = fs.readFileSync(wsStatePath('global'), 'utf8');

  const equal = rewindTo('p3');
  expect(equal.status).toBe('refused');
  const later = rewindTo('w4');
  expect(later.status).toBe('refused');
  const absent = rewindTo('no-such-phase');
  expect(absent.status).toBe('refused');
  expect(fs.readFileSync(wsStatePath('global'), 'utf8')).toBe(mdBefore);
});

test('RW8: rewind refuses, changing nothing, across an open blueprint_call frame this walk called', () => {
  writeSentinel(`workspace: global
blueprint_call:
  caller_workspace: global
  caller_blueprint: test-rewind
  caller_phase: p3
  caller_phase_index: ${REWIND_INDEX.p3}
  callee_workspace: seo
  callee_blueprint: technical-seo-audit
  opened_at: "2026-11-18T00:00:00.000Z"`);
  seedWorkspaceAt('global', REWIND_BP, 'p5', REWIND_INDEX.p5);
  const mdBefore = fs.readFileSync(wsStatePath('global'), 'utf8');

  const result = rewindTo('p2');
  expect(result.status).toBe('refused');
  expect(fs.readFileSync(wsStatePath('global'), 'utf8')).toBe(mdBefore);

  // A frame this walk did not open does not refuse the rewind.
  writeSentinel(`workspace: global
blueprint_call:
  caller_workspace: website
  caller_blueprint: local-business-website
  caller_phase: seo-audit-call
  caller_phase_index: 3
  callee_workspace: seo
  callee_blueprint: technical-seo-audit
  opened_at: "2026-11-18T00:00:00.000Z"`);
  seedWorkspaceAt('global', REWIND_BP, 'p5', REWIND_INDEX.p5);
  expect(rewindTo('p2').status).toBe('rewound');
});

test('RW9: rewind to a worker checkpoint target re-arms nothing and re-armed entry state has no gate', () => {
  seedRewindWalk('p5');
  mutateHookStateStrict((state) => {
    state.checkpoint_gate = {
      blueprint: REWIND_BP, phase: 'p5', phaseIndex: REWIND_INDEX.p5,
      skill: 'manual', scope: null, status: 'awaiting_user',
      createdAt: 1, resolvedAt: null
    } as any;
  });
  const result = rewindTo('w4');
  expect(result.status).toBe('rewound');
  expect(getCheckpointGate(), 'worker checkpoint phase arms on re-completion, not on rewind').toBeNull();
  const fm = readWorkspaceFrontmatter('global');
  expect(fm.phase).toBe('w4');
});
