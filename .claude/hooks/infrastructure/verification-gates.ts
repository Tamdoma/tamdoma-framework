/**
 * VERIFICATION GATES (shared executor)
 *
 * Gate execution lives here, outside every hook path: the completer in
 * skill-completion.ts consumes attempt-bound GateRun records read-only.
 * Callers (the run-verification-gates runner, recheck-completion and
 * effort-evidence-reconcile) resolve a GateAttempt identity and call
 * executeVerificationGates; each finished gate records its GateRun
 * immediately so a killed run resumes on the unrecorded remainder.
 * resolveGateApplicability is shared with the consume: file-level failures
 * (parse, binding conflict, route errors) return {ok:false, gateId,
 * detail} — the executor's caller prints and exits writing no run, the
 * consume derives the same gate failure it always did.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { load as loadYaml } from 'js-yaml';
import { normalizeRepoRelative, resolveDeclaredArtifact, resolveInRepo, resolveRepoPathField } from './paths';
import { emit } from './hook-logger';
import { getSkillByName } from './skill-registry';
import type { SkillInfo } from './skill-registry';
import { resolveHandoffPhaseDetailed } from './handoff-route';
import { phaseRouteForSkill } from './phase-actor';
import { assertGateAttempt, recordGateRun } from './hook-state-tracking';
import type { GateRunWork } from './hook-state-tracking';
import { readPublishedBuildRecord } from './published-build';
import { loadDeclaredArgTypes } from './subroutine-registry';
import { treeHashSync } from '../../skills/_shared/libraries/tree-hash';
import { canonicalJson, gateInputRevision, gateRunCurrent, gateSourceTreeRevision, readResidueFreshness } from './residue-triage';
import { readHookState } from './hook-state-core';
import type { GateAttempt, GateInput, SignalOrigin, SkillDispatch, TriageBindings, TriageBuildBinding } from './hook-state-core';
import type { ParsedHandoff } from '../types';

export { gateRunCurrent };

// Untyped require: unit-outcomes sits under skills/_shared/scripts, outside
// the hooks tsconfig's checked set; a static import would pull that module's
// pending type errors into this program. Same precedent as
// validate-handoff-schema.ts and context-delivery.ts.
const { requestIdFor, isUnitDispatch } = require('../../skills/_shared/scripts/unit-outcomes') as {
  requestIdFor: (manifest: { blueprint?: unknown; output_dir?: unknown; units?: unknown }) => string;
  isUnitDispatch: (handoff: Record<string, unknown> | null | undefined) => boolean;
};

// The completing dispatch's signal-origin context, kept structurally
// compatible with skill-completion's SignalOriginContext without importing
// the posttool module.
export interface GateExecutionOrigin {
  origin: SignalOrigin | null;
  isRetired?: () => boolean;
}

// Handoff unit ids, mirroring advance-phase handoffUnitIds (work.items,
// top-level unit_id, inputs.unit_id fallbacks).
function handoffUnitIdsLocal(handoff: ParsedHandoff | null): string[] {
  if (handoff === null) return [];
  const work = handoff.work;
  if (work && typeof work === 'object' && !Array.isArray(work)) {
    const items = (work as Record<string, unknown>).items;
    if (Array.isArray(items)) {
      const ids = items.flatMap((item): string[] => {
        const unitId = item && typeof item === 'object'
          ? (item as Record<string, unknown>).unit_id
          : undefined;
        return typeof unitId === 'string' && unitId !== '' ? [unitId] : [];
      });
      if (ids.length > 0) return ids;
    }
  }
  if (typeof handoff.unit_id === 'string' && handoff.unit_id !== '') return [handoff.unit_id];
  const inputUnit = handoff.inputs?.unit_id;
  return typeof inputUnit === 'string' && inputUnit !== '' ? [inputUnit] : [];
}

// Minimal outcome-store read: unit artifact keys plus request existence.
// Unlike readOutcomes this skips the full currency computation, which the
// disposition recheck (not the recorder) owns.
function readOutcomeUnits(manifestDir: string): Record<string, { units: Record<string, { artifact_revision?: Record<string, string>; attempt_id: string; input_revision: string }> }> | null {
  try {
    const file = path.join(manifestDir, 'unit-outcomes.json');
    if (!fs.existsSync(file)) return null;
    const store = JSON.parse(fs.readFileSync(file, 'utf8')) as { requests?: unknown };
    if (store === null || typeof store !== 'object' || !('requests' in store)) return null;
    return (store as { requests: Record<string, { units: Record<string, { artifact_revision?: Record<string, string>; attempt_id: string; input_revision: string }> }> }).requests;
  } catch {
    return null;
  }
}

// Declared unit artifact paths from the outcomes store (authoritative keys)
// plus the handoff's own item outputs, per unit. Best-effort: unreadable
// stores contribute nothing.
function unitArtifactPaths(handoff: ParsedHandoff | null): Map<string, string[]> {
  const out = new Map<string, string[]>();
  if (handoff === null) return out;
  const units = handoffUnitIdsLocal(handoff);
  const manifestPath = typeof handoff.inputs?.manifest_path === 'string' ? handoff.inputs.manifest_path : null;
  if (manifestPath !== null && isUnitDispatch(handoff)) {
    const requests = readOutcomeUnits(path.dirname(resolveRepoPathField(manifestPath)));
    if (requests !== null) {
      for (const request of Object.values(requests)) {
        for (const unitId of units) {
          const revision = request.units[unitId]?.artifact_revision;
          if (revision !== undefined) {
            out.set(unitId, [...(out.get(unitId) ?? []), ...Object.keys(revision)]);
          }
        }
      }
    }
  }
  const work = handoff.work;
  const items = work && typeof work === 'object' && !Array.isArray(work)
    ? (work as Record<string, unknown>).items
    : undefined;
  if (Array.isArray(items)) {
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      if (typeof record.unit_id !== 'string' || record.unit_id === '') continue;
      const extra = [record.output_path, record.path].filter((value): value is string => typeof value === 'string' && value !== '');
      if (extra.length > 0) out.set(record.unit_id, [...(out.get(record.unit_id) ?? []), ...extra]);
    }
  }
  return out;
}

function hashArtifacts(paths: string[]): Record<string, string> {
  const hashed: Record<string, string> = {};
  for (const declared of [...new Set(paths)].sort()) {
    try {
      const abs = resolveDeclaredArtifact(declared);
      if (abs !== '' && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
        hashed[declared] = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
      }
    } catch {
      // Unreadable artifact: omitted, never trusted.
    }
  }
  return hashed;
}

// Shared record-time context for triage problems and gate runs: dispatch
// linkage plus artifact/request/attempt bindings. Identity (problem ids,
// finding keys) never depends on these bindings.
export interface ProblemRecordContext {
  dispatchKey: string | null;
  units: string[];
  artifacts: Record<string, string>;
  perUnitArtifacts: Map<string, Record<string, string>>;
  // state.md phase_entered_at the runs under this context execute under.
  enteredAt: number | null;
  manifest?: { path: string; sha: string };
  attempt?: { path: string | null; id: string; inputs_sha: string };
  evaluator?: { manifest_path: string; request_id: string; unit_revisions: Record<string, { attempt_id: string; input_revision: string }> };
}

// The published build behind handoff project_path, resolved through the
// builder's own record: the revision the dist-inspecting gates executed on.
function resolveRunBuild(handoff: ParsedHandoff | null): TriageBuildBinding | undefined {
  const projectPath = typeof handoff?.inputs?.project_path === 'string' && handoff.inputs.project_path !== ''
    ? handoff.inputs.project_path
    : null;
  if (projectPath === null) return undefined;
  try {
    const record = readPublishedBuildRecord(projectPath);
    const root = typeof record?.built_root === 'string' && record.built_root !== '' ? record.built_root : null;
    if (root === null) return undefined;
    return {
      project_path: projectPath,
      root,
      tree_sha: treeHashSync(resolveRepoPathField(root), []),
      build_id: typeof record?.build_id === 'string' ? record.build_id : '',
      built_at: typeof record?.built_at === 'string' || typeof record?.built_at === 'number' ? String(record.built_at) : ''
    };
  } catch {
    return undefined;
  }
}

export function problemRecordContext(handoff: ParsedHandoff | null, handoffPath: string | null, dispatchKey: string | null): ProblemRecordContext {
  const units = handoffUnitIdsLocal(handoff);
  const perUnit = unitArtifactPaths(handoff);
  const perUnitArtifacts = new Map<string, Record<string, string>>();
  for (const [unitId, paths] of perUnit) perUnitArtifacts.set(unitId, hashArtifacts(paths));
  const artifacts: Record<string, string> = {};
  for (const hashed of perUnitArtifacts.values()) Object.assign(artifacts, hashed);
  const ctx: ProblemRecordContext = { dispatchKey, units, artifacts, perUnitArtifacts, enteredAt: readResidueFreshness().phaseEnteredAt };
  const manifestPath = typeof handoff?.inputs?.manifest_path === 'string' ? handoff.inputs.manifest_path : null;
  if (manifestPath !== null) {
    try {
      const abs = resolveRepoPathField(manifestPath);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
        ctx.manifest = { path: normalizeRepoRelative(manifestPath), sha: crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex') };
        if (isUnitDispatch(handoff)) {
          const manifest = loadYaml(fs.readFileSync(abs, 'utf8')) as { blueprint?: unknown; output_dir?: unknown; units?: unknown };
          const requestId = requestIdFor(manifest);
          const requests = readOutcomeUnits(path.dirname(abs));
          if (requests?.[requestId] !== undefined) {
            ctx.evaluator = {
              manifest_path: normalizeRepoRelative(manifestPath),
              request_id: requestId,
              unit_revisions: Object.fromEntries(Object.entries(requests[requestId].units).map(([unitId, unit]) =>
                [unitId, { attempt_id: unit.attempt_id, input_revision: unit.input_revision }]))
            };
          }
        }
      }
    } catch {
      // Unreadable manifest or store: attempt bindings still apply.
    }
  }
  if (handoff !== null) {
    ctx.attempt = {
      path: handoffPath === null ? null : normalizeRepoRelative(handoffPath),
      id: typeof handoff.id === 'string' ? handoff.id : '',
      inputs_sha: crypto.createHash('sha256').update(canonicalJson(handoff.inputs ?? null)).digest('hex')
    };
  }
  return ctx;
}

export function bindingsFor(ctx: ProblemRecordContext | null, artifacts: Record<string, string>, opts?: { unitIds?: string[]; build?: TriageBuildBinding }): TriageBindings | undefined {
  if (ctx === null) return undefined;
  const evaluator = ctx.evaluator !== undefined && opts?.unitIds !== undefined && opts.unitIds.length > 0
    ? { ...ctx.evaluator, unit_ids: opts.unitIds, unit_revisions: Object.fromEntries(Object.entries(ctx.evaluator.unit_revisions).filter(([unitId]) => opts.unitIds!.includes(unitId))) }
    : undefined;
  const build = opts?.build;
  if (ctx.attempt === undefined && ctx.manifest === undefined && evaluator === undefined && build === undefined && Object.keys(artifacts).length === 0) return undefined;
  const bindings: TriageBindings = { artifacts };
  if (ctx.manifest !== undefined) bindings.manifest = ctx.manifest;
  if (ctx.attempt !== undefined) bindings.attempt = ctx.attempt;
  if (evaluator !== undefined) bindings.evaluator = evaluator;
  if (build !== undefined) bindings.build = build;
  return bindings;
}

/**
 * Per-run cache for lazy gate-arg bindings: project_path resolves once, and
 * the published build record behind ${dist_root} is read at most once.
 */
interface GateArgBinding {
  handoff: ParsedHandoff | null;
  openedAt: number | null;
  types: Map<string, string | undefined>;
  projectPath?: GateArgResolution;
  distRoot?: GateArgResolution;
}

type GateArgResolution =
  | { ok: true; value: string }
  | { ok: false; code: 'GATE_INPUT_UNBOUND'; key: string; reason: string }
  | { ok: false; code: 'GATE_DIST_ROOT_FOREIGN_BUILD'; key: 'dist_root'; detail: string };

/**
 * Bind one key against the skill's declarations: undeclared and untyped keys
 * fail, a path-typed key resolves once to an absolute repo path, every other
 * type passes the carried string through unchanged.
 */
function bindDeclaredKey(key: string, binding: GateArgBinding): GateArgResolution {
  if (!binding.types.has(key)) {
    return { ok: false, code: 'GATE_INPUT_UNBOUND', key, reason: 'is undeclared' };
  }
  const type = binding.types.get(key);
  if (type === undefined) {
    return { ok: false, code: 'GATE_INPUT_UNBOUND', key, reason: 'is untyped' };
  }
  const outputs = binding.handoff?.outputs as Record<string, unknown> | undefined;
  const carried = binding.handoff?.inputs?.[key];
  const value = typeof carried === 'string' && carried !== ''
    ? carried
    : outputs?.[key];
  if (typeof value !== 'string' || value === '') {
    return { ok: false, code: 'GATE_INPUT_UNBOUND', key, reason: 'has no bound value' };
  }
  return { ok: true, value: type === 'path' ? resolveRepoPathField(value) : value };
}

function resolveGateProjectPath(binding: GateArgBinding): GateArgResolution {
  if (!binding.projectPath) {
    binding.projectPath = bindDeclaredKey('project_path', binding);
  }
  return binding.projectPath;
}

// ${dist_root} binds only the build record this dispatch published for the
// resolved project path; a handoff-carried dist_root input never substitutes.
function resolveGateDistRoot(binding: GateArgBinding): GateArgResolution {
  if (!binding.distRoot) {
    binding.distRoot = resolveGateDistRootUncached(binding);
  }
  return binding.distRoot;
}

function resolveGateDistRootUncached(binding: GateArgBinding): GateArgResolution {
  const projectPath = resolveGateProjectPath(binding);
  if (!projectPath.ok) return projectPath;

  const foreign = (reason: string): GateArgResolution => ({
    ok: false,
    code: 'GATE_DIST_ROOT_FOREIGN_BUILD',
    key: 'dist_root',
    detail: 'project ' + projectPath.value + ' ' + reason + ' (opened_at ' + (binding.openedAt ?? 'none') + ')'
  });

  if (binding.openedAt === null) {
    return foreign('cannot bind dist_root: no dispatch opened_at window');
  }
  const record = readPublishedBuildRecord(projectPath.value);
  if (record === null) {
    return foreign('has no .build-published.json record. The build-origin integration writes it when a build finishes; install kit/README.md "Existing-site canonical repair" step 3 if missing, then rebuild');
  }
  const builtAt = typeof record.built_at === 'number' && Number.isFinite(record.built_at)
    ? record.built_at
    : typeof record.built_at === 'string'
      ? Date.parse(record.built_at)
      : Number.NaN;
  if (!Number.isFinite(builtAt)) {
    return foreign('record has no numeric built_at');
  }
  if (builtAt < binding.openedAt) {
    return foreign('record built_at ' + builtAt + ' predates dispatch');
  }
  if (typeof record.built_root !== 'string' || record.built_root === '') {
    return foreign('record has no built_root');
  }
  return { ok: true, value: record.built_root };
}

/**
 * Bind every ${key} placeholder in one arg. Unbound keys and empty bindings
 * fail the gate before launch; the empty-string drop of unresolved args is
 * gone, so a launchable args list is fully resolved by construction.
 */
function resolveGateArg(template: string, binding: GateArgBinding): GateArgResolution {
  let failure: Exclude<GateArgResolution, { ok: true }> | null = null;
  const value = template.replace(/\$\{(\w+)\}/g, (_: string, key: string): string => {
    if (failure) return '';
    let result: GateArgResolution;
    if (key === 'dist_root') {
      result = resolveGateDistRoot(binding);
    } else {
      result = bindDeclaredKey(key, binding);
    }
    if (!result.ok) {
      failure = result;
      return '';
    }
    return result.value;
  });
  if (failure) return failure;
  return { ok: true, value };
}

/**
 * Resolve the route this completion dispatched on, mirroring buildContext's
 * resolveRouteName: a blueprint handoff must resolve its phase (unresolvable
 * phase means unresolvable route even when handoff.route is set), a resolved
 * phase with no route on a routed skill is unresolved, then a non-empty
 * handoff.route wins over the phase route. No blueprint: handoff.route or
 * unresolved.
 */
export function resolveDispatchRoute(
  handoff: ParsedHandoff | null,
  skillName: string,
  skill: SkillInfo
): { route: string; reason?: undefined } | { route: null; reason: string } {
  if (handoff?.blueprint) {
    const resolution = resolveHandoffPhaseDetailed(handoff, skillName || handoff.skill);
    if (resolution.status !== 'resolved') {
      return { route: null, reason: resolution.reason };
    }
    const phaseRoute = phaseRouteForSkill(resolution.phase, skillName || handoff.skill || '');
    if (phaseRoute === undefined && !skill.batch && skill.routes && Object.keys(skill.routes).length > 0) {
      return {
        route: null,
        reason: 'phase ' + resolution.phase.name + ' in blueprint ' + handoff.blueprint + ' declares no route; add route: to the phase'
      };
    }
    const override = typeof handoff.route === 'string' ? handoff.route.trim() : '';
    if (override !== '') {
      return { route: override };
    }
    if (typeof phaseRoute === 'string') {
      return { route: phaseRoute };
    }
    return { route: null, reason: 'phase ' + resolution.phase.name + ' resolved no route' };
  }
  const directRoute = typeof handoff?.route === 'string' ? handoff.route.trim() : '';
  if (directRoute !== '') {
    return { route: directRoute };
  }
  return { route: null, reason: 'handoff carries no blueprint or route' };
}

// Shared gate applicability: the executor and the skip-unknown recorder read
// the same binding match. dispatchRoute null matches nothing route-bound;
// callers that cannot resolve a route treat route-bound gates as unknown
// rather than skipped.
export function gateBindingMatches(gate: Record<string, unknown>, currentPhase: string, dispatchRoute: { route: string } | null): boolean {
  if (Array.isArray(gate.routes)) {
    return dispatchRoute !== null && gate.routes.includes(dispatchRoute.route);
  }
  if (Array.isArray(gate.phases)) {
    return gate.phases.includes(currentPhase) || gate.phases.includes('*');
  }
  if (typeof gate.phase === 'string') {
    return gate.phase === currentPhase || gate.phase === '*';
  }
  return true;
}

export type GateApplicability =
  | { ok: true; gates: Record<string, unknown>[]; dispatchRoute: { route: string } | null }
  | { ok: false; gateId: string; detail: string };

/**
 * The file-level half of the old runVerificationGates: read and parse the
 * skill's verification-gates.json and validate every routes-bound gate's
 * bindings against the skill's declared routes, resolving the dispatch
 * route once when any exist. Errors return {ok:false, gateId, detail} —
 * the messages are the finding outputs the consume derives verbatim.
 */
export function resolveGateApplicability(
  skill: SkillInfo,
  skillName: string,
  handoff: ParsedHandoff | null,
  phase: string
): GateApplicability {
  const skillDir = path.dirname(skill.path);
  const gatesFile = path.join(skillDir, 'verification-gates.json');
  if (!fs.existsSync(gatesFile)) {
    return { ok: true, gates: [], dispatchRoute: null };
  }

  let gatesConfig: unknown;
  try {
    gatesConfig = JSON.parse(fs.readFileSync(gatesFile, 'utf8'));
  } catch (parseError) {
    emit('WARN', 'verification-gate-parse-error', `Could not parse ${gatesFile}`, { skill: skillName });
    return { ok: false, gateId: 'parse-error', detail: `Failed to parse verification-gates.json: ${(parseError as Error).message}` };
  }

  const gates = Array.isArray((gatesConfig as { gates?: unknown }).gates)
    ? (gatesConfig as { gates: Array<Record<string, unknown>> }).gates
    : [];

  // Bind every launchable gate's routes: list against the skill's declared
  // routes before any matching or launch; undeclared names and malformed
  // bindings fail closed with nothing launched. The dispatch route resolves
  // once, only when the file carries a routes-bound gate, since blueprint
  // resolution reads orchestrator state.
  const routeBoundGates = gates.filter((gate) => gate.enabled !== false && gate.blocking === true && gate.routes !== undefined);
  for (const gate of routeBoundGates) {
    const routeGateId = typeof gate.id === 'string' ? gate.id : 'unknown';
    if (!Array.isArray(gate.routes) || gate.phases !== undefined || gate.phase !== undefined) {
      return {
        ok: false,
        gateId: routeGateId,
        detail: 'GATE_BINDING_CONFLICT: gate "' + routeGateId + '" declares a malformed binding; a gate carries exactly one binding key: routes, or the legacy phases/phase'
      };
    }
    for (const routeName of gate.routes) {
      const declared = skill.routes !== null && Object.prototype.hasOwnProperty.call(skill.routes, routeName);
      if (!declared) {
        return {
          ok: false,
          gateId: routeGateId,
          detail: 'GATE_ROUTE_UNDECLARED: gate "' + routeGateId + '" binds route "' + String(routeName) + '" which is not a key of ' + skillName + ' routes:'
        };
      }
    }
  }

  let dispatchRoute: { route: string } | null = null;
  if (routeBoundGates.length > 0) {
    const resolved = resolveDispatchRoute(handoff, skillName, skill);
    if (resolved.route === null) {
      const named = routeBoundGates.map((g) => (typeof g.id === 'string' ? g.id : 'unknown')).join(', ');
      return {
        ok: false,
        gateId: routeBoundGates.length === 1 && typeof routeBoundGates[0].id === 'string' ? routeBoundGates[0].id : 'route-unresolved',
        detail: 'GATE_ROUTE_UNRESOLVED: skill ' + skillName + ' gates [' + named + '] are route-bound and the completion resolved no route: ' + resolved.reason
      };
    }
    dispatchRoute = resolved;
  }
  // A declared artifact names a file; one resolving to an existing directory
  // is a config error. Entries a placeholder leaves unresolvable (a consume
  // binding has no opened_at, so ${dist_root} and scalar args can fail) are
  // skipped here and bind or error at run time as before.
  const artifactBinding: GateArgBinding = { handoff, openedAt: null, types: loadDeclaredArgTypes(skillDir) };
  for (const gate of gates) {
    if (gate.enabled === false || gate.blocking !== true) continue;
    const artifactTemplates: string[] = Array.isArray(gate.artifacts)
      ? (gate.artifacts as unknown[]).filter((entry): entry is string => typeof entry === 'string')
      : [];
    for (const template of artifactTemplates) {
      const resolved = resolveGateArg(template, artifactBinding);
      if (!resolved.ok) continue;
      const absolute = resolveRepoPathField(resolved.value);
      if (fs.existsSync(absolute) && fs.statSync(absolute).isDirectory()) {
        return {
          ok: false,
          gateId: typeof gate.id === 'string' ? gate.id : 'unknown',
          detail: 'GATE_ARTIFACT_NOT_FILE: gate "' + String(gate.id) + '" declares artifact "' + template + '" that resolves to a directory'
        };
      }
    }
  }
  return { ok: true, gates, dispatchRoute };
}

// Bind the run's inputs: file paths only. A resolved arg landing on a
// directory carries no claim worth hashing — completion and sibling writes
// under it would void the run — so directories are skipped (D). Declared
// artifacts are already refused as config errors when they resolve to one.
function gateInputs(gate: Record<string, unknown>, skillName: string, skillDir: string, binding: GateArgBinding, window: string): GateInput[] {
  const rawArgs: string[] = Array.isArray(gate.args) ? gate.args as string[] : [];
  const evidence: { path?: string } | undefined = gate.evidence as { path?: string } | undefined;
  const explicit: string[] = Array.isArray(gate.artifacts) ? gate.artifacts as string[] : [];
  const templates: string[] = [...rawArgs.filter((arg: string): boolean => arg.startsWith('${')
    && [...arg.matchAll(/\$\{(\w+)\}/g)].some((match: RegExpMatchArray): boolean => binding.types.get(match[1]) === 'path')),
    ...(gate.type === 'evidence' ? [evidence?.path ?? binding.handoff?.outputs?.log_path ?? ''] : []), ...explicit];
  const resolvePaths = (values: string[]): string[] => values.flatMap((template: string): string[] => {
    if (template === '') return [];
    const result: GateArgResolution = resolveGateArg(template, binding);
    return result.ok ? [resolveRepoPathField(result.value)] : [];
  });
  const paths: string[] = [...resolvePaths(templates), path.join(skillDir, 'verification-gates.json'),
    ...(typeof gate.script === 'string' ? [path.join(skillDir, gate.script)] : []),
    ...(window !== '' ? [resolveRepoPathField(window)] : [])];
  const inputs = [...new Set(paths)]
    .filter((inputPath: string): boolean => !(fs.existsSync(inputPath) && fs.statSync(inputPath).isDirectory()))
    .map((inputPath: string): GateInput => ({ path: inputPath, excludes: [], revision: gateInputRevision(inputPath) }));
  // This verifier scans src/data itself. Keep its result bound to that tree,
  // including an absent tree, without hashing the whole project directory.
  if (skillName.toLowerCase() === 'dev-build-astro' && gate.id === 'metadata-boundary') {
    const project = resolveGateProjectPath(binding);
    if (project.ok) {
      const dataPath = path.join(project.value, 'src/data');
      inputs.push({ path: dataPath, excludes: [], revision: gateSourceTreeRevision(dataPath) });
    }
  }
  return inputs;
}

/**
 * Execute every applicable enabled blocking gate under one attempt
 * identity, recording each gate's GateRun immediately after it finishes so
 * a killed executor resumes on the unrecorded remainder. A gate already
 * holding a current passed record bound to this attempt is skipped. Per-gate
 * failures record {kind:'failed', output} runs; a script gate's zero exit
 * records {kind:'passed'}. File-level applicability errors return an
 * error string and write no run; an executor-level failure returns the
 * error after the runs already recorded.
 */
export function executeVerificationGates(input: {
  skillName: string;
  handoff: ParsedHandoff | null;
  phase: string;
  attempt: GateAttempt;
  dispatch?: SkillDispatch;
  origin?: GateExecutionOrigin;
}): { ran: string[]; error: string | null } {
  const ran: string[] = [];
  const skill = getSkillByName(input.skillName);
  if (skill === null) {
    return { ran, error: 'unknown skill ' + input.skillName };
  }
  const applicability = resolveGateApplicability(skill, input.skillName, input.handoff, input.phase);
  if (!applicability.ok) {
    return { ran, error: applicability.detail };
  }
  try {
    const skillDir = path.dirname(skill.path);
    const dispatch: SkillDispatch | undefined = input.dispatch ?? readHookState(true).skill_dispatches?.[input.attempt.window_key];
    const expectedClaim: number | null | undefined = dispatch === undefined ? undefined : dispatch.claimed_at ?? null;
    const problemCtx = problemRecordContext(input.handoff, input.attempt.window_key, null);
    const runWork = (outcome: { kind: 'passed' } | { kind: 'failed'; output: string }): GateRunWork => ({
      entered_at: problemCtx.enteredAt,
      unit_ids: problemCtx.units.length > 0 ? [...problemCtx.units].sort() : null,
      outcome,
      expected_claim: expectedClaim
    });
    // Dist-tree hashing runs at most once per execution, and only when a
    // gate actually inspects the published build.
    let cachedBuild: TriageBuildBinding | undefined;
    let buildResolved = false;
    const gateBuild = (usesDist: boolean): TriageBuildBinding | undefined => {
      if (!usesDist) return undefined;
      if (!buildResolved) {
        buildResolved = true;
        cachedBuild = resolveRunBuild(input.handoff);
      }
      return cachedBuild;
    };
    const gateArgBinding: GateArgBinding = { handoff: input.handoff, openedAt: input.attempt.opened_at, types: loadDeclaredArgTypes(skillDir) };
    let error: string | null = null;

    for (const gate of applicability.gates) {
      if (gate.enabled === false) continue;
      if (gate.blocking !== true) continue;
      const gateType = typeof gate.type === 'string' ? gate.type : 'script';

      if (!gateBindingMatches(gate, input.phase, applicability.dispatchRoute)) continue;

      if (expectedClaim !== undefined) assertGateAttempt(readHookState(true), input.attempt, expectedClaim);

      const gateId = typeof gate.id === 'string' ? gate.id : null;
      if (gateId !== null
        && Object.values(readHookState(true).gate_runs ?? {}).some((run) =>
          run.skill.toLowerCase() === input.skillName.toLowerCase()
          && run.gateId === gateId && run.phase === input.phase
          && run.outcome?.kind === 'passed'
          && gateRunCurrent(run, input.attempt))) {
        continue;
      }
      if (gateId !== null) ran.push(gateId);

      const inputs: GateInput[] = gateInputs(gate, input.skillName, skillDir, gateArgBinding, input.attempt.window_key);
      const recordRun = (id: string, outcome: { kind: 'passed' } | { kind: 'failed'; output: string }, build?: TriageBuildBinding): void => {
        recordGateRun(input.skillName, id, input.phase, Date.now(), problemCtx.artifacts, build, { ...runWork(outcome), inputs }, input.attempt);
      };

      const recordGateFailure = (output: string, build?: TriageBuildBinding): void => {
        if (gateId === null) {
          error = output;
          return;
        }
        recordRun(gateId, { kind: 'failed', output }, build);
      };
      const recordGatePassed = (build?: TriageBuildBinding): void => {
        if (gateId !== null) recordRun(gateId, { kind: 'passed' }, build);
      };

      if (gateType !== 'script' && gateType !== 'evidence') {
        emit(
          'WARN',
          'verification-gate-invalid-type',
          `Gate "${String(gate.id || 'unknown')}" has unsupported type "${gateType}"`,
          { gateId: gate.id, skill: input.skillName, gateType }
        );
        recordGateFailure(`Unsupported gate type "${gateType}" in verification-gates.json`);
        continue;
      }

      if (gateType === 'evidence') {
        const evidence = typeof gate.evidence === 'object' && gate.evidence !== null
          ? gate.evidence as Record<string, unknown>
          : {};
        const mustContain = Array.isArray(evidence.mustContain)
          ? evidence.mustContain.filter((value): value is string => typeof value === 'string')
          : [];
        const mustNotContain = Array.isArray(evidence.mustNotContain)
          ? evidence.mustNotContain.filter((value): value is string => typeof value === 'string')
          : [];
        const mustMatch = Array.isArray(evidence.mustMatch)
          ? evidence.mustMatch.filter((value): value is string => typeof value === 'string')
          : [];
        const evidenceUsesDist = typeof evidence.path === 'string' && evidence.path.includes('${dist_root}');
        const evidenceBuild = gateBuild(evidenceUsesDist);
        let sourcePathRaw: string | undefined;
        if (typeof evidence.path === 'string') {
          const bound = resolveGateArg(evidence.path, gateArgBinding);
          if (!bound.ok) {
            emit(
              'WARN',
              'verification-gate-evidence-unbound-path',
              'Evidence gate "' + String(gate.id || 'unknown') + '" evidence.path failed binding',
              { gateId: gate.id, skill: input.skillName }
            );
            recordGateFailure(
              bound.code === 'GATE_DIST_ROOT_FOREIGN_BUILD'
                ? bound.code + ': evidence gate "' + String(gate.id || 'unknown') + '" ' + bound.detail
                : 'GATE_INPUT_UNBOUND: evidence gate "' + String(gate.id || 'unknown') + '" evidence.path placeholder "' + bound.key + '" ' + bound.reason
            );
            continue;
          }
          sourcePathRaw = bound.value;
        } else {
          sourcePathRaw = input.handoff?.outputs?.log_path;
        }

        if (!sourcePathRaw) {
          emit(
            'WARN',
            'verification-gate-evidence-missing-path',
            `Evidence gate "${String(gate.id || 'unknown')}" has no source path`,
            { gateId: gate.id, skill: input.skillName }
          );
          recordGateFailure(`Evidence gate "${String(gate.id || 'unknown')}" missing evidence.path and no handoff.outputs.log_path available`);
          continue;
        }

        const sourcePath = resolveRepoPathField(sourcePathRaw);
        if (!fs.existsSync(sourcePath)) {
          emit(
            'WARN',
            'verification-gate-evidence-file-missing',
            `Evidence file not found for gate "${String(gate.id || 'unknown')}"`,
            { gateId: gate.id, skill: input.skillName, sourcePath }
          );
          recordGateFailure(`Evidence file not found: ${sourcePath}`);
          continue;
        }

        let evidenceContent = '';
        try {
          evidenceContent = fs.readFileSync(sourcePath, 'utf8');
        } catch (readError) {
          emit(
            'WARN',
            'verification-gate-evidence-read-error',
            `Could not read evidence file for gate "${String(gate.id || 'unknown')}"`,
            { gateId: gate.id, skill: input.skillName }
          );
          recordGateFailure(`Could not read evidence file: ${(readError as Error).message}`);
          continue;
        }

        const violations: string[] = [];
        for (const needle of mustContain) {
          if (!evidenceContent.includes(needle)) {
            violations.push(`missing required evidence token: ${needle}`);
          }
        }
        for (const needle of mustNotContain) {
          if (evidenceContent.includes(needle)) {
            violations.push(`forbidden evidence token present: ${needle}`);
          }
        }
        for (const pattern of mustMatch) {
          try {
            const regex = new RegExp(pattern, 'm');
            if (!regex.test(evidenceContent)) {
              violations.push(`missing required evidence regex: ${pattern}`);
            }
          } catch {
            violations.push(`invalid regex in mustMatch: ${pattern}`);
          }
        }

        if (violations.length > 0) {
          const output = `Evidence gate "${String(gate.id || 'unknown')}" failed:\n- ${violations.join('\n- ')}`;
          emit(
            'WARN',
            'verification-gate-evidence-fail',
            `Evidence gate "${String(gate.id || 'unknown')}" FAILED for ${input.skillName}.`,
            { gateId: gate.id, skill: input.skillName, output }
          );
          recordGateFailure(output, evidenceBuild);
          continue;
        }

        recordGatePassed(evidenceBuild);
        if (gateId !== null) {
          emit('INFO', 'verification-gate-pass', `Gate "${gateId}" passed`, {
            gateId,
            skill: input.skillName
          });
        }
        continue;
      }

      const scriptPath = path.join(skillDir, typeof gate.script === 'string' ? gate.script : '');
      if (!fs.existsSync(scriptPath)) {
        emit('WARN', 'verification-gate-missing', `Gate script not found: ${String(gate.script || '')}`, {
          gateId: gate.id
        });
        recordGateFailure(`Gate script not found: ${scriptPath}`);
        continue;
      }

      const rawArgs = Array.isArray(gate.args)
        ? gate.args.filter((value): value is string => typeof value === 'string')
        : [];
      const argsBuild = gateBuild(rawArgs.some((arg) => arg.includes('${dist_root}')));
      const resolvedArgs: string[] = [];
      let argFailure: { index: number; bound: Exclude<GateArgResolution, { ok: true }> } | null = null;
      for (let argIndex = 0; argIndex < rawArgs.length; argIndex += 1) {
        const bound = resolveGateArg(rawArgs[argIndex], gateArgBinding);
        if (!bound.ok) {
          argFailure = { index: argIndex, bound };
          break;
        }
        resolvedArgs.push(bound.value);
      }
      if (argFailure !== null) {
        const failure = argFailure;
        recordGateFailure(
          failure.bound.code === 'GATE_DIST_ROOT_FOREIGN_BUILD'
            ? failure.bound.code + ': gate "' + String(gate.id || 'unknown') + '" ' + failure.bound.detail
            : 'GATE_INPUT_UNBOUND: gate "' + String(gate.id || 'unknown') + '" arg ' + failure.index + ' placeholder "' + failure.bound.key + '" ' + failure.bound.reason
        );
        continue;
      }
      const timeout = typeof gate.timeout_ms === 'number' ? gate.timeout_ms : 30000;
      const result = spawnSync(process.execPath, [scriptPath, ...resolvedArgs], {
        timeout,
        stdio: 'pipe',
        cwd: resolveInRepo('.'),
        shell: false
      });

      if (result.status !== 0) {
        const timeoutLine = result.error && (result.error as NodeJS.ErrnoException).code === 'ETIMEDOUT'
          ? '\nGate "' + String(gate.id || 'unknown') + '" killed at its timeout_ms of ' + String(timeout)
          : '';
        const output = (result.stderr?.toString() || '') + (result.stdout?.toString() || '') + timeoutLine;
        emit('WARN', 'verification-gate-fail', `Gate "${String(gate.id || 'unknown')}" FAILED for ${input.skillName}. Fix issues before proceeding.`, {
          gateId: gate.id,
          skill: input.skillName,
          output
        });
        recordGateFailure(output, argsBuild);
        continue;
      }

      recordGatePassed(argsBuild);
      if (gateId !== null) {
        emit('INFO', 'verification-gate-pass', `Gate "${gateId}" passed`, {
          gateId,
          skill: input.skillName
        });
      }
    }

    return { ran, error };
  } catch (executeError) {
    emit(
      'WARN',
      'verification-gate-error',
      `Verification gate executor error: ${(executeError as Error).message}`,
      { skill: input.skillName }
    );
    return { ran, error: `Verification gate executor error: ${(executeError as Error).message}` };
  }
}
