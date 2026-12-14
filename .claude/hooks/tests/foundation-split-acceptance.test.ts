/**
 * Foundation check split acceptance
 *
 * Composition (adapter-style, real CLIs, cwd-independent absolute paths):
 * - the data and component gate runs share one logs folder but resolve to
 *   distinct run dirs via gate-repairs.ts run-dir
 * - crafted per-check findings flow through real emit; the data envelope
 *   drives a real batch-lane.ts repair handoff with repair/spec_path/path
 *   passthrough, and the component envelope builds an apply-change handoff
 *   that real inject-context accepts
 * - a repair reading the other check's receipt is refused
 *   (GATE_HANDOFF_ID_MISMATCH)
 *
 * Acceptance (replay-style, fixture blueprint with the real split phase
 * names): each phase closes only with its own empty-envelope handoff; a
 * cross-handoff, a non-empty envelope and a stale pre-advance dispatch are
 * refused; the data, component, prep sequence is enforced.
 */

import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { forkPromptEntry } from './harness/paged-prompt';
import { createScratchRepo } from './harness/scratch-repo';

const SOURCE_ROOT = process.cwd();

const DATA = 'development-foundation-data-verify';
const COMPONENT = 'development-foundation-component-verify';
const PREP = 'development-page-assembly-prep';
const BP = 'test-foundation-split';

// ============================================================================
// Composition helpers (adapter-style under the real repo)
// ============================================================================

// Spawned lane CLIs resolve '/.temp/...' repo-relative, so they run inside a
// scratch repo whose git root is its mkdtemp dir; comp paths stay under
// <scratch>/.temp to keep the same path contract.
const compScratch = createScratchRepo('foundation-split-');
const compRoot = path.join(compScratch.root, '.temp', 'foundation-split-acceptance');
const gateRepairs = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/gate-repairs.ts');
const batchLane = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/batch-lane.ts');
const injectContext = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/inject-context.ts');

interface CompRun { code: number; stdout: string; stderr: string }

function compEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  delete env.TAMDOMA_TEST_SPEC_ROOT;
  delete env.CLAUDE_CODE_EFFORT_LEVEL;
  delete env.CLAUDE_CODE_MODEL;
  return env;
}

function compRun(cmd: string[], input?: string): CompRun {
  const proc = Bun.spawnSync(cmd, {
    cwd: compScratch.root,
    stdout: 'pipe',
    stderr: 'pipe',
    stdin: input === undefined ? undefined : Buffer.from(input),
    env: compEnv(),
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function compWrite(relPath: string, content: string): string {
  const file = path.join(compRoot, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}


const compRel = (p: string): string => path.relative(compScratch.root, p);
const compRef = (relPath: string): string => '/' + path.relative(compScratch.root, path.join(compRoot, relPath));
const COMPLETE_LOG = '---\nskill: test-verify\nstatus: success\n---\n\n# gate run\n\n## Summary\n\nAll units checked.\n\nCoverage: complete\n';

// run-dir resolves the handoff's effective phase against live orchestrator
// state. The advertising landing blueprint gives both verify phases repair owners.
const COMP_BP = 'landing-pages/advertising-landing-page';
function compBlueprintState(phase: string): void {
  const dir = path.join(compScratch.root, '.spec', 'orchestrator');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + COMP_BP + '\nphase: ' + phase + '\ncurrent_phase_index: 0\nphase_entered_at: ' + Date.now() + '\n---\n# state\n');
}
function compGateHandoff(id: string, phase: string, logRef: string): string {
  return compWrite('handoff-' + id + '.json', JSON.stringify({
    $schema: 'handoff-v1', id, mode: 'blueprint', skill: 'test-verify',
    blueprint: COMP_BP, phase,
    objective: 'verify ' + phase,
    inputs: {}, outputs: { log_path: logRef },
  }));
}

fs.rmSync(compRoot, { recursive: true, force: true });
fs.mkdirSync(compRoot, { recursive: true });
compWrite('parent.json', JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'dev-build-astro',
  blueprint: 'test-blueprint', phase: 'development-data-extraction',
  inputs: {}, outputs: { log_path: '/.temp/foundation-split-acceptance/parent.md' },
}, null, 2) + '\n');

compBlueprintState(DATA);

test('split checks share one logs folder with distinct run dirs', () => {
  compWrite('logs/data.md', COMPLETE_LOG);
  compWrite('logs/comp.md', COMPLETE_LOG);
  const dataHandoff = compGateHandoff('gate-data-1', DATA, compRef('logs/data.md'));
  const compHandoff = compGateHandoff('gate-comp-1', COMPONENT, compRef('logs/comp.md'));
  const dataDir = compRun(['bun', gateRepairs, 'run-dir', compRel(dataHandoff)]);
  const compDir = compRun(['bun', gateRepairs, 'run-dir', compRel(compHandoff)]);
  expect(dataDir.code === 0, 'data run-dir: ' + dataDir.stderr).toBe(true);
  expect(compDir.code === 0, 'comp run-dir: ' + compDir.stderr).toBe(true);
  const dataOut = dataDir.stdout.trim();
  const compOut = compDir.stdout.trim();
  expect(path.dirname(dataOut) === path.dirname(compOut), 'both runs share one logs folder: ' + dataOut + ' vs ' + compOut).toBe(true);
  expect(dataOut !== compOut, 'run dirs must differ').toBe(true);
  expect(dataOut.endsWith('gate-data-1') && compOut.endsWith('gate-comp-1'), 'run dirs bind the handoff id').toBe(true);
});

test('mixed failure dispatches the data finding to the batch lane and the component finding to apply-change', () => {
  const dataHandoff = compGateHandoff('gate-data-mix', DATA, compRef('logs/data.md'));
  const compHandoff = compGateHandoff('gate-comp-mix', COMPONENT, compRef('logs/comp.md'));
  compWrite('data/out/services.json', '{"title":"x"}\n');
  compWrite('data/spec.yaml', 'fields: [services.hero.title]\n');

  const dataFindings = JSON.stringify({
    gate_handoff_id: 'gate-data-mix',
    blueprint: COMP_BP,
    route: DATA,
    phase: DATA,
    scope: 'foundation',
    artifact_revision: null,
    output_dir: compRef('data/out'),
    verdict: 'fail',
    findings: [{
      unit_id: 'services-page', kind: 'missing_fields', path: 'services.json',
      spec_path: compRef('data/spec.yaml'), context_paths: [compRef('data/spec.yaml')], items: ['services.hero.title'],
    }],
  });
  const compFindings = JSON.stringify({
    gate_handoff_id: 'gate-comp-mix',
    blueprint: COMP_BP,
    route: COMPONENT,
    phase: COMPONENT,
    scope: 'foundation',
    artifact_revision: null,
    output_dir: compRef('project'),
    verdict: 'fail',
    findings: [{
      unit_id: 'Header', kind: 'component', path: 'src/components/Header.astro',
      items: ['nav markers', 'data-nav-panel-type'],
      identifier: 'Header', missing_behavior: 'nav markers', facts: ['data-nav-panel-type'],
    }],
  });
  const wfData = compRun(['bun', gateRepairs, 'write-findings', compRel(dataHandoff)], dataFindings);
  expect(wfData.code === 0, 'data write-findings: ' + wfData.stderr).toBe(true);
  const wfComp = compRun(['bun', gateRepairs, 'write-findings', compRel(compHandoff)], compFindings);
  expect(wfComp.code === 0, 'comp write-findings: ' + wfComp.stderr).toBe(true);

  const dataRunDir = compRun(['bun', gateRepairs, 'run-dir', compRel(dataHandoff)]).stdout.trim();
  const compRunDir = compRun(['bun', gateRepairs, 'run-dir', compRel(compHandoff)]).stdout.trim();
  const emitData = compRun(['bun', gateRepairs, 'emit',
    compRel(path.join(dataRunDir, 'findings.json')), compRel(path.join(dataRunDir, 'repairs.json'))]);
  expect(emitData.code === 0, 'data emit: ' + emitData.stderr).toBe(true);
  const dataEnv = JSON.parse(fs.readFileSync(path.join(dataRunDir, 'repairs.json'), 'utf8'));
  expect(dataEnv.repairs.length === 1 && dataEnv.repairs[0].kind === 'missing_fields', 'data envelope carries the data finding').toBe(true);
  const emitComp = compRun(['bun', gateRepairs, 'emit',
    compRel(path.join(compRunDir, 'findings.json')), compRel(path.join(compRunDir, 'repairs.json'))]);
  expect(emitComp.code === 0, 'comp emit: ' + emitComp.stderr).toBe(true);
  const compEnv = JSON.parse(fs.readFileSync(path.join(compRunDir, 'repairs.json'), 'utf8'));
  expect(compEnv.repairs.length === 1 && compEnv.repairs[0].kind === 'component', 'component envelope carries the component finding').toBe(true);

  // Data lane: batch-lane repair carries the inputs dev-extract-batch needs.
  compWrite('mix-objective.txt', 'Repair the failed units.\n');
  const handoffDir = path.join(compRoot, 'mix-handoffs');
  const repair = compRun(['bun', batchLane, 'repair',
    compRel(path.join(dataRunDir, 'repairs.json')), compRel(handoffDir),
    'mix', '2', compRel(path.join(compRoot, 'mix-objective.txt')),
    '.spec/testing/logs/foundation-split-acceptance', compRel(path.join(compRoot, 'parent.json')), 'dev-extract-batch',
    compRel(dataHandoff)]);
  expect(repair.code === 0, 'batch repair: ' + repair.stderr).toBe(true);
  const emitted = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json'));
  expect(emitted.length === 1, 'one batch handoff, got: ' + emitted.join(', ')).toBe(true);
  const batchHandoff = JSON.parse(fs.readFileSync(path.join(handoffDir, emitted[0]), 'utf8'));
  const unit = batchHandoff.work.items[0];
  expect(unit.repair?.kind === 'missing_fields', 'unit carries the repair kind').toBe(true);
  expect(unit.spec_path === compRef('data/spec.yaml'), 'unit carries spec_path').toBe(true);
  expect(typeof unit.path === 'string' && unit.path.endsWith('services.json'), 'unit carries path').toBe(true);

  // Component lane: parent-built apply-change handoff carries the finding.
  const finding = compEnv.repairs[0];
  const acHandoff = compWrite('mix-apply-change.json', JSON.stringify({
    $schema: 'handoff-v1',
    id: 'apply-comp-mix',
    mode: 'direct',
    skill: 'dev-build-astro',
    route: 'apply-change',
    objective: 'Add nav markers to the Header component.',
    inputs: {
      output_path: compRef('project'),
      project_name: 'mix-project',
      repair: {
        kind: finding.kind, path: finding.path, identifier: finding.identifier,
        missing_behavior: finding.missing_behavior, facts: finding.facts,
      },
    },
    outputs: { log_path: compRef('logs/apply-change.md') },
  }));
  // inject-context resolves relative handoffs against its own script tree
  // (the real checkout), so this one gets the scratch-absolute path.
  const injected = compRun(['bun', injectContext, 'dev-build-astro', acHandoff]);
  expect(injected.code === 0, 'inject-context must accept the owned repair: ' + injected.stderr).toBe(true);
  expect(injected.stdout.includes('## Subroutine: targeted/apply-change'), 'apply-change subroutine injected').toBe(true);
});

test('a repair reading the other check receipt is refused', () => {
  const dataHandoff = compGateHandoff('gate-data-x', DATA, compRef('logs/data.md'));
  const compHandoff = compGateHandoff('gate-comp-x', COMPONENT, compRef('logs/comp.md'));
  const dataRunDir = compRun(['bun', gateRepairs, 'run-dir', compRel(dataHandoff)]).stdout.trim();
  fs.mkdirSync(dataRunDir, { recursive: true });
  const envFile = path.join(dataRunDir, 'repairs.json');
  fs.writeFileSync(envFile, JSON.stringify({
    blueprint: COMP_BP,
    output_dir: compRef('data/out'),
    units_per_batch: 2,
    gate_handoff_id: 'gate-data-x',
    repairs: [{ unit_id: 'u1', path: 'u1.json', kind: 'missing_fields', items: ['f'] }],
  }));
  compWrite('x-objective.txt', 'Repair the failed units.\n');
  const r = compRun(['bun', batchLane, 'repair',
    compRel(envFile), compRel(path.join(compRoot, 'x-handoffs')),
    'x', '2', compRel(path.join(compRoot, 'x-objective.txt')),
    '.spec/testing/logs/foundation-split-acceptance', compRel(path.join(compRoot, 'parent.json')), 'dev-extract-batch',
    compRel(compHandoff)]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_HANDOFF_ID_MISMATCH:gate-data-x:gate-comp-x'), 'stderr must name both ids: ' + r.stderr).toBe(true);
});

// ============================================================================
// Acceptance helpers (replay-style under a temp spec root)
// ============================================================================

const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'foundation-split-acceptance-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
const BP_DIR = path.join(TEMP_ROOT, '.claude/workspaces/global/blueprints');

const { readHookState } = require('../infrastructure/hook-state');
const { recordHandback } = require('../infrastructure/hook-state-tracking');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { parseWorkspaceStateSnapshot } = require('../infrastructure/phase-actor');

const SKILL_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POST_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');

const SESSION = 'session-fsplit';
let seq = 0;
const nextId = (prefix: string): string => prefix + '-' + (++seq) + '-' + Math.random().toString(36).slice(2, 8);

function childEnv(): NodeJS.ProcessEnv {
  return { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT };
}

function runHook(script: string, payload: Record<string, unknown>): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [script], {
    input: JSON.stringify(payload), env: childEnv(), cwd: TEMP_ROOT, encoding: 'utf8', timeout: 30000,
  });
}

function advance(args: string[]): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [ADVANCE_CLI, ...args], {
    env: childEnv(), cwd: TEMP_ROOT, encoding: 'utf8', timeout: 30000,
  });
}

const orchestratorDir = (): string => path.join(TEST_SPEC_ROOT, 'orchestrator');
const statePath = (): string => path.join(orchestratorDir(), 'state.md');

function resetAll(): void {
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
  resetWorkspaceCache();
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), [
    '---', '_schema_version: "1.0.0"', '_created_with: "tamdoma-framework/1.0.0"',
    'mode: direct', 'started: null', '---', '# Project Configuration', '',
  ].join('\n'));
}

function blueprintState(phase: string, index: number): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), '---\n'
    + 'mode: blueprint\n' + 'blueprint: ' + BP + '\n' + 'phase: ' + phase + '\n'
    + 'current_phase_index: ' + index + '\n' + 'phase_entered_at: ' + (Date.now() - 1000) + '\n'
    + '---\n# state\n');
}

const readState = (): any => parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());

let handoffSeq = 0;

function phaseHandoff(phase: string): { abs: string; handoff: Record<string, any> } {
  const n = ++handoffSeq;
  const handoff: Record<string, any> = {
    $schema: 'handoff-v1',
    id: 'h-' + n,
    mode: 'blueprint',
    skill: 'test-pa-worker',
    blueprint: BP,
    phase,
    objective: 'phase ' + phase + ' work',
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/test-pa-worker/2026-11-12-' + phase + '-' + n + '.md' },
  };
  const abs = path.join(orchestratorDir(), 'handoffs', 'h-' + n + '-' + phase + '.json');
  return { abs, handoff };
}

function writeHandoff(abs: string, handoff: Record<string, unknown>): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
}

const specRef = (absInSpec: string): string =>
  '/.spec/' + path.relative(TEST_SPEC_ROOT, absInSpec).split(path.sep).join('/');
const specRel = (logPath: string): string => path.join(TEST_SPEC_ROOT, logPath.slice('/.spec/'.length));

function writeLogFor(handoff: Record<string, any>): void {
  const abs = specRel(handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\nskill: test-pa-worker\nstatus: success\n---\n\n# log\n\n## Summary\n\nworked\n\nCoverage: complete\n');
}

function forkTranscript(agentId: string, pin: { model: string; effort: string }): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('fork-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const handbackId = nextId('toolu-handback');
  fs.writeFileSync(abs, JSON.stringify(forkPromptEntry(agentId, SESSION)) + '\n' + JSON.stringify({
    type: 'assistant', agentId, sessionId: SESSION, version: '2.1.280',
    effort: pin.effort,
    message: { role: 'assistant', model: pin.model, stop_reason: 'end_turn', content: [{ type: 'text', text: 'work' }] },
  }) + '\n' + JSON.stringify({
    type: 'assistant', agentId, sessionId: SESSION, version: '2.1.280',
    effort: pin.effort,
    message: { role: 'assistant', model: pin.model, stop_reason: 'tool_use', content: [{ type: 'tool_use', id: handbackId, name: 'SubagentHandback', input: { message: 'done' } }] },
  }) + '\n' + JSON.stringify({
    type: 'user', agentId, sessionId: SESSION,
    toolUseResult: { success: true, message: 'Handback delivered to parent' },
    toolEndsTurn: true,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: handbackId, content: 'Handback delivered to parent' }] },
  }) + '\n');
  return abs;
}

function invokeDispatch(abs: string, toolUseId: string): ReturnType<typeof spawnSync> {
  return runHook(SKILL_HOOK, {
    hook_event_name: 'PreToolUse', session_id: SESSION, tool_name: 'Skill',
    tool_use_id: toolUseId, tool_input: { skill: 'test-pa-worker', args: specRef(abs) },
  });
}

function completeDispatch({ abs, handoff }: ReturnType<typeof phaseHandoff>): ReturnType<typeof phaseHandoff> {
  writeHandoff(abs, handoff);
  const toolUseId = nextId('tu');
  const agentId = nextId('agent');
  const pre = invokeDispatch(abs, toolUseId);
  if (pre.status !== 0) throw new Error('pretool refused: ' + pre.stderr + pre.stdout);
  writeLogFor(handoff);
  const rec = runHook(POST_HOOK, {
    hook_event_name: 'PostToolUse', session_id: SESSION, tool_name: 'Skill',
    tool_use_id: toolUseId, tool_input: { skill: 'test-pa-worker', args: specRef(abs) },
    tool_response: { status: 'forked', agentId, result: 'running' },
  });
  if (rec.status !== 0) throw new Error('receipt failed: ' + rec.stderr);
  const dispatches = (readHookState(true).skill_dispatches ?? {}) as Record<string, any>;
  const dispatch = Object.values(dispatches).find((d) => d.agent_id === agentId) as any;
  const pin = dispatch?.expected_pin as { model: string; effort: string } | undefined;
  // The stop transcript ends on the delivered SubagentHandback; the ledger
  // records that receipt so the offered worker's stop is terminal.
  if (pin) recordHandback(SESSION, agentId, 'toolu-fsplit-handback', 'done');
  const stop = runHook(STOP_HOOK, {
    hook_event_name: 'SubagentStop', session_id: SESSION, agent_id: agentId,
    agent_type: 'worker', last_assistant_message: 'done',
    ...(pin ? { agent_transcript_path: forkTranscript(agentId, pin) } : {}),
  });
  if (stop.status !== 0) throw new Error('stop failed: ' + stop.stderr + stop.stdout);
  return { abs, handoff };
}

function writeRepairs(dirAbs: string, gateHandoffId: string, repairs: unknown[]): void {
  fs.mkdirSync(dirAbs, { recursive: true });
  fs.writeFileSync(path.join(dirAbs, 'repairs.json'), JSON.stringify({
    blueprint: BP, output_dir: '', units_per_batch: 4, gate_handoff_id: gateHandoffId, repairs,
  }, null, 2));
}

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template'),
    path.join(TEMP_ROOT, '.claude', 'workflow', '.spec-template'),
    { recursive: true }
  );
  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(path.join(pkgDir, 'manifest.yaml'), 'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  const skillDir = path.join(TEMP_ROOT, '.claude/skills', 'test-pa-worker');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
    '---', 'name: test-pa-worker', 'description: replay fixture skill',
    'argument-kind: handoff', 'output-type: log',
    'model: claude-opus-5-5', 'effort: medium', 'context: fork',
    '---', '# test-pa-worker', '',
  ].join('\n'));
  fs.writeFileSync(path.join(BP_DIR, 'test-foundation-split.md'), '---\n' + [
    'blueprint: test-foundation-split',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: ' + DATA,
    '    skill: test-pa-worker',
    '    repairs_with: dev-extract-batch',
    '  - name: ' + COMPONENT,
    '    skill: test-pa-worker',
    '    repairs_with: dev-build-astro',
    '  - name: ' + PREP,
    '    skill: test-pa-worker',
    '',
  ].join('\n') + '---\n# body\n');
});

afterAll(() => {
  process.chdir(previousCwd);
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  compScratch.cleanup();
});

test('each split check is accepted only by its own empty-envelope run, in sequence', () => {
  const savedCwd = process.cwd();
  const savedProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const savedSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  process.chdir(TEMP_ROOT);
  process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
  process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
  try {
    resetAll();
    blueprintState(DATA, 0);

    const gData = completeDispatch(phaseHandoff(DATA));
    const earlyComponent = phaseHandoff(COMPONENT);
    writeHandoff(earlyComponent.abs, earlyComponent.handoff);
    const early = invokeDispatch(earlyComponent.abs, nextId('tu'));
    expect(early.status, String(early.stderr)).toBe(2);
    expect(String(early.stderr)).toContain('[BLOCK][phase-sequence]');

    // A recorded skip admits the component dispatch while data still owns the phase.
    const gCompEarly = completeDispatch({
      ...earlyComponent,
      handoff: { ...earlyComponent.handoff, skipped_phases: [DATA] },
    });
    const logsDir = path.dirname(specRel(gData.handoff.outputs.log_path));
    expect(path.dirname(specRel(gCompEarly.handoff.outputs.log_path)) === logsDir, 'both runs share one logs folder').toBe(true);

    // Cross-handoff close of the data phase is refused.
    const cross = advance(['--from', DATA, '--gate-handoff', specRef(gCompEarly.abs)]);
    expect(cross.status === 1, 'cross-handoff advance must refuse, got ' + cross.status + ': ' + cross.stdout).toBe(true);
    expect(String(cross.stderr).includes('refused:'), 'refusal must say refused: ' + cross.stderr).toBe(true);

    // Non-empty envelope for the data run is refused.
    writeRepairs(path.join(logsDir, gData.handoff.id), gData.handoff.id, [
      { unit_id: 'u1', path: 'u1.json', kind: 'missing_fields', items: ['f'] },
    ]);
    const dirty = advance(['--from', DATA, '--gate-handoff', specRef(gData.abs)]);
    expect(dirty.status === 1, 'non-empty envelope must refuse, got ' + dirty.status + ': ' + dirty.stdout).toBe(true);
    expect(String(dirty.stderr).includes('did not accept'), 'refusal must name acceptance: ' + dirty.stderr).toBe(true);

    // Own empty-envelope run accepts the data phase.
    writeRepairs(path.join(logsDir, gData.handoff.id), gData.handoff.id, []);
    const closeData = advance(['--from', DATA, '--gate-handoff', specRef(gData.abs)]);
    expect(closeData.status === 0, 'data close: ' + closeData.stderr + closeData.stdout).toBe(true);
    expect(String(closeData.stdout).includes('-> ' + COMPONENT), 'advance must reach the component check: ' + closeData.stdout).toBe(true);
    expect(readState().phase).toBe(COMPONENT);

    // The pre-advance component dispatch is stale and cannot close.
    writeRepairs(path.join(logsDir, gCompEarly.handoff.id), gCompEarly.handoff.id, []);
    const stale = advance(['--from', COMPONENT, '--gate-handoff', specRef(gCompEarly.abs)]);
    expect(stale.status === 1, 'stale dispatch must refuse, got ' + stale.status + ': ' + stale.stdout).toBe(true);
    expect(String(stale.stderr)).toContain('not after phase_entered_at');

    // Fresh component run with an empty envelope accepts; prep is reachable.
    const gComp = completeDispatch(phaseHandoff(COMPONENT));
    writeRepairs(path.join(logsDir, gComp.handoff.id), gComp.handoff.id, []);
    const closeComp = advance(['--from', COMPONENT, '--gate-handoff', specRef(gComp.abs)]);
    expect(closeComp.status === 0, 'component close: ' + closeComp.stderr + closeComp.stdout).toBe(true);
    expect(String(closeComp.stdout).includes('-> ' + PREP), 'advance must reach prep: ' + closeComp.stdout).toBe(true);
    expect(readState().phase).toBe(PREP);
  } finally {
    if (savedProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
    else process.env.CLAUDE_PROJECT_DIR = savedProjectDir;
    if (savedSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = savedSpecRoot;
    process.chdir(savedCwd);
  }
});
