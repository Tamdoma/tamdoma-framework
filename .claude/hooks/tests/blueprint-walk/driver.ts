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

import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { createTempProjectRoot, type TempProjectRoot } from '../harness/temp-project-root';
import { seedWorkspaceState } from '../harness/state-fixtures';
import { resetHookState } from '../harness/index';
import { resetWorkspaceCache, rootSpecDir, specPath } from '../../infrastructure/paths';
import { resetRepoRootCache } from '../../../skills/_shared/libraries/repo-paths';
import { invalidateCache as invalidateSkillCache, getSkillByName, skillLogPath } from '../../infrastructure/skill-registry';
import { mutateHookStateStrict, readHookState, writeHookState, type SkillDispatch } from '../../infrastructure/hook-state';
import { leasePath, withLeaseLock } from '../../infrastructure/session-lease';
import { normalizeRepoRelative } from '../../infrastructure/paths';
import type { InputManifest, ManifestEntry } from '../../types/contracts';
import { loadSubroutineOutputsWrittenResult, substituteTemplateSegments } from '../../infrastructure/subroutine-registry';

// The route-verdicts store is a plain CJS helper inside the skills tree; the
// walk pre-seeds reused passes for browser-bound gates so they execute their
// real scripts and exit through the reuse path without a browser.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const routeVerdicts = require('../../../skills/_shared/libraries/route-verdicts/index.cjs') as {
  openRouteVerdicts: (opts: {
    checker: string;
    projectPath: string;
    distRoot: string;
    dependsOn: string[];
    settings: unknown;
  }) => { pass: (htmlRel: string, data?: unknown) => void; save: () => void };
};

export const SOURCE_ROOT: string = path.resolve(__dirname, '..', '..', '..', '..');
export const FIXTURES_ROOT: string = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'blueprint-walk');

export interface BlueprintPhaseRow {
  name: string;
  skill: string;
  route?: string;
  checkpoint?: boolean;
  actor?: string;
  parallelizable?: boolean;
  parallel_with?: string;
  'parallel-with'?: string;
  repairs_with?: string;
  reviews_with?: string;
  approval_skill?: string;
  inputs?: Record<string, string>;
}

export interface WalkRowDef {
  workspace: string;
  blueprint: string;
  // Blueprint bindings the state carries (satellite rows bind network_id).
  bindings?: Record<string, string>;
  // Input values the synthesizer cannot invent, keyed
  // `${skill}:${route ?? '-'}:${inputKey}`. Each value is either a plain
  // scalar or {fixture: '<path inside the row data folder>'}: fixture files
  // are copied into the walk tree and the spec- or repo-relative path is
  // handed over. Keys may also use '*' as the route wildcard.
  inputs?: Record<string, unknown>;
  // Gate ids the row asserts binding for without executing (no reuse path;
  // they cannot run under the browser-refusal seat).
  assertGatesBindOnly?: string[];
  // Browser gates with route-verdict reuse: seed reused passes before the
  // gates execute so their real scripts exit through the reuse branch with
  // no browser. Keys are input keys on the handoff; dependsOn/settings must
  // mirror the gate script's own openRouteVerdicts call.
  verdictSeeds?: Record<string, {
    projectKey: string;
    distKey?: string;
    dependsOn: string[];
    settings: unknown;
  }>;
  // Output key patches keyed like inputs — some completer machinery
  // (write-review-copy supersede) needs outputs a log-output skill does not
  // otherwise carry.
  outputsPatches?: Record<string, string>;
  // Approval evidence some checkpoint approvals require (photo-map intake,
  // satellite readiness): files planted before approval, repo-relative path
  // to utf8 content.
  checkpointEvidence?: Record<string, Record<string, string>>;
  // Real producer content for blueprint-pinned canonical input paths, keyed
  // 'skill:input_key'; the fixture file or directory's bytes land at the
  // pinned path instead of the walk's placeholder output.
  canonicalContent?: Record<string, string>;
  // Files written at step start, keyed phase name then repo-relative path to
  // utf8 content. Proves visit-timed artifacts some gates require (the
  // satellite photo gate's targets record must postdate phase entry).
  stepFiles?: Record<string, Record<string, string>>;
  // Checkpoint close override, keyed phase name: the approval runs this
  // skill's resolve-gate script with these args appended after the row's
  // binding values (satellite rejection closes the gate through
  // admin-satellite-reject, never the plain approval).
  checkpointClose?: Record<string, { skill: string; args: string[] }>;
}

export function rowDataFolder(row: WalkRowDef): string {
  return path.join(FIXTURES_ROOT, row.blueprint);
}

/** Parse the blueprint's own phase list — the table the walk drives on. */
export function readBlueprintPhases(workspace: string, blueprint: string): BlueprintPhaseRow[] {
  const file = path.join(process.cwd(), '.claude', 'workspaces', workspace, 'blueprints', blueprint + '.md');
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
  if (process.env.WALK_KEEP === '1') {
    console.log('[walk-root-kept]', walk.root);
  } else {
    walk.project.cleanup();
  }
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
  const bindings = row.bindings ?? {};
  const bindingsYaml = Object.keys(bindings).length === 0
    ? 'blueprint_bindings: {}\n'
    : 'blueprint_bindings:\n' + Object.entries(bindings).map(([key, value]) => '  ' + key + ': "' + value + '"').join('\n') + '\n';
  fs.writeFileSync(statePath, content.replace('selected_extension_ids:', 'phase_entered_at: 1\n' + bindingsYaml + 'selected_extension_ids:'));
  resetWorkspaceCache();
  // Entry into a manual checkpoint phase arms its gate; the seed replays
  // entry, so the gate is armed the same way.
  if (phase.skill === 'manual' && phase.checkpoint === true) {
    mutateHookStateStrict((state): void => {
      const snapshot = parseWorkspaceStateSnapshot(fs.readFileSync(statePath, 'utf8'), statePath);
      const resolution = parseEffectivePhases(snapshot!);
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
  const skillWide = patches[patchKey(skillName, '*', inputKey)];
  if (skillWide !== undefined) return skillWide;
  return patches['*:*:' + inputKey];
}

/**
 * Stage one row-data value into the walk tree. {fixture: rel} copies the file
 * under .spec/blueprint-walk-inputs/ and returns its spec-relative path;
 * scalars pass through.
 */
function stageValue(ctx: SynthContext, inputKey: string, value: unknown): unknown {
  if (typeof value === 'object' && value !== null && !Array.isArray(value) && typeof (value as { fixture?: unknown }).fixture === 'string') {
    const spec = value as { fixture: string; subpath?: string };
    const rel = spec.fixture;
    const source = path.join(ctx.dataDir, rel, ...(typeof spec.subpath === 'string' ? [spec.subpath] : []));
    if (!fs.existsSync(source)) throw new Error('row fixture missing: ' + source);
    const base = path.join(rootSpecDir(), 'blueprint-walk-inputs', ctx.row.blueprint, rel, ...(typeof spec.subpath === 'string' ? [spec.subpath] : []));
    if (fs.statSync(source).isDirectory()) {
      fs.rmSync(base, { recursive: true, force: true });
      fs.cpSync(source, base, { recursive: true });
    } else {
      fs.mkdirSync(path.dirname(base), { recursive: true });
      fs.copyFileSync(source, base);
    }
    const specRel = '.spec/blueprint-walk-inputs/' + ctx.row.blueprint + '/' + rel + (typeof spec.subpath === 'string' ? '/' + spec.subpath : '');
    ctx.staged.set(inputKey, specRel);
    return specRel;
  }
  if (typeof value === 'object' && value !== null && !Array.isArray(value) && typeof (value as { fixtureDir?: unknown }).fixtureDir === 'string') {
    const spec = value as { fixtureDir: string; into?: 'project' | 'business'; as?: string; subpath?: string };
    const rel = spec.fixtureDir;
    let source = path.join(ctx.dataDir, rel, ...(typeof spec.subpath === 'string' ? [spec.subpath] : []));
    if (!fs.existsSync(source)) throw new Error('row fixture dir missing: ' + source);
    // Row fixture entries may be symlinks shared across blueprint rows;
    // copy the target's bytes so walk trees carry real files.
    source = fs.realpathSync(source);
    // A subpath copy inside an 'as' destination keeps its leaf name under
    // the destination dir; the handed path already carries the subpath.

    // '..' segments name siblings in the shared fixtures root; the handed
    // path normalizes to a stable copy name without traversal.
    const relNormalized = rel.replace(/\.\.\//g, '_up_');
    // into: 'project' copies beneath the workspace project root and hands
    // that path over — producer-output fixtures the gates read as outputs.
    const intoProject = spec.into === 'project';
    const intoBusiness = spec.into === 'business';
    // 'as' overrides the destination and the handed-over path: canonical
    // deliverable lanes the promotion machinery requires.
    const subpathSuffix = typeof spec.subpath === 'string' ? '/' + spec.subpath : '';
    const asRel = typeof spec.as === 'string' ? spec.as.replace(/^\//, '') : null;
    // A subtree copy gets its own destination leaf: staging two subpaths of
    // one fixture (project root and component-library/) must not overwrite
    // each other at the shared parent.
    const leaf = typeof spec.subpath === 'string' && asRel === null && !intoProject && !intoBusiness
      ? relNormalized + '__' + spec.subpath.replace(/\//g, '_')
      : relNormalized;
    const dest = path.join(asRel !== null
      ? path.join(process.cwd(), asRel)
      : intoProject
        ? path.join(process.cwd(), ctx.row.workspace, 'walk-proj')
        : intoBusiness
          ? path.join(process.cwd(), '.spec/shared/business')
          : path.join(rootSpecDir(), 'blueprint-walk-inputs', ctx.row.blueprint, leaf), ...(typeof spec.subpath === 'string' ? [] : []));
    // Project and business destinations accumulate across phases: earlier
    // phases' producer outputs stay readable by later phases' gates.
    if (!intoProject && !intoBusiness) fs.rmSync(dest, { recursive: true, force: true });
    // A subpath copy inside an 'as' destination brings the subpath's whole
    // parent dir: the canonical control/artifact roots are one directory of
    // producer outputs (config beside ledger), and the handed input path
    // still pins the subpath file itself.
    const subpathLeaf = typeof spec.subpath === 'string' && typeof spec.as === 'string';
    const copySource = subpathLeaf && fs.statSync(source).isFile() ? path.dirname(source) : source;
    const copyTarget = dest;
    if (copyTarget !== dest && fs.statSync(source).isFile()) fs.mkdirSync(path.dirname(copyTarget), { recursive: true });
    fs.cpSync(copySource, copyTarget, { recursive: true });
    // A staged project copy republishes its build record at stage time:
    // dist_root binding refuses records predating the dispatch window, and
    // the fixture's frozen timestamp would otherwise always be foreign.
    {
      for (const recordPath of [path.join(dest, '.build-published.json'), path.join(dest, 'dist', '.build-origin.json')]) {
        if (!fs.existsSync(recordPath)) continue;
        try {
          const record = JSON.parse(fs.readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
          // The build the record claims happened "during" this dispatch:
          // staging precedes the dispatch open, so a clock-faithful stamp
          // always predates the window and reads foreign. A one-minute skew
          // is the honest restatement of "the recorded build is the output
          // of the producer phase this row exercises".
          record.built_at = Date.now() + 60000;
          // Production build-origin records carry the absolute emitted dir.
          record.built_root = path.join(dest, 'dist');
          fs.writeFileSync(recordPath, JSON.stringify(record, null, 1));
        } catch { /* non-json record: leave untouched */ }
      }
    }
    const specRel = typeof spec.subpath === 'string' && asRel === null && !intoProject && !intoBusiness
      ? '.spec/blueprint-walk-inputs/' + ctx.row.blueprint + '/' + leaf
      : (asRel ?? (intoProject
        ? ctx.row.workspace + '/walk-proj'
        : intoBusiness
          ? '.spec/shared/business'
          : '.spec/blueprint-walk-inputs/' + ctx.row.blueprint + '/' + relNormalized)) + subpathSuffix;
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
  // Framework input the orchestrator always includes, unless the row
  // patches it with staged business facts.
  const businessPatch = lookupPatch(ctx.row, ctx.skillName, ctx.route, 'business_data_path');
  if (businessPatch !== undefined) {
    inputs.business_data_path = stageValue(ctx, 'business_data_path', businessPatch);
  } else {
    inputs.business_data_path = '.spec/shared/business/';
    const businessDir = path.join(rootSpecDir(), 'shared', 'business');
    fs.mkdirSync(businessDir, { recursive: true });
  }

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
    if (entry.key === 'workspace') {
      inputs[entry.key] = ctx.row.workspace;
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
  // Template keys the route's outputs_written reference must resolve: give
  // each a stable project-rooted value so obligations bind the same files
  // the completion proves.
  const writtenTemplates = outputsWrittenTemplates(ctx.skillName, ctx.route);
  for (const template of writtenTemplates) {
    for (const key of templateKeys(template)) {
      if (key === 'deliverable_dir') continue;
      if (inputs[key] !== undefined) continue;
      if (key === 'workspace') {
        inputs[key] = ctx.row.workspace;
        continue;
      }
      const isPrefix = writtenTemplates.some((candidate) => candidate.includes('[' + key + ']/'));
      const patched = lookupPatch(ctx.row, ctx.skillName, ctx.route, key);
      if (patched !== undefined) {
        inputs[key] = stageValue(ctx, key, patched);
      } else if (isPrefix) {
        inputs[key] = materializePath(ctx, { key, type: 'path', path_class: 'workspace-artifact-root' } as ManifestEntry);
      } else if (key === 'project_name' || key === 'project_slug' || key === 'offer_slug' || key === 'business_slug') {
        inputs[key] = 'walk-proj';
      } else {
        inputs[key] = materializePath(ctx, { key, type: 'path' } as ManifestEntry);
      }
    }
  }
  // Variant-required inputs: variants conditioned on this blueprint (or on
  // input keys already synthesized) contribute required entries exactly as
  // the real validator's activeVariantInputs does.
  for (const variant of manifest?.variants ?? []) {
    if (!variant.when || !Array.isArray(variant.required)) continue;
    const matches = Object.entries(variant.when).every(([key, expected]) => {
      const resolved = inputs[key] !== undefined ? inputs[key] : key === 'blueprint' ? ctx.row.blueprint : undefined;
      const pool = [ctx.row.blueprint, ctx.row.workspace + '/' + ctx.row.blueprint];
      return Array.isArray(expected)
        ? expected.includes(String(resolved)) || (key === 'blueprint' && pool.some((candidate) => expected.includes(candidate)))
        : resolved === expected;
    });
    if (!matches) continue;
    for (const entry of variant.required) {
      if (inputs[entry.key] !== undefined) continue;
      const patched = lookupPatch(ctx.row, ctx.skillName, ctx.route, entry.key);
      if (patched !== undefined) {
        inputs[entry.key] = stageValue(ctx, entry.key, patched);
      } else if (entry.type === 'path') {
        inputs[entry.key] = materializePath(ctx, entry);
      } else {
        inputs[entry.key] = scalarDefault(entry);
      }
    }
  }
  // one_of groups: satisfy any_of/at_least_one groups with their first key,
  // typed as the manifest entry declares (path keys materialize).
  for (const group of manifest?.one_of ?? []) {
    if (!Array.isArray(group.keys) || group.keys.length === 0) continue;
    const present = group.keys.some((key) => inputs[key] !== undefined && inputs[key] !== null);
    if (present) continue;
    const key = group.keys[0];
    const entry = [...(manifest?.required ?? []), ...(manifest?.optional ?? [])].find((candidate) => candidate.key === key);
    if (entry !== undefined && entry.type === 'path') {
      inputs[key] = materializePath(ctx, entry);
    } else if (entry !== undefined) {
      inputs[key] = scalarDefault(entry);
    } else {
      inputs[key] = materializePath(ctx, { key, type: 'path' } as ManifestEntry);
    }
  }
  return inputs;
}

function templateKeys(template: string): string[] {
  return [...template.matchAll(/\[([^\]]+)\]/g)].map((match) => match[1].trim());
}

/** Every outputs_written path declared across the route's entries. */
export function outputsWrittenTemplates(skillName: string, route: string | null): string[] {
  const skill = getSkillByName(skillName);
  const entries = route !== null && skill?.routes?.[route] ? skill.routes[route] : [];
  const written: string[] = [];
  for (const entry of entries) {
    const result = loadSubroutineOutputsWrittenResult(skillName, entry);
    if (result.status === 'present') {
      for (const item of result.entries) {
        if (typeof item.path === 'string') written.push(item.path);
      }
    }
  }
  return written;
}

function materializePath(ctx: SynthContext, entry: ManifestEntry): string {
  // Keys the route's written outputs use as a directory prefix materialize
  // as real project directories so parity coverage can bind beneath them.
  const isPrefix = outputsWrittenTemplates(ctx.skillName, ctx.route)
    .some((template) => template.includes('[' + entry.key + ']/'));
  if (entry.path_class === 'workspace-artifact-root' || isPrefix) {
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
  outputRefusal?: { completionCode: string; advanceStatus: string };
  checkpointStopped?: boolean;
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
import { computePhaseSlots } from '../../infrastructure/phase-actor';
import { collectDeniedDispatches, withProgression, armManualCheckpointGate } from '../../infrastructure/hook-state';
import { parseEffectivePhases } from '../../infrastructure/phase-actor';
import { parseWorkspaceStateSnapshot } from '../../infrastructure/phase-actor';
import { decide as advanceDecide } from '../../../workflow/scripts/advance-phase';


/** Canonical outputs for one phase handoff, following the resolver's own
 * shapes: log_path through skillLogPath, deliverable_dir under the workspace
 * deliverables tree for skills that are not output-type log. The directory
 * is created with a tiny written file so deliverable verification finds
 * non-empty output. */
export function synthesizeOutputs(row: WalkRowDef, phase: BlueprintPhaseRow, inputs?: Record<string, unknown>): Record<string, unknown> {
  const id = 'walk-' + row.blueprint + '-' + phase.name;
  const canonical = skillLogPath(phase.skill, row.workspace, id);
  const logRel = (canonical ?? '/.spec/workspaces/' + row.workspace + '/logs/development/' + phase.skill + '/2026-12-07-' + phase.name + '.md').replace(/^\//, '');
  const outputs: Record<string, unknown> = { log_path: logRel };
  const skillInfo = getSkillByName(phase.skill);
  if (skillInfo !== null && skillInfo.outputType !== 'log') {
    const route = typeof phase.route === 'string' ? phase.route : null;
    const written = outputsWrittenTemplates(phase.skill, route)
      .map((template) => substituteTemplateSegments(template, { workspace: row.workspace, ...(inputs ?? {}) }).replace(/^\//, ''))
      .filter((resolved) => !resolved.includes('['));
    // Covering dir: the longest shared directory prefix of the route's
    // written outputs, or the phase deliverables lane when there are none.
    let dirRel: string | null = null;
    if (written.length > 0) {
      const segments = written.map((writtenPath) => writtenPath.split('/').slice(0, -1));
      const shared: string[] = [];
      for (let index = 0; index < segments[0].length; index++) {
        if (segments.every((candidate) => candidate[index] === segments[0][index])) {
          shared.push(segments[0][index]);
        } else break;
      }
      if (shared.length > 0) dirRel = '/' + shared.join('/') + '/';
    }
    if (dirRel === null) {
      const category = skillInfo.category === 'uncategorized' ? 'development' : skillInfo.category;
      dirRel = '/.spec/workspaces/' + row.workspace + '/deliverables/' + category + '/walk-proj-' + phase.name + '/';
    }
    const dirAbs = path.join(process.cwd(), dirRel.replace(/^\//, ''));
    fs.mkdirSync(dirAbs, { recursive: true });
    fs.writeFileSync(path.join(dirAbs, 'deliverable.md'), '# walk deliverable for ' + phase.name + '\n');
    outputs.deliverable_dir = dirRel;
  }
  return outputs;
}


/** Resolve sentinel strings inside verdict-seed settings against the machine
 * the test runs on, mirroring the gate scripts' own resolution. */
function resolveSeedSettings(settings: unknown): unknown {
  if (typeof settings === 'string') {
    if (settings === '$playwrightVersion') {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('@playwright/test/package.json').version as string;
    }
    if (settings === '$lighthouseVersion') {
      const { createRequire } = require('node:module') as typeof import('node:module');
      const frameworkRequire = createRequire(path.join(SOURCE_ROOT, 'package.json'));
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return frameworkRequire('lighthouse/package.json').version as string;
    }
    if (settings === '$chromeVersion') {
      const { execFileSync } = require('node:child_process') as typeof import('node:child_process');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { chromium } = require('@playwright/test') as { chromium: { executablePath: () => string } };
      return execFileSync(chromium.executablePath(), ['--version'], { encoding: 'utf8' }).trim();
    }
    return settings;
  }
  if (Array.isArray(settings)) return settings.map((entry) => resolveSeedSettings(entry));
  if (typeof settings === 'object' && settings !== null) {
    return Object.fromEntries(Object.entries(settings as Record<string, unknown>).map(([key, value]) => [key, resolveSeedSettings(value)]));
  }
  return settings;
}

/**
 * Pre-seed route-verdict reuse passes for one checker against the staged
 * project: every dist HTML route passes at its current key, so the gate's
 * own reuse branch exits before any browser launch. DependsOn/settings must
 * match the gate script's own openRouteVerdicts call exactly; the row data
 * carries them in the seeding spec.
 */
export function seedRouteVerdicts(opts: {
  checker: string;
  projectPath: string;
  distRoot: string;
  dependsOn: string[];
  settings: unknown;
}): number {
  const verdicts = routeVerdicts.openRouteVerdicts({
    checker: opts.checker,
    projectPath: opts.projectPath,
    distRoot: opts.distRoot,
    dependsOn: opts.dependsOn,
    settings: opts.settings
  });
  const routes: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const absolute = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(absolute);
      else if (entry.isFile() && entry.name.endsWith('.html')) routes.push(absolute);
    }
  };
  walk(opts.distRoot);
  for (const htmlFile of routes) {
    verdicts.pass(path.relative(opts.distRoot, htmlFile).split(path.sep).join('/'));
  }
  verdicts.save();
  return routes.length;
}


function collapseSlashesDrive(input: string): string {
  return input.replace(/\/+/g, '/');
}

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
  const plants = row.stepFiles?.[phase.name] ?? {};
  for (const [rel, content] of Object.entries(plants)) {
    const abs = path.join(process.cwd(), rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  const inputs = synthesizeInputs(ctx, manifest);
  const outputs = synthesizeOutputs(row, phase, inputs);
  for (const [key, value] of Object.entries(row.outputsPatches ?? {})) {
    const [skill, routeKey, outputKey] = key.split(':');
    if (skill !== phase.skill) continue;
    if (routeKey !== '*' && routeKey !== (route ?? '-')) continue;
    outputs[outputKey] = value;
    if (typeof value === 'string' && value.endsWith('/')) {
      fs.mkdirSync(path.join(process.cwd(), value.replace(/^\//, '')), { recursive: true });
    }
  }
  const { handoffPath, handoff } = writeHandoffFile(ctx, inputs, outputs, route !== null ? { route } : {});

  // Materialize every declared outputs_written the templates resolve to:
  // the completer's obligations bind exactly these paths, and the walk's
  // recorded producer output is a tiny file at each.
  for (const template of outputsWrittenTemplates(phase.skill, route)) {
    const resolved = collapseSlashesDrive(substituteTemplateSegments(template, { workspace: row.workspace, ...inputs })).replace(/^\/+/, '');
    if (resolved.includes('[')) continue;
    const isDir = template.trim().endsWith('/');
    const target = path.join(process.cwd(), resolved);
    if (isDir) {
      fs.mkdirSync(target, { recursive: true });
      const stub = path.join(target, 'walk-output.txt');
      if (!fs.existsSync(stub)) fs.writeFileSync(stub, 'walk output\n');
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      if (!fs.existsSync(target)) fs.writeFileSync(target, '# walk output for ' + phase.name + '\n');
    }
  }

  // Blueprint-pinned canonical inputs carry real producer content the row
  // declares: a pinned input is a path the upstream phase wrote, so the row
  // plants its recorded bytes there rather than leaving a placeholder.
  for (const [key, rel] of Object.entries(row.canonicalContent ?? {})) {
    const parts = key.split(':');
    const keySkill = parts[0];
    const inputKeyResolved = parts[parts.length - 1];
    if (keySkill !== phase.skill) continue;
    const pinned = inputs[inputKeyResolved];
    if (typeof pinned !== 'string') continue;
    const source = path.join(rowDataFolder(row), rel);
    if (!fs.existsSync(source)) throw new Error('row canonicalContent fixture missing: ' + source);
    const target = path.join(process.cwd(), pinned.replace(/^\/+/, ''));
    if (fs.statSync(source).isDirectory()) {
      fs.rmSync(target, { recursive: true, force: true });
      fs.cpSync(source, target, { recursive: true });
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
    }
  }

  const validation = validateHandoffSchema(handoff as never, phase.skill);
  record.schemaValid = validation.valid;
  record.schemaErrors = validation.errors;
  if (!validation.valid) return record;

  const logRel = String(outputs.log_path);
  const logAbs = path.join(process.cwd(), logRel);
  record.outputRefusal = probeMissingOutput(row, phase, handoffPath, handoff, logRel);
  fs.mkdirSync(path.dirname(logAbs), { recursive: true });
  fs.writeFileSync(logAbs,
    '---\nskill: ' + phase.skill + '\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\nlocal_plans: []\nstatus: success\n---\nWalk log for ' + phase.name + '.\n');
  if (phase.skill === 'write-review-copy') {
    // The completer supersedes reviewed pages from the review's before
    // file; an empty website-lane record supersedes nothing.
    const beforePath = logAbs.slice(0, logAbs.length - path.extname(logAbs).length) + '.before.json';
    fs.writeFileSync(beforePath, JSON.stringify({ lane: phase.route === 'satellite' ? 'satellite' : 'website', pages: {} }));
  }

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

  // Route-verdict seeding: reuse passes for browser gates, so their real
  // scripts measure nothing and exit through the reuse branch.
  for (const [gateId, seed] of Object.entries(row.verdictSeeds ?? {})) {
    if (!bindingGateIds.includes(gateId)) continue;
    const projectInput = inputs[seed.projectKey];
    if (typeof projectInput !== 'string') continue;
    const projectAbs = path.resolve(process.cwd(), projectInput);
    const distAbs = seed.distKey !== undefined && typeof inputs[seed.distKey] === 'string'
      ? path.resolve(process.cwd(), String(inputs[seed.distKey]))
      : path.join(projectAbs, 'dist');
    if (!fs.existsSync(distAbs)) continue;
    const dependsOn = seed.dependsOn.map((dep) => path.isAbsolute(dep) ? dep : path.join(SOURCE_ROOT, dep));
    const settings = resolveSeedSettings(seed.settings);
    const seeded = seedRouteVerdicts({
      checker: gateId,
      projectPath: projectAbs,
      distRoot: distAbs,
      dependsOn,
      settings
    });
    record.notes.push('verdicts seeded: ' + gateId + ' x' + seeded);
  }

  const bindOnly = new Set([...(opts?.assertGatesBindOnly ?? []), ...(row.assertGatesBindOnly ?? [])]);
  const executableGateIds = bindingGateIds.filter((id) => !bindOnly.has(id));
  if (bindingGateIds.length > executableGateIds.length) {
    record.notes.push('gates bind-only: ' + bindingGateIds.filter((id) => bindOnly.has(id)).join(','));
  }
  if (executableGateIds.length > 0 && !bindOnly.has(phase.name)) {
    // Browser adapters are outside work: the walk puts the gate's own stub
    // blepsis first on PATH, so script-execution drives the simulated
    // browser against the served dist instead of launching Chrome.
    const savedPath = process.env.PATH;
    if (executableGateIds.includes('script-execution')) {
      process.env.PATH = path.join(SOURCE_ROOT, '.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin') + ':' + (savedPath ?? '');
    }
    try {
      const execution = executeVerificationGates({
        skillName: phase.skill,
        handoff: handoff as never,
        phase: phase.name,
        attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
      });
      if (execution.error !== null) record.notes.push('gate executor error: ' + execution.error);
      if (execution.ran.length > 0) record.notes.push('gates ran: ' + execution.ran.join(','));
    } finally {
      process.env.PATH = savedPath;
    }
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
  // A checkpointed skill phase completes like any skill phase first; the
  // completer arms the checkpoint instead of advancing, then the stop,
  // refusal and approval play out the same as a manual checkpoint.
  let skillRecord: PhaseWalkRecord | null = null;
  if (phase.skill !== 'manual') {
    skillRecord = walkSkillPhase(row, phase, index);
    if (skillRecord.schemaValid !== true || skillRecord.completionOutcome !== 'passed') {
      return { ...skillRecord, kind: 'manual-checkpoint' };
    }
  }
  const record: PhaseWalkRecord = {
    phase: phase.name,
    kind: 'manual-checkpoint',
    resolvedSkill: true,
    schemaValid: skillRecord?.schemaValid ?? true,
    schemaErrors: skillRecord?.schemaErrors ?? [],
    completionOutcome: skillRecord?.completionOutcome ?? null,
    advancedTo: null,
    notes: [...(skillRecord?.notes ?? [])]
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
  record.checkpointStopped = true;

  // advance-phase must refuse: checkpoint phases close on the approval path.
  const refusal = runAdvance(row, phase.name);
  if (refusal.status !== 'refused' || !/checkpoint phase/.test(refusal.message)) {
    record.notes.push('advance refusal unexpected: ' + refusal.status + ' ' + refusal.message);
    return record;
  }
  record.notes.push('advance refused naming checkpoint rule');

  // Plant the approval evidence the row declares (an empty intake map, a
  // readiness file) exactly where the approval path reads it.
  for (const [rel, content] of Object.entries(row.checkpointEvidence?.[phase.name] ?? {})) {
    const dest = path.join(process.cwd(), rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content);
  }

  // Approve as the operator surface does: stamp the gate, resolve it.
  const stamped = { ...gate, prompt_stamp: { key: 'walk-stamp-' + phase.name, at: Date.now(), text: 'approved' } };
  mutateHookStateStrict((state): void => {
    if (state.checkpoint_gate) {
      state.checkpoint_gate.prompt_stamp = stamped.prompt_stamp;
    }
  });
  const phaseAny = phase as BlueprintPhaseRow & { approval_skill?: string };
  if (typeof phaseAny.approval_skill === 'string') {
    // The blueprint names its own approval surface (satellite readiness,
    // purchase caps): the walk runs that skill's resolver script exactly as
    // the operator command does, against the planted evidence.
    const closeOverride = row.checkpointClose?.[phase.name];
    const runSkill = closeOverride?.skill ?? phaseAny.approval_skill;
    const argValues = [...Object.values(row.bindings ?? {}), ...(closeOverride?.args ?? [])];
    const approvalScript = path.join(process.cwd(), '.claude', 'skills', runSkill, 'scripts', 'resolve-gate.ts');
    if (!fs.existsSync(approvalScript)) {
      record.notes.push('approval skill script missing: ' + approvalScript);
      return record;
    }
    const approval = spawnSync(process.execPath, [approvalScript, ...argValues], { encoding: 'utf8', timeout: 30000, cwd: process.cwd() });
    const stderr = String(approval.stderr ?? '').trim();
    record.notes.push('approval skill exit ' + String(approval.status) + (stderr === '' ? '' : ': ' + stderr.split('\n')[0].slice(0, 160)));
    if (approval.status !== 0) {
      record.completionOutcome = 'approval-failed';
      return record;
    }
    const after = readWalkState(row);
    record.advancedTo = after.phase;
    return record;
  }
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
  record.advancedTo = (resolution.advancement as { to?: string } | undefined)?.to ?? null;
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
  rejectedInputs: PhaseWalkRecord[];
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

function emptyRepairsFile(row: WalkRowDef, phase: BlueprintPhaseRow, handoffId: string): string {
  // The canonical receipt dir the gate-repairs contract scans: the gate
  // handoff's log directory joined with the handoff id.
  const logRel = '.spec/workspaces/' + row.workspace + '/logs/' + receiptsCategory(row, phase) + '/' + phase.skill + '/';
  const dir = path.join(process.cwd(), logRel, handoffId);
  fs.mkdirSync(dir, { recursive: true });
  const envelope = {
    blueprint: row.blueprint,
    output_dir: logRel,
    units_per_batch: 1,
    gate_handoff_id: handoffId,
    repairs: [],
    operator_dispositions: []
  };
  const rel = logRel + handoffId + '/repairs.json';
  fs.writeFileSync(path.join(process.cwd(), rel), JSON.stringify(envelope));
  return rel;
}

function receiptsCategory(row: WalkRowDef, phase: BlueprintPhaseRow): string {
  // The log directory must match the handoff the walker writes, which uses
  // skillLogPath; recompute rather than duplicating its category table.
  const id = 'walk-' + row.blueprint + '-' + phase.name;
  const canonical = skillLogPath(phase.skill, row.workspace, id);
  if (canonical !== null) {
    const match = canonical.match(/\/logs\/([^/]+)\//);
    if (match !== null) return match[1];
  }
  return 'development';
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
  const rejectedInputs: PhaseWalkRecord[] = [];
  let seeded = false;

  for (let index = 0; index < phases.length; index++) {
    const phase = phases[index];
    const slots = computePhaseSlots(phases.map((raw) => ({
      ...raw,
      parallel_with: raw.parallel_with ?? raw['parallel-with'] ?? null
    })) as never);
    const ownSlot = slots.find((slot) => slot.phases.some((member) => member.name === phase.name)) ?? null;
    if (!seeded) {
      seedWalkPhase(row, phase, index);
      seeded = true;
    } else {
      const current = readWalkState(row);
      // Inside a cohort the state sits at the slot's first member while
      // siblings complete; the chain expectation is slot membership.
      const inSlot = ownSlot !== null && ownSlot.phases.length > 1
        && ownSlot.phases.some((member) => member.name === current.phase);
      if (current.phase !== phase.name && !inSlot) {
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

    if (rejectedInputs.length === 0) {
      const before = readHookState(true);
      const rejected = walkSkillPhase({
        ...row,
        inputs: { ...row.inputs, [patchKey(phase.skill, phase.route ?? null, 'business_data_path')]: '../foreign-business/' }
      }, phase, index, opts);
      assert.equal(rejected.schemaValid, false, row.blueprint);
      assert.ok(rejected.schemaErrors.some((error) => error.includes('business_data_path')), row.blueprint);
      assert.equal(rejected.completionOutcome, null, row.blueprint);
      const after = readHookState(true);
      assert.deepEqual(after.skill_dispatches, before.skill_dispatches, row.blueprint);
      assert.deepEqual(after.gate_runs, before.gate_runs, row.blueprint);
      rejectedInputs.push(rejected);
    }
    const record = walkSkillPhase(row, phase, index, opts);
    records.push(record);
    if (record.completionOutcome !== 'passed') continue;

    const after = readWalkState(row);
    if (phase.checkpoint === true) {
      // Checkpointed skill phases close on the operator approval path; the
      // repairs_with and parallelizable close rules never apply to them.
      const gate = getCheckpointGate();
      if (gate === null) {
        record.notes.push('checkpoint completion set no gate');
        record.completionOutcome = 'approval-failed';
      } else {
        assert.equal(gate.status, 'awaiting_user', phase.name);
        assert.equal(readWalkState(row).phase, phase.name, phase.name);
        assert.equal(runAdvance(row, phase.name).status, 'refused', phase.name);
        record.checkpointStopped = true;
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
    } else if (phase.parallelizable === true) {
      // Parallelizable phases close on the manifest rule.
      const manifest = unitManifestPath(row, phase);
      const close = runAdvance(row, phase.name, { manifest });
      record.notes.push('parallel close: ' + close.status + (close.message ? ' — ' + close.message.slice(0, 200) : ''));
      if (close.status !== 'advanced' && close.status !== 'cohort-waiting') record.completionOutcome = 'close-failed';
    } else if (phase.repairs_with !== undefined) {
      // repairs_with gates close on the latest completed gate handoff plus
      // an empty repairs file.
      const gateHandoff = '.spec/orchestrator/handoffs/walk-' + row.blueprint + '-' + phase.name + '.json';
      emptyRepairsFile(row, phase, 'walk-' + row.blueprint + '-' + phase.name);
      const close = runAdvance(row, phase.name, { gateHandoff });
      record.notes.push('gate close: ' + close.status + (close.message ? ' — ' + close.message.slice(0, 200) : ''));
      if (close.status !== 'advanced') record.completionOutcome = 'close-failed';
    } else {
      record.advancedTo = after.phase;
    }
  }

  return { records, rejectedInputs, finalState: readWalkState(row) };
}

// ============================================================================
// Missing declared output refusal demonstration (criterion 2)
// ============================================================================

function probeMissingOutput(row: WalkRowDef, phase: BlueprintPhaseRow, handoffPath: string, handoff: Record<string, unknown>, logRel: string): { completionCode: string; advanceStatus: string } {
  const state = structuredClone(readHookState(true));
  const workspacePath = path.join(rootSpecDir(), 'workspaces', row.workspace, 'orchestrator', 'state.md');
  const workspace = fs.readFileSync(workspacePath);
  const logAbs = path.join(process.cwd(), logRel);
  const log = fs.existsSync(logAbs) ? fs.readFileSync(logAbs) : null;
  fs.rmSync(logAbs, { force: true });
  try {
    const dispatch = seedDispatch(handoffPath, logRel, phase.skill);
    const result = withLeaseLock(null, (held) => completeDispatchResult(dispatch, {
      skillName: phase.skill, argsPath: handoffPath, handoff: handoff as never
    }, held));
    assert.equal(result?.outcome, 'blocked', phase.name);
    assert.equal(result?.outcome === 'blocked' ? result.code : null, 'NO_LOG', phase.name);
    const refusal = runAdvance(row, phase.name);
    assert.equal(refusal.status, 'refused', phase.name);
    return { completionCode: 'NO_LOG', advanceStatus: refusal.status };
  } finally {
    writeHookState(state);
    fs.writeFileSync(workspacePath, workspace);
    if (log !== null) fs.writeFileSync(logAbs, log);
    resetWorkspaceCache();
  }
}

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
  const completionBlocked = result !== null && (result as { outcome: string }).outcome !== 'passed'
    ? ('code' in result ? String((result as { code?: unknown }).code) : result.outcome)
    : null;
  const refusal = runAdvance(row, phase.name);
  return { completionBlocked, advanceRefusal: refusal.message };
}
