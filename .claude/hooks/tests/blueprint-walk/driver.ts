// Table-driven blueprint-essentials walk driver (leaf: blueprint-walk).
//
// One driver walks any blueprint's own phase list through the real machinery:
// skill+route resolution, handoff-schema validation, route-bound verification
// gates, deliverable verification inside the real completion, advance's
// refusal of a missing declared output, and checkpoint gates. Only outside
// work (model, build, browser, deploy, purchase, network) is stubbed — by the
// bun-test K1 preload and by the row's tiny recorded outputs; everything
// inside the framework is the real code path.
//
// Rows contribute data only: input values the synthesizer cannot invent, and
// tiny recorded output files. A phase added to a blueprint is walked with no
// test edit because the phase list, route declarations and input manifests
// are all read live from the blueprint and skill files.

import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { createTempProjectRoot, type TempProjectRoot } from '../harness/temp-project-root';
import { seedWorkspaceState } from '../harness/state-fixtures';
import { resetHookState } from '../harness/index';
import { resetWorkspaceCache, rootSpecDir, specPath } from '../../infrastructure/paths';
import { resetRepoRootCache } from '../../../skills/_shared/libraries/repo-paths';
import { invalidateCache as invalidateSkillCache, getSkillByName, skillLogPath } from '../../infrastructure/skill-registry';
import { mutateHookStateStrict, readHookState, type SkillDispatch } from '../../infrastructure/hook-state';
import { leasePath, withLeaseLock } from '../../infrastructure/session-lease';
import { normalizeRepoRelative } from '../../infrastructure/paths';
import type { InputManifest, ManifestEntry } from '../../infrastructure/subroutine-registry';

export const SOURCE_ROOT: string = path.resolve(__dirname, '..', '..', '..', '..');
export const FIXTURES_ROOT: string = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'blueprint-walk');

export interface BlueprintPhaseRow {
  name: string;
  skill: string;
  route?: string;
  checkpoint?: boolean;
  actor?: string;
  parallelizable?: boolean;
  repairs_with?: string;
  reviews_with?: string;
  inputs?: Record<string, string>;
}

export interface PlantSpec {
  phase: string;
  inputKey: string;
  value: unknown;
  expectError: string;
}

export interface WalkRowDef {
  workspace: string;
  blueprint: string;
  // Input values the synthesizer cannot invent, keyed
  // `${skill}:${route ?? '-'}:${inputKey}`. Each value is either a plain
  // scalar or {fixture: '<path inside the row data folder>'}: fixture files
  // are copied into the walk tree and the spec- or repo-relative path is
  // handed over. Keys may also use '*' as the route wildcard.
  inputs?: Record<string, unknown>;
  plant?: PlantSpec;
}

export function rowDataFolder(row: WalkRowDef): string {
  return path.join(FIXTURES_ROOT, row.blueprint);
}

/** Parse the blueprint's own phase list — the table the walk drives on. */
export function readBlueprintPhases(workspace: string, blueprint: string): BlueprintPhaseRow[] {
  const file = path.join(SOURCE_ROOT, '.claude', 'workspaces', workspace, 'blueprints', blueprint + '.md');
  const text = fs.readFileSync(file, 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) throw new Error('blueprint ' + blueprint + ' carries no frontmatter');
  const parsed = loadYaml(match[1]) as { phases?: BlueprintPhaseRow[] };
  if (!Array.isArray(parsed.phases) || parsed.phases.length === 0) {
    throw new Error('blueprint ' + blueprint + ' declares no phases');
  }
  return parsed.phases;
}

export interface WalkRoot {
  project: TempProjectRoot;
  root: string;
}

/**
 * One temp project root per test file: definitions are symlinked (the walk
 * never writes inside .claude; hook state lives under .spec), so setup stays
 * well inside the time budget even with 126 MB of skill scripts.
 */
export function prepareWalkRoot(): WalkRoot {
  const project = createTempProjectRoot('blueprint-walk-');
  const claude = path.join(project.root, '.claude');
  fs.mkdirSync(claude, { recursive: true });
  for (const subtree of ['skills', 'workspaces', 'extensions', 'schemas']) {
    fs.symlinkSync(path.join(SOURCE_ROOT, '.claude', subtree), path.join(claude, subtree), 'dir');
  }
  // .claude/workflow scripts are read by a few validators; symlink the folder.
  fs.symlinkSync(path.join(SOURCE_ROOT, '.claude', 'workflow'), path.join(claude, 'workflow'), 'dir');
  const previousCwd = process.cwd();
  process.chdir(project.root);
  resetWorkspaceCache();
  resetRepoRootCache();
  invalidateSkillCache();
  return {
    project,
    root: project.root,
    // Caller restores cwd in afterAll through project.cleanup().
  } as WalkRoot & { previousCwd?: string } as WalkRoot;
}

export function finishWalkRoot(walk: WalkRoot, previousCwd: string): void {
  process.chdir(previousCwd);
  walk.project.cleanup();
  resetWorkspaceCache();
  resetRepoRootCache();
  invalidateSkillCache();
}

/**
 * Seed the active workspace state at one phase of the row's blueprint.
 * phase_entered_at is 1 so every dispatch opened after seeding is strictly
 * inside the visit, which is what progression and advance compare against.
 */
export function seedWalkPhase(row: WalkRowDef, phase: BlueprintPhaseRow, index: number): void {
  resetHookState();
  seedWorkspaceState({
    workspace: row.workspace,
    mode: 'blueprint',
    blueprint: row.blueprint,
    phase: phase.name,
    currentPhaseIndex: index,
    selectedExtensionIds: []
  });
  const statePath = path.join(rootSpecDir(), 'workspaces', row.workspace, 'orchestrator', 'state.md');
  const content = fs.readFileSync(statePath, 'utf8');
  fs.writeFileSync(statePath, content.replace('selected_extension_ids:', 'phase_entered_at: 1\nselected_extension_ids:'));
  resetWorkspaceCache();
  // Entry into a manual checkpoint phase arms its gate; the seed replays
  // entry, so the gate is armed the same way.
  if (phase.skill === 'manual' && phase.checkpoint === true) {
    mutateHookStateStrict((state): void => {
      const snapshot = parseWorkspaceStateSnapshot(fs.readFileSync(statePath, 'utf8'), statePath);
      const resolution = parseEffectivePhases(snapshot);
      if (resolution.status === 'resolved') {
        armManualCheckpointGate(state, row.blueprint, resolution.phases, index, 1);
      }
    });
  }
}

/** Read the current phase tuple out of the workspace state file. */
export function readWalkState(row: WalkRowDef): { phase: string | null; index: number | null } {
  const statePath = path.join(rootSpecDir(), 'workspaces', row.workspace, 'orchestrator', 'state.md');
  const content = fs.readFileSync(statePath, 'utf8');
  const phase = /^phase: (.+)$/m.exec(content)?.[1]?.trim() ?? null;
  const rawIndex = /^current_phase_index: (.+)$/m.exec(content)?.[1]?.trim() ?? null;
  return { phase, index: rawIndex === null ? null : Number(rawIndex) };
}

function scalarDefault(entry: ManifestEntry): unknown {
  if (entry.default !== undefined) return entry.default;
  switch (entry.type) {
    case 'string': return 'walk-sample';
    case 'boolean': return true;
    case 'number': return Math.max(1, entry.minimum ?? 0);
    case 'integer': return Math.max(1, entry.minimum ?? 0);
    case 'enum': return (entry.values ?? [])[0] ?? 'walk-sample';
    case 'array': return [];
    case 'object': return {};
    default: return 'walk-sample';
  }
}

export interface SynthContext {
  row: WalkRowDef;
  phase: BlueprintPhaseRow;
  skillName: string;
  route: string | null;
  dataDir: string;
  // Staged repo-relative paths this row created; returned for inspection.
  staged: Map<string, string>;
}

function patchKey(skillName: string, route: string | null, inputKey: string): string {
  return skillName + ':' + (route ?? '-') + ':' + inputKey;
}

function lookupPatch(row: WalkRowDef, skillName: string, route: string | null, inputKey: string): unknown {
  const patches = row.inputs ?? {};
  const exact = patches[patchKey(skillName, route, inputKey)];
  if (exact !== undefined) return exact;
  return patches[patchKey(skillName, '*', inputKey)];
}

/**
 * Stage one row-data value into the walk tree. {fixture: rel} copies the file
 * under .spec/blueprint-walk-inputs/ and returns its spec-relative path;
 * scalars pass through.
 */
function stageValue(ctx: SynthContext, inputKey: string, value: unknown): unknown {
  if (typeof value === 'object' && value !== null && !Array.isArray(value) && typeof (value as { fixture?: unknown }).fixture === 'string') {
    const rel = (value as { fixture: string }).fixture;
    const source = path.join(ctx.dataDir, rel);
    if (!fs.existsSync(source)) throw new Error('row fixture missing: ' + source);
    const dest = path.join(rootSpecDir(), 'blueprint-walk-inputs', ctx.row.blueprint, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(source, dest);
    const specRel = '.spec/blueprint-walk-inputs/' + ctx.row.blueprint + '/' + rel;
    ctx.staged.set(inputKey, specRel);
    return specRel;
  }
  if (typeof value === 'object' && value !== null && !Array.isArray(value) && typeof (value as { fixtureDir?: unknown }).fixtureDir === 'string') {
    const rel = (value as { fixtureDir: string }).fixtureDir;
    const source = path.join(ctx.dataDir, rel);
    if (!fs.existsSync(source)) throw new Error('row fixture dir missing: ' + source);
    const dest = path.join(rootSpecDir(), 'blueprint-walk-inputs', ctx.row.blueprint, rel);
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(source, dest, { recursive: true });
    const specRel = '.spec/blueprint-walk-inputs/' + ctx.row.blueprint + '/' + rel;
    ctx.staged.set(inputKey, specRel);
    return specRel;
  }
  return value;
}

/**
 * Build inputs for one phase's handoff: blueprint-pinned inputs first
 * (substituting [workspace] and [project]), then the receiving manifest's
 * required entries, then any row patch. Path-typed inputs are materialized
 * under the row's workspace artifact root or the spec tree depending on the
 * key's class.
 */
export function synthesizeInputs(ctx: SynthContext, manifest: InputManifest | null): Record<string, unknown> {
  const inputs: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(ctx.phase.inputs ?? {})) {
    inputs[key] = typeof raw === 'string'
      ? raw.replace(/\[workspace\]/g, ctx.row.workspace).replace(/\[project\]/g, 'walk-proj')
      : raw;
  }
  // Framework input the orchestrator always includes.
  inputs.business_data_path = '.spec/shared/business/';
  const businessDir = path.join(rootSpecDir(), 'shared', 'business');
  fs.mkdirSync(businessDir, { recursive: true });

  // Only required entries are synthesized; optionals stay absent unless the
  // row patches them — an invented optional would trip constraints real
  // dispatchers never satisfy together (oneOf groups, bounds across inputs).
  const entries: ManifestEntry[] = manifest ? (manifest.required ?? []) : [];
  for (const entry of entries) {
    if (inputs[entry.key] !== undefined) continue;
    const patched = lookupPatch(ctx.row, ctx.skillName, ctx.route, entry.key);
    if (patched !== undefined) {
      inputs[entry.key] = stageValue(ctx, entry.key, patched);
      continue;
    }
    if (entry.type === 'path') {
      inputs[entry.key] = materializePath(ctx, entry);
      continue;
    }
    inputs[entry.key] = scalarDefault(entry);
  }
  // Row patches for keys the manifest does not declare still apply: some
  // skills read undeclared bindings, and validation only constrains what the
  // manifest names.
  for (const [key, value] of Object.entries(ctx.row.inputs ?? {})) {
    const [skill, route, inputKey] = key.split(':');
    if (skill !== ctx.skillName) continue;
    if (route !== '*' && route !== (ctx.route ?? '-')) continue;
    if (inputs[inputKey] === undefined) {
      inputs[inputKey] = stageValue(ctx, inputKey, value);
    }
  }
  return inputs;
}

function materializePath(ctx: SynthContext, entry: ManifestEntry): string {
  // Workspace artifact roots point inside <repo>/<workspace>/; everything
  // else is a tiny file under the row's spec input tree.
  if (entry.path_class === 'workspace-artifact-root') {
    const rel = ctx.row.workspace + '/walk-proj';
    fs.mkdirSync(path.join(process.cwd(), rel), { recursive: true });
    return rel;
  }
  const dest = path.join(rootSpecDir(), 'blueprint-walk-inputs', ctx.row.blueprint, 'auto', ctx.skillName, entry.key);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!fs.existsSync(dest)) fs.writeFileSync(dest, '# walk sample input for ' + entry.key + '\n');
  return '.spec/blueprint-walk-inputs/' + ctx.row.blueprint + '/auto/' + ctx.skillName + '/' + entry.key;
}

export interface WalkDispatchResult {
  handoffPath: string;
  logPath: string;
  dispatch: SkillDispatch;
}

/** Write one phase handoff file into the spec tree and return its paths. */
export function writeHandoffFile(ctx: SynthContext, inputs: Record<string, unknown>, outputs: Record<string, unknown>, extra?: Record<string, unknown>): { handoffPath: string; handoff: Record<string, unknown> } {
  const id = 'walk-' + ctx.row.blueprint + '-' + ctx.phase.name;
  const handoffRel = '.spec/orchestrator/handoffs/' + id + '.json';
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id,
    skill: ctx.skillName,
    mode: 'blueprint',
    blueprint: ctx.row.blueprint,
    phase: ctx.phase.name,
    objective: 'Walk ' + ctx.row.blueprint + '/' + ctx.phase.name + ' on the row\'s minimal recorded sample input.',
    inputs,
    outputs,
    ...extra
  };
  if (ctx.route !== null) handoff.route = ctx.route;
  const abs = path.join(rootSpecDir(), 'orchestrator', 'handoffs', id + '.json');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
  return { handoffPath: handoffRel, handoff };
}

/**
 * Seed the dispatch record a live worker run would carry, plus the session
 * lease admission would hold: the walk runs the completion in-process, so
 * the lease file admission would have written is staged beside the record.
 */
export function seedDispatch(handoffPath: string, logPath: string, skillName: string): SkillDispatch {
  const openedAt: number = Date.now();
  const dispatch: SkillDispatch = {
    session_id: 'blueprint-walk',
    tool_use_id: 'walk-' + normalizeRepoRelative(handoffPath).replace(/[^\w-]/g, '-'),
    skill: skillName,
    handoff_path: handoffPath,
    log_path: logPath,
    window_key: normalizeRepoRelative(handoffPath),
    opened_at: openedAt
  };
  mutateHookStateStrict((state): void => {
    state.skill_dispatches = { ...state.skill_dispatches, [dispatch.window_key]: dispatch };
  });
  const leaseFile = leasePath();
  fs.mkdirSync(path.dirname(leaseFile), { recursive: true });
  fs.writeFileSync(leaseFile, JSON.stringify({ session_id: dispatch.session_id, last_seen: openedAt }));
  return dispatch;
}

// ============================================================================
// Walker
// ============================================================================

export interface PhaseWalkRecord {
  phase: string;
  kind: 'manual-checkpoint' | 'skill';
  resolvedSkill: boolean;
  schemaValid: boolean;
  schemaErrors: string[];
  completionOutcome: string | null;
  advancedTo: string | null;
  notes: string[];
}

export interface WalkOptions {
  // Phases whose completion the row overrides (satellite approval gates,
  // gate-finding demonstrations). Keyed by phase name.
  overrides?: Record<string, (step: PhaseStep) => void>;
  // Skip executing route-bound gates for these phases — rows that only
  // assert applicability (browser-bound sets) name them here.
  assertGatesBindOnly?: string[];
}

export interface PhaseStep {
  ctx: SynthContext;
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
  handoffPath: string;
  handoff: Record<string, unknown>;
  logRel: string;
  logAbs: string;
  dispatch: SkillDispatch;
  record: PhaseWalkRecord;
  writeLog: (extraFrontmatter?: string, body?: string) => void;
}

import { resolveReceivingManifest } from '../../infrastructure/subroutine-registry';
import { validateHandoffSchema } from '../../validation/validate-handoff-schema';
import { completeDispatchResult } from '../../posttool/skill-completion';
import { resolveGateApplicability, executeVerificationGates, gateBindingMatches } from '../../infrastructure/verification-gates';
import { resolveCheckpointGate, getCheckpointGate, type StampedCheckpointGate } from '../../infrastructure/hook-state';
import { collectDeniedDispatches, withProgression, armManualCheckpointGate } from '../../infrastructure/hook-state';
import { parseEffectivePhases } from '../../infrastructure/phase-actor';
import { parseWorkspaceStateSnapshot } from '../../infrastructure/phase-actor';
import { decide as advanceDecide } from '../../../workflow/scripts/advance-phase';

/**
 * The generic per-phase walk step: synthesize inputs, write the handoff,
 * validate it against the real schema, execute the phase's route-bound gates
 * when any bind, then run the real completion. Returns the record for the
 * row's assertions. Phases the row overrides never reach this.
 */
export function walkSkillPhase(row: WalkRowDef, phase: BlueprintPhaseRow, index: number, opts?: WalkOptions): PhaseWalkRecord {
  const record: PhaseWalkRecord = {
    phase: phase.name,
    kind: 'skill',
    resolvedSkill: false,
    schemaValid: false,
    schemaErrors: [],
    completionOutcome: null,
    advancedTo: null,
    notes: []
  };
  const route = typeof phase.route === 'string' ? phase.route : null;
  const skill = getSkillByName(phase.skill);
  if (skill === null) {
    record.notes.push('skill ' + phase.skill + ' did not resolve');
    return record;
  }
  record.resolvedSkill = true;

  let manifest: InputManifest | null = null;
  try {
    const receiving = resolveReceivingManifest(phase.skill, route);
    if (receiving.kind === 'manifest') manifest = receiving.manifest;
  } catch (error) {
    record.schemaErrors.push((error as Error).message);
    return record;
  }

  const ctx: SynthContext = {
    row,
    phase,
    skillName: phase.skill,
    route,
    dataDir: rowDataFolder(row),
    staged: new Map()
  };
  const inputs = synthesizeInputs(ctx, manifest);
  const id = 'walk-' + row.blueprint + '-' + phase.name;
  const canonical = skillLogPath(phase.skill, row.workspace, id);
  const logRel = (canonical ?? '/.spec/workspaces/' + row.workspace + '/logs/development/' + phase.skill + '/2026-12-07-' + phase.name + '.md').replace(/^\//, '');
  const outputs: Record<string, unknown> = { log_path: logRel };
  if (route !== null) {
    // Batch skills close on deliverable_dir; phase routes that declare
    // written outputs resolve their obligations through handoff.outputs.
  }
  const { handoffPath, handoff } = writeHandoffFile(ctx, inputs, outputs);

  const validation = validateHandoffSchema(handoff as never, phase.skill);
  record.schemaValid = validation.valid;
  record.schemaErrors = validation.errors;
  if (!validation.valid) return record;

  const logAbs = path.join(process.cwd(), logRel);
  fs.mkdirSync(path.dirname(logAbs), { recursive: true });
  fs.writeFileSync(logAbs,
    '---\nskill: ' + phase.skill + '\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\nlocal_plans: []\nstatus: success\n---\nWalk log for ' + phase.name + '.\n');

  const dispatch = seedDispatch(handoffPath, logRel, phase.skill);

  const step: PhaseStep = {
    ctx, inputs, outputs, handoffPath, handoff,
    logRel, logAbs, dispatch, record,
    writeLog: (extraFrontmatter?: string, body?: string) => {
      fs.writeFileSync(logAbs,
        '---\nskill: ' + phase.skill + '\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\nlocal_plans: []\nstatus: success\n' + (extraFrontmatter ?? '') + '---\n' + (body ?? 'Walk log for ' + phase.name + '.\n'));
    }
  };

  if (opts?.overrides?.[phase.name] !== undefined) {
    opts.overrides[phase.name](step);
    return record;
  }

  // Route-bound gates: run them when any bind, unless the row only wants
  // the binding assertion (browser-bound sets cannot pass under K1).
  const applicability = resolveGateApplicability(skill, phase.skill, handoff as never, phase.name);
  if (!applicability.ok) {
    record.notes.push('gate applicability error: ' + applicability.detail);
    return record;
  }
  const bindingGateIds = applicability.gates
    .filter((gate) => gate.enabled !== false && gate.blocking === true)
    .filter((gate) => typeof gate.id === 'string')
    .filter((gate) => gateBindingMatches(gate, phase.name, applicability.dispatchRoute))
    .map((gate) => String(gate.id));
  if (bindingGateIds.length > 0) record.notes.push('gates present: ' + bindingGateIds.join(','));

  if (bindingGateIds.length > 0 && !(opts?.assertGatesBindOnly ?? []).includes(phase.name)) {
    const execution = executeVerificationGates({
      skillName: phase.skill,
      handoff: handoff as never,
      phase: phase.name,
      attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
    });
    if (execution.error !== null) record.notes.push('gate executor error: ' + execution.error);
    if (execution.ran.length > 0) record.notes.push('gates ran: ' + execution.ran.join(','));
  }

  const result = withLeaseLock(null, (held) => completeDispatchResult(dispatch, {
    skillName: phase.skill,
    argsPath: handoffPath,
    handoff: handoff as never
  }, held));
  record.completionOutcome = result === null ? 'no-claim' : result.outcome;
  if (result !== null && result.outcome !== 'passed') {
    record.notes.push('completion detail: ' + JSON.stringify(result).slice(0, 400));
  }
  return record;
}

/**
 * The manual-checkpoint step: the gate is armed on entry, advance through
 * advance-phase refuses naming the checkpoint rule, then the operator
 * approval path resolves it and the chain moves on.
 */
export function walkCheckpointPhase(row: WalkRowDef, phase: BlueprintPhaseRow, index: number): PhaseWalkRecord {
  const record: PhaseWalkRecord = {
    phase: phase.name,
    kind: 'manual-checkpoint',
    resolvedSkill: true,
    schemaValid: true,
    schemaErrors: [],
    completionOutcome: null,
    advancedTo: null,
    notes: []
  };
  const gate = getCheckpointGate();
  if (gate === null || gate.phase !== phase.name) {
    record.notes.push('no checkpoint gate armed for ' + phase.name);
    return record;
  }
  if (gate.status !== 'awaiting_user') {
    record.notes.push('checkpoint gate status is ' + gate.status + ', not awaiting_user');
    return record;
  }
  record.notes.push('checkpoint stop: gate awaiting_user for ' + phase.name);

  // advance-phase must refuse: checkpoint phases close on the approval path.
  const refusal = runAdvance(row, phase.name);
  if (refusal.status !== 'refused' || !/checkpoint phase/.test(refusal.message)) {
    record.notes.push('advance refusal unexpected: ' + refusal.status + ' ' + refusal.message);
    return record;
  }
  record.notes.push('advance refused naming checkpoint rule');

  // Approve as the operator surface does: stamp the gate, resolve it.
  const stamped = { ...gate, prompt_stamp: { key: 'walk-stamp-' + phase.name, at: Date.now(), text: 'approved' } };
  mutateHookStateStrict((state): void => {
    if (state.checkpoint_gate) {
      state.checkpoint_gate.prompt_stamp = stamped.prompt_stamp;
    }
  });
  const resolution = resolveCheckpointGate({
    action: 'approve',
    phase: phase.name,
    owner: 'approve-checkpoint',
    proof: { kind: 'stamp', stampedGate: stamped as StampedCheckpointGate }
  });
  if (resolution.status !== 'resolved') {
    record.notes.push('checkpoint resolution failed: ' + JSON.stringify(resolution).slice(0, 300));
    return record;
  }
  record.advancedTo = resolution.advancement?.to ?? null;
  return record;
}

export interface AdvanceOutcome {
  status: string;
  message: string;
}

/** Run the real advance-phase decision in-process. */
export function runAdvance(row: WalkRowDef, from: string, extra?: { manifest?: string | null; gateHandoff?: string | null }): AdvanceOutcome {
  return withLeaseLock(null, () => {
    const collected = collectDeniedDispatches();
    const outcome = withProgression((state, snapshot, content) =>
      advanceDecide({ from, manifest: extra?.manifest ?? null, gateHandoff: extra?.gateHandoff ?? null }, state, snapshot, content, collected));
    return { status: outcome.status, message: 'message' in outcome ? String(outcome.message) : '' };
  });
}

// ============================================================================
// Continuous chain walker
// ============================================================================

export interface RowWalkResult {
  records: PhaseWalkRecord[];
  finalState: { phase: string | null; index: number | null };
}

function unitManifestPath(row: WalkRowDef, phase: BlueprintPhaseRow): string {
  const rel = '.spec/blueprint-walk-inputs/' + row.blueprint + '/manifests/' + phase.name + '.yaml';
  const abs = path.join(process.cwd(), rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  // Zero-unit manifest: the walk's batch round is the smallest possible.
  // coverage passes trivially and no unit obligations attach.
  fs.writeFileSync(abs, 'units: []\n');
  return rel;
}

function emptyRepairsFile(handoffId: string): string {
  const rel = '.spec/orchestrator/handoffs/' + handoffId + '.repairs.json';
  const abs = path.join(process.cwd(), rel);
  fs.writeFileSync(abs, JSON.stringify({ gate_handoff_id: handoffId, repairs: [] }));
  return rel;
}

/**
 * Walk one blueprint row as a continuous chain: seed the first phase, then
 * let the real machinery move the state — completions auto-advance plain
 * phases, the walk closes parallelizable phases with a zero-unit manifest
 * and repairs_with phases with an empty repairs file, checkpoint gates stop
 * the chain until the operator approval path resolves them.
 *
 * Returns per-phase records for the row's assertions.
 */
export function runWalkRow(row: WalkRowDef, opts?: WalkOptions): RowWalkResult {
  const phases = readBlueprintPhases(row.workspace, row.blueprint);
  const records: PhaseWalkRecord[] = [];
  let seeded = false;

  for (let index = 0; index < phases.length; index++) {
    const phase = phases[index];
    if (!seeded) {
      seedWalkPhase(row, phase, index);
      seeded = true;
    } else {
      const current = readWalkState(row);
      if (current.phase !== phase.name) {
        records.push({
          phase: phase.name,
          kind: 'skill',
          resolvedSkill: false,
          schemaValid: false,
          schemaErrors: ['chain broken: state sits at ' + JSON.stringify(current) + ', expected ' + phase.name],
          completionOutcome: null,
          advancedTo: null,
          notes: []
        });
        break;
      }
    }

    if (phase.skill === 'manual') {
      const record = walkCheckpointPhase(row, phase, index);
      records.push(record);
      continue;
    }

    const record = walkSkillPhase(row, phase, index, opts);
    records.push(record);
    if (record.completionOutcome !== 'passed') continue;

    const after = readWalkState(row);
    if (phase.parallelizable === true) {
      // Parallelizable phases close on the manifest rule.
      const manifest = unitManifestPath(row, phase);
      const close = runAdvance(row, phase.name, { manifest });
      record.notes.push('parallel close: ' + close.status + (close.message ? ' — ' + close.message.slice(0, 200) : ''));
      if (close.status !== 'advanced') record.completionOutcome = 'close-failed';
    } else if (phase.repairs_with !== undefined) {
      // repairs_with gates close on the latest completed gate handoff plus
      // an empty repairs file.
      const gateHandoff = '.spec/orchestrator/handoffs/walk-' + row.blueprint + '-' + phase.name + '.json';
      emptyRepairsFile('walk-' + row.blueprint + '-' + phase.name);
      const close = runAdvance(row, phase.name, { gateHandoff });
      record.notes.push('gate close: ' + close.status + (close.message ? ' — ' + close.message.slice(0, 200) : ''));
      if (close.status !== 'advanced') record.completionOutcome = 'close-failed';
    } else if (phase.checkpoint === true) {
      // Skill checkpoint phases: completion gated the chain; resolve as the
      // operator approval path does.
      const gate = getCheckpointGate();
      if (gate === null) {
        record.notes.push('checkpoint completion set no gate');
        record.completionOutcome = 'gate-missing';
      } else {
        const stamped = { ...gate, prompt_stamp: { key: 'walk-stamp-' + phase.name, at: Date.now(), text: 'approved' } };
        mutateHookStateStrict((state): void => {
          if (state.checkpoint_gate) state.checkpoint_gate.prompt_stamp = stamped.prompt_stamp;
        });
        const resolution = resolveCheckpointGate({
          action: 'approve',
          phase: phase.name,
          owner: 'approve-checkpoint',
          proof: { kind: 'stamp', stampedGate: stamped as StampedCheckpointGate }
        });
        record.notes.push('checkpoint approval: ' + resolution.status);
        if (resolution.status !== 'resolved') record.completionOutcome = 'approval-failed';
      }
    } else {
      record.advancedTo = after.phase;
    }
  }

  return { records, finalState: readWalkState(row) };
}

// ============================================================================
// Missing declared output refusal demonstration (criterion 2)
// ============================================================================

/**
 * Demonstrate advance's refusal of a missing declared output on one phase:
 * the completion runs with the declared log absent, the completion blocks
 * naming outputs.log_path, and advance-phase refuses to close the phase. The
 * hook state is reset first, so the demonstration never disturbs the row's
 * green chain; callers run it in a separate test with a fresh seed.
 */
export function demonstrateMissingOutputRefusal(row: WalkRowDef, phase: BlueprintPhaseRow, index: number): { completionBlocked: string | null; advanceRefusal: string } {
  seedWalkPhase(row, phase, index);
  const route = typeof phase.route === 'string' ? phase.route : null;
  let manifest: InputManifest | null = null;
  const receiving = resolveReceivingManifest(phase.skill, route);
  if (receiving.kind === 'manifest') manifest = receiving.manifest;
  const ctx: SynthContext = {
    row, phase, skillName: phase.skill, route,
    dataDir: rowDataFolder(row), staged: new Map()
  };
  const inputs = synthesizeInputs(ctx, manifest);
  const id = 'walk-' + row.blueprint + '-' + phase.name;
  const canonical = skillLogPath(phase.skill, row.workspace, id);
  const logRel = (canonical ?? '').replace(/^\//, '');
  const { handoffPath, handoff } = writeHandoffFile(ctx, inputs, { log_path: logRel });
  // The declared output is never written: the refusal must name it. A file
  // left by an earlier green run in the same root is removed first.
  fs.rmSync(path.join(process.cwd(), logRel), { force: true });
  const dispatch = seedDispatch(handoffPath, logRel, phase.skill);
  const result = withLeaseLock(null, (held) => completeDispatchResult(dispatch, {
    skillName: phase.skill,
    argsPath: handoffPath,
    handoff: handoff as never
  }, held));
  const completionBlocked = result !== null && result.outcome !== 'passed'
    ? ('code' in result ? String((result as { code?: unknown }).code) : result.outcome)
    : null;
  const refusal = runAdvance(row, phase.name);
  return { completionBlocked, advanceRefusal: refusal.message };
}
