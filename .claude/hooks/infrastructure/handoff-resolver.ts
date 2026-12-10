#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import * as yaml from 'js-yaml';
import { loadSubroutineInputs, resolveReceivingManifest, resolveRouteEntries } from './subroutine-registry';
import { activeWorkspace, repoRoot, resolveRepoPathField, specPath } from './paths';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import { validatePathSecurity } from './path-security';
import { formatInvalidSelection, phaseAdmitsSkill, phaseRouteForSkill, readEffectivePhaseSnapshot, parseBlueprintProjectBinding, PROJECT_BINDING_VALUE_PATTERN, type ParsedPhase } from './phase-actor';
import { sameBlueprintIdentity } from './blueprint-resolution';
import { resolveWalkRepairsPhaseMatch } from './handoff-route';
import { getSkillByName, skillLogPath } from './skill-registry';
import { activeApplicableRefs, loadActiveInvariants, releasedBySupersession } from './operator-invariants';
import { escapeRegex } from './enforcement/normalize';
import { getRequiredOutputKeys, validateOutputPaths } from '../validation/validate-handoff-schema';
import type {
  HandoffObject,
  InputManifest,
  ManifestEntry,
  OperatorInvariantDeclaration,
  ResolverField,
  ResolverReport,
  ResolverSource,
  UserOverlay,
  VerificationAction,
  OrchestratorNextStep
} from '../types/contracts';

interface DependencyEntry {
  producer_skill?: string | null;
  output_path_pattern?: string | null;
  format?: string;
  description?: string;
  canonical_paths?: string[];
  shared_business_mode?: string;
  resolver_skip?: boolean;
}

interface DependencyRegistry {
  input_producers?: Record<string, DependencyEntry>;
}

interface PageAssemblyFidelitySource {
  path: string;
  authority: 'canonical';
  surface: 'page';
  page_id: string;
}

interface ChosenVariantResolution {
  candidates: string[];
  existingCandidates: string[];
  dependency?: DependencyEntry;
  confirmed: boolean;
  conflict?: { recorded: string; supplied: string };
}

interface EffectiveBlueprintContext {
  blueprint: string;
  phases: ParsedPhase[];
  activePhase: ParsedPhase | null;
  blueprintBindings: Record<string, string>;
  projectBinding: string | null;
}

export interface ResolverInput {
  skillName: string;
  mode: 'blueprint' | 'direct';
  blueprint?: string;
  phase?: string;
  workspace?: string;
  project?: string;
  boundProject?: string;
  clientSlug?: string;
  scope?: string;
  phaseInputs?: Record<string, unknown>;
  blueprintPhases?: ParsedPhase[];
  blueprintBindings?: Record<string, string>;
  projectBinding?: string | null;
  manifest?: InputManifest | null;
  dependencyRegistry?: DependencyRegistry;
  userOverlay?: UserOverlay;
  existingHandoff?: HandoffObject;
  deltaScope?: HandoffObject['delta'];
  state?: Record<string, unknown>;
  fileExists?: (repoRelativePath: string) => boolean;
  loadInvariants?: (workspace: string) => OperatorInvariantDeclaration[];
}

const OVERLAY_KEYS: Set<string> = new Set([
  'objective',
  'route',
  'inputs',
  'outputs',
  'fidelity_sources',
  'work',
  'options',
  'delta'
]);
const PAGE_ASSEMBLY_SCOPE = 'page-assembly';
const PROJECT_BOUND_KEYS: ReadonlySet<string> = new Set(['project_name', 'project_slug']);

function assertProjectBindingAgrees(key: string, value: unknown, bound: string): void {
  if (value !== bound) {
    throw new Error(`PROJECT_BINDING_CONFLICT: input "${key}" value ${JSON.stringify(value)} does not match bound project "${bound}"`);
  }
}

function assertWorkspaceBindingAgrees(value: unknown, workspace: string): void {
  if (value !== workspace) {
    throw new Error(`WORKSPACE_BINDING_CONFLICT: input "workspace" value ${JSON.stringify(value)} does not match supplied workspace ${JSON.stringify(workspace)}`);
  }
}

function boundProjectValue(input: ResolverInput, blueprintContext: EffectiveBlueprintContext | undefined): string | undefined {
  const bindingKey = input.projectBinding ?? (blueprintContext ? parseBlueprintProjectBinding(blueprintContext.blueprint) : null);
  const bound = bindingKey ? blueprintContext?.blueprintBindings[bindingKey] : undefined;
  return bound !== undefined && bound !== '' ? bound : undefined;
}
const CHOSEN_VARIANT_KEY = 'chosen_variant_path';
const PAGE_ASSEMBLY_FIDELITY_KEY = 'fidelity_sources';
const HOME_PAGE_ID = 'homepage';

function loadYamlFile<T>(filePath: string): T {
  const content = fs.readFileSync(filePath, 'utf8');
  return yaml.load(content) as T;
}

export function loadSkillDependencies(filePath = path.join(repoRoot(), '.claude', 'workflow', 'skill-dependencies.yaml')): DependencyRegistry {
  return loadYamlFile<DependencyRegistry>(filePath);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function hasValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

function requiresVerification(entry: ManifestEntry): boolean {
  return entry.path_class !== 'write-destination' && (entry.type === 'path' || entry.source === 'deliverable');
}

function activeRequiredEntries(manifest: InputManifest | null | undefined, draft: HandoffObject): ManifestEntry[] {
  if (!manifest) return [];

  const entries: ManifestEntry[] = [...(manifest.required || [])];
  const inputs = draft.inputs || {};

  for (const variant of manifest.variants || []) {
    if (!variant.when || !variant.required) continue;
    const matches = Object.entries(variant.when).every(([key, expected]) => {
      const value = inputs[key] !== undefined ? inputs[key] : draft[key];
      return Array.isArray(expected) ? expected.includes(value) : value === expected;
    });
    if (matches) {
      entries.push(...variant.required);
    }
  }

  const seen = new Set<string>();
  return entries.filter(entry => {
    if (seen.has(entry.key)) return false;
    seen.add(entry.key);
    return true;
  });
}

function allManifestEntries(manifest: InputManifest | null | undefined): ManifestEntry[] {
  if (!manifest) return [];
  const entries: ManifestEntry[] = [...(manifest.required || []), ...(manifest.optional || [])];
  for (const variant of manifest.variants || []) {
    entries.push(...(variant.required || []));
  }

  const seen = new Set<string>();
  return entries.filter(entry => {
    if (seen.has(entry.key)) return false;
    seen.add(entry.key);
    return true;
  });
}

function overlayPathError(entry: ManifestEntry, value: unknown): string | null {
  if (entry.type === 'path') {
    return validatePathSecurity(value, entry.key);
  }

  if (entry.type === 'array' && entry.items_type === 'path' && Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const error = validatePathSecurity(value[i], `${entry.key}[${i}]`);
      if (error) return error;
    }
  }

  return null;
}

function repoRelative(value: string): string {
  return value.replace(/^\/+/, '');
}

function defaultFileExists(repoRelativePath: string): boolean {
  return fs.existsSync(resolveRepoPathField(repoRelativePath));
}

function wildcardSegmentMatches(pattern: string, value: string): boolean {
  return new RegExp(`^${pattern.split('*').map((segment) => escapeRegex(segment)).join('.*')}$`).test(value);
}

function expandWildcardSegments(currentDir: string, remainingSegments: string[], matchedSegments: string[]): string[] {
  if (remainingSegments.length === 0) {
    return [`/${matchedSegments.join('/')}`];
  }

  const [segment, ...rest] = remainingSegments;
  if (!segment.includes('*')) {
    const nextDir = path.join(currentDir, segment);
    return fs.existsSync(nextDir) ? expandWildcardSegments(nextDir, rest, [...matchedSegments, segment]) : [];
  }

  if (!fs.existsSync(currentDir)) {
    return [];
  }

  return fs.readdirSync(currentDir, { withFileTypes: true })
    .filter(entry => wildcardSegmentMatches(segment, entry.name))
    .filter(entry => rest.length === 0 || entry.isDirectory())
    .flatMap(entry => expandWildcardSegments(path.join(currentDir, entry.name), rest, [...matchedSegments, entry.name]));
}

function expandWildcardCandidate(candidate: string): string[] {
  const repoRelativeCandidate = repoRelative(candidate);
  if (!repoRelativeCandidate.includes('*')) {
    return [];
  }

  const segments = repoRelativeCandidate.split(/[\\/]+/).filter(segment => segment !== '');
  return expandWildcardSegments(repoRoot(), segments, []);
}

export function interpolatePattern(pattern: string, input: ResolverInput): string {
  const project = input.project;
  const projectSlug = input.boundProject ?? project?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const workspace = input.workspace || 'global';
  const clientSlug = typeof input.clientSlug === 'string' && input.clientSlug.trim() !== '' ? input.clientSlug : '[client_slug]';
  const interpolated = pattern
    .replace(/\[workspace\]/g, workspace)
    .replace(/\[skill\]/g, input.skillName)
    .replace(/\[client_slug\]/g, clientSlug);
  return project === undefined
    ? interpolated
    : interpolated
      .replace(/\[project_slug\]/g, projectSlug as string)
      .replace(/\[project\]/g, project);
}

const STRATEGY_PATH_KEYS: ReadonlySet<string> = new Set(['strategy_output_path', 'strategy_path']);
const STRATEGY_PLACEHOLDER_RE = /\[.+?\]|<.+?>/;
const UNRESOLVED_PROJECT_RE = /\[project(_slug)?\]/;

function strategyClientCandidate(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function resolveEffectiveStrategyClientSlug(context: DraftResolutionContext): string | undefined {
  const handoffClient = strategyClientCandidate(context.draftHandoff.inputs?.['client_slug']);
  const blueprintClient = strategyClientCandidate(context.blueprintBindings['client_slug']);
  const explicitClient = strategyClientCandidate(context.input.clientSlug);
  const handoffDerived = handoffClient ?? blueprintClient;
  if (explicitClient !== undefined && handoffDerived !== undefined && explicitClient !== handoffDerived) {
    throw new Error(`STRATEGY_BINDING_CONFLICT: explicit clientSlug ${JSON.stringify(explicitClient)} does not match handoff client ${JSON.stringify(handoffDerived)}`);
  }
  return handoffDerived ?? explicitClient;
}

function interpolateStrategyPathValue(
  key: string,
  rawValue: string,
  input: ResolverInput,
  clientSlug: string | undefined
): string {
  if (rawValue.includes('[client_slug]') && clientSlug === undefined) {
    throw new Error(`STRATEGY_BINDING_CONFLICT: input "${key}" value ${JSON.stringify(rawValue)} requires client_slug but none was provided`);
  }
  const hasWorkspace = typeof input.workspace === 'string' && input.workspace.trim() !== '';
  if (rawValue.includes('[workspace]') && !hasWorkspace) {
    throw new Error(`STRATEGY_BINDING_CONFLICT: input "${key}" value ${JSON.stringify(rawValue)} requires workspace but none was provided`);
  }
  const interpolated = interpolatePattern(rawValue, { ...input, clientSlug });
  const leftover = interpolated.match(STRATEGY_PLACEHOLDER_RE);
  if (leftover) {
    throw new Error(`STRATEGY_BINDING_CONFLICT: input "${key}" value ${JSON.stringify(rawValue)} contains unresolved placeholder ${JSON.stringify(leftover[0])}`);
  }
  return interpolated;
}

function applyStrategyPathBinding(context: DraftResolutionContext): void {
  let hasStrategyKey = false;
  for (const key of STRATEGY_PATH_KEYS) {
    if (typeof context.draftHandoff.inputs?.[key] === 'string') {
      hasStrategyKey = true;
      break;
    }
  }
  if (!hasStrategyKey) {
    return;
  }
  const clientSlug = resolveEffectiveStrategyClientSlug(context);
  for (const key of STRATEGY_PATH_KEYS) {
    const raw = context.draftHandoff.inputs?.[key];
    if (typeof raw !== 'string') {
      continue;
    }
    if (raw.includes('[') || raw.includes('<')) {
      const interpolated = interpolateStrategyPathValue(key, raw, context.input, clientSlug);
      context.draftHandoff.inputs = { ...(context.draftHandoff.inputs || {}), [key]: interpolated };
      for (const field of context.resolvedFields) {
        if (field.key === key && field.value === raw) {
          field.value = interpolated;
        }
      }
      for (const action of context.verificationActions) {
        if (action.key === key && action.target === raw) {
          action.target = interpolated;
        }
      }
    } else {
      for (const field of context.resolvedFields) {
        if (field.key === key && typeof field.value === 'string' && field.value !== raw && (field.value.includes('[') || field.value.includes('<'))) {
          field.value = raw;
        }
      }
      for (const action of context.verificationActions) {
        if (action.key === key && action.target !== raw && (action.target.includes('[') || action.target.includes('<'))) {
          action.target = raw;
        }
      }
    }
  }
}

function candidatePaths(entry: DependencyEntry | undefined, input: ResolverInput): string[] {
  const candidates: string[] = [];
  for (const candidate of entry?.canonical_paths || []) {
    candidates.push(interpolatePattern(candidate, input));
  }
  if (entry?.output_path_pattern) {
    candidates.push(interpolatePattern(entry.output_path_pattern, input));
  }
  return Array.from(new Set(candidates));
}

function existingCandidatePaths(candidates: string[], input: ResolverInput, fileExists: (repoRelativePath: string) => boolean): string[] {
  const exactCandidates = candidates.filter(candidate => fileExists(repoRelative(candidate)));
  const wildcardCandidates = input.fileExists
    ? []
    : candidates.flatMap(candidate => expandWildcardCandidate(candidate));
  return Array.from(new Set([...exactCandidates, ...wildcardCandidates]));
}

function makePageAssemblyFidelitySource(sourcePath: string): PageAssemblyFidelitySource {
  return {
    path: sourcePath,
    authority: 'canonical',
    surface: 'page',
    page_id: HOME_PAGE_ID
  };
}

function confirmedChosenVariantPath(input: ResolverInput, draftHandoff: HandoffObject): string | undefined {
  const overlayValue = input.userOverlay?.inputs?.[CHOSEN_VARIANT_KEY];
  if (typeof overlayValue === 'string' && overlayValue.trim() !== '') return interpolatePattern(overlayValue, input);

  const handoffValue = draftHandoff.inputs?.[CHOSEN_VARIANT_KEY];
  return typeof handoffValue === 'string' && handoffValue.trim() !== '' ? interpolatePattern(handoffValue, input) : undefined;
}

function recordedSelectedArtifactPath(): string | undefined {
  const statePath = specPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return undefined;
  }
  const frontmatter = extractFrontmatter(fs.readFileSync(statePath, 'utf8'));
  if (frontmatter === null || isFrontmatterError(frontmatter)) {
    return undefined;
  }
  const value = frontmatter.selected_artifact_path;
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function resolveChosenVariant(input: ResolverInput, draftHandoff: HandoffObject, dependencies: Record<string, DependencyEntry>, fileExists: (repoRelativePath: string) => boolean): ChosenVariantResolution {
  const dependency = dependencies[CHOSEN_VARIANT_KEY];
  const confirmedPath = confirmedChosenVariantPath(input, draftHandoff);
  const recordedPath = recordedSelectedArtifactPath();
  const conflict = confirmedPath !== undefined && recordedPath !== undefined && repoRelative(confirmedPath) !== repoRelative(recordedPath)
    ? { recorded: recordedPath, supplied: confirmedPath }
    : undefined;
  const candidates = confirmedPath ? [confirmedPath] : recordedPath ? [recordedPath] : candidatePaths(dependency, input);
  return {
    candidates,
    existingCandidates: conflict ? [conflict.recorded] : existingCandidatePaths(candidates, input, fileExists),
    dependency,
    confirmed: confirmedPath !== undefined,
    conflict
  };
}

interface PageAssemblyFidelityDerivationTarget {
  input: ResolverInput;
  draftHandoff: HandoffObject;
  dependencies: Record<string, DependencyEntry>;
  resolvedFields: ResolverField[];
  ambiguousFields: ResolverField[];
  missingFields: ResolverField[];
  verificationActions: VerificationAction[];
  nextSteps: OrchestratorNextStep[];
  handledInputKeys: Set<string>;
  fileExists: (repoRelativePath: string) => boolean;
}

function applyPageAssemblyFidelityDerivation({
  input,
  draftHandoff,
  dependencies,
  resolvedFields,
  ambiguousFields,
  missingFields,
  verificationActions,
  nextSteps,
  handledInputKeys,
  fileExists
}: PageAssemblyFidelityDerivationTarget): void {
  if (input.scope !== PAGE_ASSEMBLY_SCOPE || draftHandoff.fidelity_sources !== undefined) {
    return;
  }

  const resolution = resolveChosenVariant(input, draftHandoff, dependencies, fileExists);
  if (resolution.conflict) {
    handledInputKeys.add(CHOSEN_VARIANT_KEY);
    if (draftHandoff.inputs) {
      delete draftHandoff.inputs[CHOSEN_VARIANT_KEY];
    }
    ambiguousFields.push(makeField(PAGE_ASSEMBLY_FIDELITY_KEY, 'AMBIGUOUS', 'canonical_path', true, {
      reason: 'chosen_variant_path_conflicts_with_selection',
      candidates: [resolution.conflict.recorded, resolution.conflict.supplied]
    }));
    addNextStep(nextSteps, {
      type: 'ask_user',
      field: CHOSEN_VARIANT_KEY,
      candidates: [resolution.conflict.recorded, resolution.conflict.supplied],
      message: 'Supplied chosen_variant_path ' + resolution.conflict.supplied + ' conflicts with the recorded selection ' + resolution.conflict.recorded + '; confirm the recorded selection or update it'
    });
    return;
  }
  if (resolution.existingCandidates.length === 1) {
    const sourcePath = resolution.existingCandidates[0];
    draftHandoff.inputs = { ...(draftHandoff.inputs || {}), [CHOSEN_VARIANT_KEY]: sourcePath };
    draftHandoff.fidelity_sources = [makePageAssemblyFidelitySource(sourcePath)];
    resolvedFields.push(makeField(PAGE_ASSEMBLY_FIDELITY_KEY, 'RESOLVED', 'canonical_path', true, { value: sourcePath }));
    addVerification(verificationActions, PAGE_ASSEMBLY_FIDELITY_KEY, sourcePath, 'page-assembly canonical mockup must exist before spawn');
    return;
  }

  if (resolution.existingCandidates.length > 1) {
    ambiguousFields.push(makeField(PAGE_ASSEMBLY_FIDELITY_KEY, 'AMBIGUOUS', 'canonical_path', true, {
      reason: resolution.confirmed ? 'chosen_variant_path_multiple_confirmed_candidates' : 'chosen_variant_path_multiple_candidates',
      candidates: resolution.existingCandidates
    }));
    addNextStep(nextSteps, {
      type: 'ask_user',
      field: CHOSEN_VARIANT_KEY,
      candidates: resolution.existingCandidates,
      message: 'Multiple chosen variant candidates found for page-assembly fidelity source'
    });
    return;
  }

  for (const candidate of resolution.candidates) {
    addVerification(verificationActions, PAGE_ASSEMBLY_FIDELITY_KEY, candidate, 'page-assembly canonical mockup candidate must be verified before handoff writing');
  }
  missingFields.push(makeField(PAGE_ASSEMBLY_FIDELITY_KEY, 'MISSING', 'skill_dependencies', true, {
    reason: 'chosen_variant_path_missing',
    producer_skill: resolution.dependency?.producer_skill || null
  }));
  addNextStep(nextSteps, {
    type: resolution.dependency?.producer_skill ? 'producer_skill' : 'ask_user',
    field: CHOSEN_VARIANT_KEY,
    producer_skill: resolution.dependency?.producer_skill || null,
    message: 'Resolve chosen_variant_path before page-assembly fidelity source construction'
  });
}

function makeField(
  key: string,
  status: ResolverField['status'],
  source: ResolverSource,
  verificationRequired: boolean,
  extra: Omit<ResolverField, 'key' | 'status' | 'source' | 'verification_required'> = {}
): ResolverField {
  return {
    key,
    status,
    source,
    verification_required: verificationRequired,
    ...extra
  };
}

function addVerification(actions: VerificationAction[], key: string, target: string, reason: string): void {
  actions.push({
    key,
    action: 'glob',
    target,
    reason
  });
}

function applyPassThroughFields(draft: HandoffObject, overlay: UserOverlay | undefined): void {
  if (!overlay) return;
  if (overlay.objective !== undefined) draft.objective = overlay.objective;
  if (overlay.route !== undefined) draft.route = overlay.route;
  if (overlay.outputs !== undefined) draft.outputs = { ...(draft.outputs || {}), ...overlay.outputs };
  if (overlay.fidelity_sources !== undefined) draft.fidelity_sources = overlay.fidelity_sources;
  if (overlay.work !== undefined) draft.work = overlay.work;
  if (overlay.options !== undefined) draft.options = overlay.options;
  if (overlay.delta !== undefined) draft.delta = overlay.delta;
}

function overlayInputValue(overlay: UserOverlay | undefined, key: string): unknown {
  return overlay?.inputs ? overlay.inputs[key] : undefined;
}

function addNextStep(nextSteps: OrchestratorNextStep[], step: OrchestratorNextStep): void {
  nextSteps.push(step);
}

function addOverlayPathSecurityAmbiguity(
  ambiguousFields: ResolverField[],
  nextSteps: OrchestratorNextStep[],
  entry: ManifestEntry,
  value: unknown,
  verificationRequired: boolean,
  pathError: string
): void {
  ambiguousFields.push(makeField(entry.key, 'AMBIGUOUS', 'user_overlay', verificationRequired, {
    value,
    reason: 'invalid_overlay_path_security'
  }));
  addNextStep(nextSteps, {
    type: 'fix_overlay',
    field: entry.key,
    message: pathError
  });
}

function addOverlayMissingAmbiguity(
  ambiguousFields: ResolverField[],
  verificationActions: VerificationAction[],
  nextSteps: OrchestratorNextStep[],
  entry: ManifestEntry,
  value: string,
  verificationRequired: boolean
): void {
  ambiguousFields.push(makeField(entry.key, 'AMBIGUOUS', 'user_overlay', verificationRequired, {
    value,
    reason: 'invalid_overlay_missing_on_disk'
  }));
  addVerification(verificationActions, entry.key, value, 'user overlay path must exist before spawn');
  addNextStep(nextSteps, {
    type: 'fix_overlay',
    field: entry.key,
    message: `Overlay path for ${entry.key} is valid but missing on disk: ${value}`
  });
}

function deltaExcludedKeys(delta: HandoffObject['delta'] | undefined): Set<string> {
  if (!Array.isArray(delta?.items_excluded)) {
    return new Set<string>();
  }

  return new Set(delta.items_excluded.filter((item): item is string => typeof item === 'string' && item.trim() !== ''));
}

export function validateUserOverlayShape(overlay: unknown): UserOverlay {
  const record = asRecord(overlay);
  for (const key of Object.keys(record)) {
    if (!OVERLAY_KEYS.has(key)) {
      throw new Error(`Unknown overlay top-level key: ${key}`);
    }
  }

  if (record.inputs !== undefined && (typeof record.inputs !== 'object' || record.inputs === null || Array.isArray(record.inputs))) {
    throw new Error('Overlay inputs must be an object when provided');
  }

  if (record.outputs !== undefined && (typeof record.outputs !== 'object' || record.outputs === null || Array.isArray(record.outputs))) {
    throw new Error('Overlay outputs must be an object when provided');
  }

  return record as UserOverlay;
}

// The producer writes inputs.workspace only when the receiver declares it:
// the active required entries of the SKILL.md frontmatter manifest or of any
// resolved route entry's manifest, never the all-variant union (a `workspace`
// declared only in the prep variant must not reach a go_live draft). Active
// variants evaluate against the post-resolution draft, which by then carries
// deploy_action from phase inputs, the existing handoff, the overlay or
// blueprint bindings.
function receiverDeclaresWorkspace(skillName: string, routeEntries: string[], draftHandoff: HandoffObject): boolean {
  const manifests: Array<InputManifest | null | undefined> = [getSkillByName(skillName)?.inputs];
  for (const entry of routeEntries) {
    manifests.push(loadSubroutineInputs(skillName, entry));
  }
  return manifests.some((manifest) =>
    activeRequiredEntries(manifest, draftHandoff).some((entry) => entry.key === 'workspace')
  );
}

// Runs where the final binding agreement sat: after route, overlay and
// required-entry resolution. A value already present (existing handoff,
// overlay, phase inputs or blueprint bindings) must agree with --workspace on
// any receiver; only when the key is absent and the receiver declares it does
// the resolver write it, and only that write earns the cli_arg provenance
// line. A census-declared workspace the pass reported missing before the value
// existed loses exactly that bookkeeping once the write satisfies it.
function applyWorkspaceBinding(context: DraftResolutionContext, routeEntries: string[]): void {
  const workspace = context.input.workspace;
  if (workspace === undefined) {
    return;
  }
  const inputs = context.draftHandoff.inputs || {};
  if (inputs.workspace !== undefined) {
    assertWorkspaceBindingAgrees(inputs.workspace, workspace);
    return;
  }
  if (!receiverDeclaresWorkspace(context.input.skillName, routeEntries, context.draftHandoff)) {
    return;
  }
  context.draftHandoff.inputs = { ...inputs, workspace };
  context.resolvedFields.push(makeField('workspace', 'RESOLVED', 'cli_arg', false, { value: workspace }));
  context.missingFields = context.missingFields.filter((field) => field.key !== 'workspace');
  context.nextSteps = context.nextSteps.filter((step) => step.field !== 'workspace');
}

function resolveDraftBlueprintContext(input: ResolverInput): EffectiveBlueprintContext | undefined {
  if (input.mode !== 'blueprint') {
    return undefined;
  }
  const context = input.blueprintPhases
    ? { blueprint: input.blueprint || '', phases: input.blueprintPhases, activePhase: null, blueprintBindings: input.blueprintBindings ?? {}, projectBinding: null }
    : loadEffectiveBlueprintContext();
  if (context && input.blueprint && !sameBlueprintIdentity(input.blueprint, context.blueprint)) {
    throw new Error(`Handoff blueprint mismatch: requested "${input.blueprint}" but active workspace resolves "${context.blueprint}"`);
  }
  if (context) {
    context.projectBinding = input.projectBinding ?? parseBlueprintProjectBinding(context.blueprint) ?? null;
  }
  return context;
}

function identityValue(value: string | null | undefined): string {
  return value ?? '<omitted>';
}

function phaseIdentityError(
  input: ResolverInput,
  context: EffectiveBlueprintContext,
  targetPhase: ParsedPhase | undefined
): Error {
  return new Error(
    `Handoff phase identity contradiction: blueprint="${context.blueprint}" requested phase="${identityValue(input.phase)}" skill="${input.skillName}" scope="${identityValue(input.scope)}" resolved phase="${identityValue(targetPhase?.name)}" skill="${identityValue(targetPhase?.skill)}" scope="${identityValue(targetPhase?.scope)}"`
  );
}

function resolveExplicitPhaseIdentity(
  input: ResolverInput,
  context: EffectiveBlueprintContext
): ParsedPhase | undefined {
  if (input.phase === undefined || context.phases.length === 0) {
    return undefined;
  }
  const targetPhase = context.phases.find((phase) => phase.name === input.phase);
  const scopeMatches = input.scope === undefined || input.scope === targetPhase?.scope;
  if (!targetPhase || !phaseAdmitsSkill(targetPhase, input.skillName) || !scopeMatches) {
    throw phaseIdentityError(input, context, targetPhase);
  }
  return targetPhase;
}

function resolveDraftIdentity(
  input: ResolverInput,
  context: EffectiveBlueprintContext | undefined
): ResolverInput {
  if (!context) {
    return input;
  }

  const explicitPhase = resolveExplicitPhaseIdentity(input, context);
  if (explicitPhase) {
    return {
      ...input,
      scope: input.scope ?? explicitPhase.scope ?? undefined
    };
  }

  const activePhase = context.activePhase;
  if (!activePhase) {
    return input;
  }
  if (input.scope !== undefined && (input.scope !== activePhase.scope || input.skillName !== activePhase.skill)) {
    throw phaseIdentityError(input, context, activePhase);
  }

  if (input.skillName !== activePhase.skill) {
    return input;
  }

  return {
    ...input,
    phase: input.phase ?? activePhase.name,
    scope: input.scope ?? activePhase.scope ?? undefined
  };
}

function applyDraftBlueprintIdentity(
  handoff: HandoffObject,
  input: ResolverInput,
  context: EffectiveBlueprintContext | undefined
): void {
  const blueprint = context?.blueprint || input.blueprint;
  if (blueprint) {
    handoff.blueprint = blueprint;
  }
}

function effectivePhaseInputs(
  input: ResolverInput,
  blueprintContext: EffectiveBlueprintContext | undefined
): Record<string, unknown> {
  return input.phaseInputs
    || blueprintContext?.phases.find((phase) => phase.name === input.phase)?.inputs
    || {};
}

interface DraftResolutionContext {
  input: ResolverInput;
  fileExists: (repoRelativePath: string) => boolean;
  overlay: UserOverlay | undefined;
  existing: Partial<HandoffObject>;
  phaseInputKeys: Set<string>;
  blueprintBindings: Record<string, string>;
  boundProject: string | undefined;
  dependencies: Record<string, DependencyEntry>;
  draftHandoff: HandoffObject;
  resolvedFields: ResolverField[];
  ambiguousFields: ResolverField[];
  missingFields: ResolverField[];
  verificationActions: VerificationAction[];
  nextSteps: OrchestratorNextStep[];
  manifestEntriesByKey: Map<string, ManifestEntry>;
  handledInputKeys: Set<string>;
  excludedKeys: Set<string>;
}

function createDraftHandoff(
  input: ResolverInput,
  blueprintContext: EffectiveBlueprintContext | undefined
): HandoffObject {
  const existing: Partial<HandoffObject> = input.existingHandoff || {};
  const phaseInputs: Record<string, unknown> = Object.fromEntries(
    Object.entries(effectivePhaseInputs(input, blueprintContext)).map(([key, value]) => [
      key,
      // Strategy path keys keep their raw template so applyStrategyPathBinding
      // enforces its workspace/client_slug-required checks on the bracketed
      // value; every other explicit phase input interpolates here.
      typeof value === 'string' && !STRATEGY_PATH_KEYS.has(key) ? interpolatePattern(value, input) : value
    ])
  );
  const mergedInputs = { ...phaseInputs, ...(existing.inputs || {}) };
  if (input.workspace !== undefined && hasValue(mergedInputs.workspace)) {
    assertWorkspaceBindingAgrees(mergedInputs.workspace, input.workspace);
  }
  const draftHandoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: existing.id || randomUUID(),
    mode: input.mode,
    skill: input.skillName,
    inputs: mergedInputs,
    outputs: existing.outputs ? { ...existing.outputs } : undefined
  };
  applyDraftBlueprintIdentity(draftHandoff, input, blueprintContext);
  if (input.phase) draftHandoff.phase = input.phase;
  if (input.scope) draftHandoff.scope = input.scope;
  applyPassThroughFields(draftHandoff, existing);
  if (input.deltaScope !== undefined) draftHandoff.delta = input.deltaScope;
  applyPassThroughFields(draftHandoff, input.userOverlay);
  return draftHandoff;
}

function applyOperatorInvariantRefs(
  input: ResolverInput,
  draftHandoff: HandoffObject,
  blueprintContext: EffectiveBlueprintContext | undefined
): void {
  const workspace = activeWorkspace();
  if (!workspace) {
    return;
  }
  const declarations = input.loadInvariants ? input.loadInvariants(workspace) : loadActiveInvariants(workspace);
  const phaseOrder = blueprintContext?.phases.map((phase) => phase.name);
  const applicableRefs = activeApplicableRefs(workspace, {
    phase: input.phase,
    skill: input.skillName,
    scope: input.scope,
    phaseOrder
  }, declarations);
  const releasedRefs = new Set(releasedBySupersession(applicableRefs, applicableRefs, declarations));
  const refs = applicableRefs.filter((ref) => !releasedRefs.has(ref));
  if (refs.length > 0) {
    draftHandoff.operator_invariant_refs = refs;
  }
}

function createDraftContext(
  input: ResolverInput,
  draftHandoff: HandoffObject,
  blueprintContext: EffectiveBlueprintContext | undefined
): DraftResolutionContext {
  const manifest = input.manifest || null;
  const overlay = input.userOverlay;
  return {
    input,
    fileExists: input.fileExists || defaultFileExists,
    overlay,
    existing: input.existingHandoff || {},
    phaseInputKeys: new Set(Object.keys(effectivePhaseInputs(input, blueprintContext))),
    blueprintBindings: blueprintContext?.blueprintBindings ?? {},
    boundProject: boundProjectValue(input, blueprintContext),
    dependencies: input.dependencyRegistry?.input_producers || {},
    draftHandoff,
    resolvedFields: [],
    ambiguousFields: [],
    missingFields: [],
    verificationActions: [],
    nextSteps: [],
    manifestEntriesByKey: new Map(allManifestEntries(manifest).map((entry) => [entry.key, entry])),
    handledInputKeys: new Set<string>(),
    excludedKeys: deltaExcludedKeys(draftHandoff.delta)
  };
}

function checkOverlayEntryPath(entry: ManifestEntry, value: unknown, context: DraftResolutionContext): boolean {
  const verificationRequired = requiresVerification(entry);
  const pathError = overlayPathError(entry, value);
  if (pathError) {
    addOverlayPathSecurityAmbiguity(context.ambiguousFields, context.nextSteps, entry, value, verificationRequired, pathError);
    return false;
  }
  if (entry.type === 'path' && entry.path_class !== 'write-destination' && typeof value === 'string' && !context.fileExists(repoRelative(value))) {
    addOverlayMissingAmbiguity(
      context.ambiguousFields,
      context.verificationActions,
      context.nextSteps,
      entry,
      value,
      verificationRequired
    );
    return false;
  }
  if (verificationRequired && typeof value === 'string') {
    addVerification(context.verificationActions, entry.key, value, 'user overlay path-backed input must be verified before spawn');
  }
  return true;
}

function resolveOverlayEntry(entry: ManifestEntry, value: unknown, context: DraftResolutionContext): void {
  const verificationRequired = requiresVerification(entry);
  if (!checkOverlayEntryPath(entry, value, context)) {
    return;
  }
  context.draftHandoff.inputs = { ...(context.draftHandoff.inputs || {}), [entry.key]: value };
  context.resolvedFields.push(makeField(entry.key, 'RESOLVED', 'user_overlay', verificationRequired, { value }));
}

function resolveExcludedOrSkipped(entry: ManifestEntry, context: DraftResolutionContext): boolean {
  const verificationRequired = requiresVerification(entry);
  if (context.excludedKeys.has(entry.key)) {
    context.resolvedFields.push(makeField(entry.key, 'RESOLVED', 'existing_handoff', verificationRequired));
    return true;
  }
  if (context.dependencies[entry.key]?.resolver_skip) {
    context.resolvedFields.push(makeField(entry.key, 'RESOLVED', 'resolver_skip', verificationRequired));
    return true;
  }
  return false;
}

function suppliedChosenVariant(context: DraftResolutionContext, requiredKeys: ReadonlySet<string>): { value: unknown; source: ResolverSource } | undefined {
  const existing: { value: unknown; source: ResolverSource } = { value: context.existing.inputs?.[CHOSEN_VARIANT_KEY], source: 'existing_handoff' };
  const overlay: { value: unknown; source: ResolverSource } = { value: overlayInputValue(context.overlay, CHOSEN_VARIANT_KEY), source: 'user_overlay' };
  const candidates: Array<{ value: unknown; source: ResolverSource }> = [
    ...(requiredKeys.has(CHOSEN_VARIANT_KEY) ? [existing, overlay] : [overlay, existing]),
    ...(requiredKeys.has(CHOSEN_VARIANT_KEY)
      ? [{ value: context.blueprintBindings[CHOSEN_VARIANT_KEY], source: 'blueprint_binding' as ResolverSource }]
      : []),
    { value: context.draftHandoff.inputs?.[CHOSEN_VARIANT_KEY], source: context.phaseInputKeys.has(CHOSEN_VARIANT_KEY) ? 'blueprint_phase' : 'existing_handoff' }
  ];
  return candidates.find((candidate) => hasValue(candidate.value));
}

function refuseConflictingChosenVariant(context: DraftResolutionContext, requiredKeys: ReadonlySet<string>): boolean {
  const supplied = suppliedChosenVariant(context, requiredKeys);
  if (!supplied || typeof supplied.value !== 'string' || supplied.value.trim() === '') {
    return false;
  }
  const recordedPath = recordedSelectedArtifactPath();
  if (recordedPath === undefined) {
    return false;
  }
  if (repoRelative(supplied.value) === repoRelative(recordedPath) || path.basename(supplied.value) === 'final.html') {
    return false;
  }
  if (context.draftHandoff.inputs) {
    delete context.draftHandoff.inputs[CHOSEN_VARIANT_KEY];
  }
  const entry = context.manifestEntriesByKey.get(CHOSEN_VARIANT_KEY);
  context.ambiguousFields.push(makeField(CHOSEN_VARIANT_KEY, 'AMBIGUOUS', supplied.source, entry !== undefined && requiresVerification(entry), {
    reason: 'chosen_variant_path_conflicts_with_selection',
    candidates: [recordedPath, supplied.value]
  }));
  addNextStep(context.nextSteps, {
    type: 'ask_user',
    field: CHOSEN_VARIANT_KEY,
    candidates: [recordedPath, supplied.value],
    message: 'Supplied chosen_variant_path ' + supplied.value + ' conflicts with the recorded selection ' + recordedPath + '; confirm the recorded selection or update it'
  });
  return true;
}

function resolveImmediateEntry(entry: ManifestEntry, context: DraftResolutionContext): boolean {
  const verificationRequired = requiresVerification(entry);
  if (resolveExcludedOrSkipped(entry, context)) {
    return true;
  }
  const bound = context.boundProject;
  if (bound !== undefined && PROJECT_BOUND_KEYS.has(entry.key)) {
    context.draftHandoff.inputs = { ...(context.draftHandoff.inputs || {}), [entry.key]: bound };
    context.resolvedFields.push(makeField(entry.key, 'RESOLVED', 'project_binding', verificationRequired, { value: bound }));
    return true;
  }
  const existingValue = context.existing.inputs?.[entry.key];
  if (hasValue(existingValue)) {
    context.resolvedFields.push(makeField(entry.key, 'RESOLVED', 'existing_handoff', verificationRequired, { value: existingValue }));
    if (verificationRequired && typeof existingValue === 'string') {
      addVerification(context.verificationActions, entry.key, existingValue, 'existing handoff path-backed input must be verified before spawn');
    }
    return true;
  }
  const overlayValue = overlayInputValue(context.overlay, entry.key);
  if (hasValue(overlayValue)) {
    resolveOverlayEntry(entry, overlayValue, context);
    return true;
  }
  const boundValue = context.blueprintBindings[entry.key];
  if (hasValue(boundValue)) {
    context.draftHandoff.inputs = { ...(context.draftHandoff.inputs || {}), [entry.key]: boundValue };
    context.resolvedFields.push(makeField(entry.key, 'RESOLVED', 'blueprint_binding', verificationRequired, { value: boundValue }));
    if (verificationRequired && typeof boundValue === 'string') {
      addVerification(context.verificationActions, entry.key, boundValue, 'blueprint binding path-backed input must be verified before spawn');
    }
    return true;
  }
  const draftValue = context.draftHandoff.inputs?.[entry.key];
  const source: ResolverSource = context.phaseInputKeys.has(entry.key) ? 'blueprint_phase' : 'existing_handoff';
  if (!hasValue(draftValue)) {
    // drafts-not-refused 2a: sources keep their order by filled values above;
    // when no source is filled, a given empty list counts as given.
    const emptySource: ResolverSource | undefined =
      Array.isArray(existingValue) && existingValue.length === 0 ? 'existing_handoff' :
      Array.isArray(overlayValue) && overlayValue.length === 0 ? 'user_overlay' :
      Array.isArray(boundValue) && boundValue.length === 0 ? 'blueprint_binding' :
      Array.isArray(draftValue) && draftValue.length === 0 ? source :
      undefined;
    if (emptySource === undefined) {
      return false;
    }
    context.draftHandoff.inputs = { ...(context.draftHandoff.inputs || {}), [entry.key]: [] };
    context.resolvedFields.push(makeField(entry.key, 'RESOLVED', emptySource, verificationRequired, { value: [] }));
    return true;
  }
  context.resolvedFields.push(makeField(entry.key, 'RESOLVED', source, verificationRequired, { value: draftValue }));
  if (verificationRequired && typeof draftValue === 'string') {
    addVerification(context.verificationActions, entry.key, draftValue, 'existing handoff path-backed input must be verified before spawn');
  }
  return true;
}

function resolveCanonicalCandidate(
  entry: ManifestEntry,
  value: string,
  context: DraftResolutionContext
): void {
  const verificationRequired = requiresVerification(entry);
  context.draftHandoff.inputs = { ...(context.draftHandoff.inputs || {}), [entry.key]: value };
  const dependency = context.dependencies[entry.key];
  const source: ResolverSource = dependency?.shared_business_mode === 'exact' ? 'shared_business' : 'canonical_path';
  context.resolvedFields.push(makeField(entry.key, 'RESOLVED', source, verificationRequired, { value }));
  if (verificationRequired) {
    addVerification(context.verificationActions, entry.key, value, 'canonical path-backed input must be verified before spawn');
  }
}

function resolveDependencyEntry(entry: ManifestEntry, context: DraftResolutionContext): void {
  const dependency = context.dependencies[entry.key];
  const verificationRequired = requiresVerification(entry);
  if (dependency?.shared_business_mode && dependency.shared_business_mode !== 'exact') {
    context.ambiguousFields.push(makeField(entry.key, 'AMBIGUOUS', 'shared_business', verificationRequired, {
      reason: 'no_contract_for_shared_business_candidate'
    }));
    addNextStep(context.nextSteps, {
      type: 'ask_user',
      field: entry.key,
      message: `Shared-business input ${entry.key} has no exact canonical contract`
    });
    return;
  }
  const candidates = candidatePaths(dependency, context.input);
  const existingCandidates = candidates.filter((candidate) => context.fileExists(repoRelative(candidate)));
  if (existingCandidates.length === 1) {
    resolveCanonicalCandidate(entry, existingCandidates[0], context);
    return;
  }
  if (existingCandidates.length > 1) {
    context.ambiguousFields.push(makeField(entry.key, 'AMBIGUOUS', 'canonical_path', verificationRequired, {
      reason: 'multiple_candidates',
      candidates: existingCandidates
    }));
    addNextStep(context.nextSteps, {
      type: 'ask_user',
      field: entry.key,
      candidates: existingCandidates,
      message: `Multiple candidates found for ${entry.key}`
    });
    return;
  }
  candidates.forEach((candidate) => {
    addVerification(context.verificationActions, entry.key, candidate, 'candidate path must be verified before handoff writing');
  });
  context.missingFields.push(makeField(entry.key, 'MISSING', 'skill_manifest', verificationRequired, {
    producer_skill: dependency?.producer_skill || null
  }));
  addNextStep(context.nextSteps, {
    type: dependency?.producer_skill ? 'producer_skill' : 'ask_user',
    field: entry.key,
    producer_skill: dependency?.producer_skill || null,
    message: `Resolve required input ${entry.key}`
  });
}

function reportUnresolvedProjectInput(context: DraftResolutionContext, key: string, value: string, source: ResolverSource, verificationRequired: boolean): void {
  const placeholder = value.match(UNRESOLVED_PROJECT_RE)![0];
  context.ambiguousFields.push(makeField(key, 'AMBIGUOUS', source, verificationRequired, {
    reason: 'unresolved_project_placeholder',
    value,
    candidates: [placeholder]
  }));
  addNextStep(context.nextSteps, {
    type: 'ask_user',
    field: key,
    message: `Input ${key} still contains ${placeholder}: supply the project through --project, a blueprint project binding, or the existing handoff inputs.project_name`
  });
}

function applyUnresolvedProjectReporting(context: DraftResolutionContext): void {
  const demotedKeys = new Set<string>();
  for (const field of context.resolvedFields) {
    if (typeof field.value === 'string' && UNRESOLVED_PROJECT_RE.test(field.value)) {
      demotedKeys.add(field.key);
      reportUnresolvedProjectInput(context, field.key, field.value, field.source, field.verification_required);
    }
  }
  for (const [key, value] of Object.entries(context.draftHandoff.inputs || {})) {
    if (!demotedKeys.has(key) && typeof value === 'string' && UNRESOLVED_PROJECT_RE.test(value)) {
      demotedKeys.add(key);
      const entry = context.manifestEntriesByKey.get(key);
      reportUnresolvedProjectInput(context, key, value, 'skill_manifest', entry !== undefined && requiresVerification(entry));
    }
  }
  if (demotedKeys.size > 0) {
    context.resolvedFields = context.resolvedFields.filter((field) => !demotedKeys.has(field.key));
    for (const key of demotedKeys) {
      if (context.draftHandoff.inputs) {
        delete context.draftHandoff.inputs[key];
      }
    }
    context.verificationActions = context.verificationActions.filter(
      (action) => !(demotedKeys.has(action.key) && UNRESOLVED_PROJECT_RE.test(action.target))
    );
  }
}

function resolveRequiredEntries(entries: ManifestEntry[], context: DraftResolutionContext): void {
  for (const entry of entries) {
    if (context.handledInputKeys.has(entry.key)) {
      continue;
    }
    context.handledInputKeys.add(entry.key);
    if (!resolveImmediateEntry(entry, context)) {
      resolveDependencyEntry(entry, context);
    }
  }
}

function applyRemainingOverlayInputs(context: DraftResolutionContext): void {
  for (const [key, value] of Object.entries(context.overlay?.inputs || {})) {
    if (context.handledInputKeys.has(key)) {
      continue;
    }
    const entry = context.manifestEntriesByKey.get(key);
    if (entry && !checkOverlayEntryPath(entry, value, context)) {
      continue;
    }
    context.draftHandoff.inputs = { ...(context.draftHandoff.inputs || {}), [key]: value };
  }
}

function resolverReport(context: DraftResolutionContext): ResolverReport {
  const status = context.ambiguousFields.length > 0
    ? 'AMBIGUOUS'
    : context.missingFields.length > 0 ? 'MISSING' : 'RESOLVED';
  return {
    status,
    draft_handoff: context.draftHandoff,
    resolved_fields: context.resolvedFields,
    ambiguous_fields: context.ambiguousFields,
    missing_fields: context.missingFields,
    verification_actions: context.verificationActions,
    orchestrator_next_steps: context.nextSteps
  };
}

// Walk-gate carry (#816): a direct-mode draft naming no phase whose (skill,
// route) matches the unique repairs_with phase earlier than the current slot
// carries that phase's identity. phaseInputs {} is truthy, so
// effectivePhaseInputs merges nothing: walk handoffs keep their drafted inputs
// (development-render-verify's page_mockups_path never enters one). A
// current-or-later match leaves the draft direct; no match does the same.
function deriveWalkRepairsIdentity(input: ResolverInput): ResolverInput {
  const read = readEffectivePhaseSnapshot();
  const match = resolveWalkRepairsPhaseMatch({
    skill: input.skillName,
    route: input.userOverlay?.route ?? input.existingHandoff?.route
  }, read);
  if (match.status === 'none' || read.kind === 'missing-state') {
    return input;
  }
  return {
    ...input,
    mode: 'blueprint',
    blueprint: read.resolution.status === 'resolved' ? read.resolution.blueprint : input.blueprint,
    phase: match.phase.name,
    scope: match.phase.scope ?? undefined,
    phaseInputs: {}
  };
}

export function draft(input: ResolverInput): ResolverReport {
  const blueprintContext = resolveDraftBlueprintContext(input);
  const resolvedInput = resolveDraftIdentity(
    input.mode === 'direct' && input.phase === undefined ? deriveWalkRepairsIdentity(input) : input,
    blueprintContext
  );
  const bound = boundProjectValue(resolvedInput, blueprintContext);
  if (bound !== undefined && !PROJECT_BINDING_VALUE_PATTERN.test(bound)) {
    throw new Error(`PROJECT_BINDING_CONFLICT: bound project value ${JSON.stringify(bound)} does not match the required slug pattern`);
  }
  if (bound !== undefined && hasValue(resolvedInput.project)) {
    assertProjectBindingAgrees('project', resolvedInput.project, bound);
  }
  if (bound !== undefined) {
    const phaseInputs = effectivePhaseInputs(resolvedInput, blueprintContext);
    for (const key of PROJECT_BOUND_KEYS) {
      for (const candidate of [
        resolvedInput.existingHandoff?.inputs?.[key],
        resolvedInput.userOverlay?.inputs?.[key],
        phaseInputs[key],
        blueprintContext?.blueprintBindings[key]
      ]) {
        if (hasValue(candidate)) {
          assertProjectBindingAgrees(key, candidate, bound);
        }
      }
    }
  }
  const existingProjectName = typeof resolvedInput.existingHandoff?.inputs?.project_name === 'string'
    && resolvedInput.existingHandoff.inputs.project_name.trim() !== ''
    ? resolvedInput.existingHandoff.inputs.project_name
    : undefined;
  const effectiveProject = bound ?? resolvedInput.project ?? existingProjectName;
  const projectInput = { ...resolvedInput, project: effectiveProject, boundProject: bound ?? resolvedInput.boundProject };
  const draftHandoff = createDraftHandoff(projectInput, blueprintContext);
  const parsedPhase = blueprintContext?.phases.find((phase) => phase.name === projectInput.phase);
  const { route: draftRoute, entries: draftRouteEntries } = resolveRouteEntries(
    projectInput.skillName,
    parsedPhase ?? null,
    typeof draftHandoff.route === 'string' && draftHandoff.route !== ''
      ? draftHandoff.route
      : undefined
  );
  // The draft's required keys come from the same receiving manifest admission
  // selects (subroutine-registry.ts). ResolverInput.manifest stays an override.
  const receiving = resolveReceivingManifest(projectInput.skillName, draftRoute);
  const draftInput = projectInput.manifest === undefined && receiving.kind === 'manifest'
    ? { ...projectInput, manifest: receiving.manifest }
    : projectInput;
  // The phase route belongs to the phase's own skill alone: a repairs_with
  // batch skill drafting the gate phase copies no route from it.
  const draftPhaseRoute = parsedPhase === undefined ? undefined : phaseRouteForSkill(parsedPhase, projectInput.skillName);
  if (draftHandoff.route === undefined && draftPhaseRoute !== undefined) {
    draftHandoff.route = draftPhaseRoute;
  }
  applyOperatorInvariantRefs(draftInput, draftHandoff, blueprintContext);
  const context = createDraftContext(draftInput, draftHandoff, blueprintContext);
  const manifest = draftInput.manifest || null;
  const requiredEntries = activeRequiredEntries(manifest, context.overlay?.inputs
    ? { ...draftHandoff, inputs: { ...(draftHandoff.inputs || {}), ...context.overlay.inputs } }
    : draftHandoff);
  applyPageAssemblyFidelityDerivation({
    input: draftInput,
    draftHandoff,
    dependencies: context.dependencies,
    resolvedFields: context.resolvedFields,
    ambiguousFields: context.ambiguousFields,
    missingFields: context.missingFields,
    verificationActions: context.verificationActions,
    nextSteps: context.nextSteps,
    handledInputKeys: context.handledInputKeys,
    fileExists: context.fileExists
  });

  if (refuseConflictingChosenVariant(context, new Set(requiredEntries.map((entry) => entry.key)))) {
    context.handledInputKeys.add(CHOSEN_VARIANT_KEY);
  }

  resolveRequiredEntries(requiredEntries, context);

  applyRemainingOverlayInputs(context);
  applyWorkspaceBinding(context, draftRouteEntries);
  applyStrategyPathBinding(context);
  applyUnresolvedProjectReporting(context);
  const overlayErrors: string[] = [];
  validateOutputPaths(draftHandoff, overlayErrors, []);
  if (overlayErrors.length) {
    throw new Error(overlayErrors[0]);
  }
  // The resolver owns the canonical log path: fill it when the overlay left it
  // undefined and the registry can serve one. A caller-supplied path stays.
  if (draftHandoff.outputs?.log_path === undefined) {
    const builtLogPath = skillLogPath(draftHandoff.skill as string, activeWorkspace(), draftHandoff.id);
    if (builtLogPath !== null) {
      if (draftHandoff.outputs === undefined) draftHandoff.outputs = {};
      draftHandoff.outputs.log_path = builtLogPath;
    }
  }
  const requiredOutputKeys = getRequiredOutputKeys(draftHandoff);
  for (const outputKey of requiredOutputKeys) {
    const shortKey = outputKey === 'outputs.log_path' ? 'log_path' : 'deliverable_dir';
    if (!draftHandoff.outputs?.[shortKey]) {
      context.missingFields.push(makeField(outputKey, 'MISSING', 'handoff_contract', false));
      addNextStep(context.nextSteps, {
        type: 'provide_output',
        field: outputKey,
        message: `Supply ${outputKey} via --existing-handoff or --overlay per invoke-contract Step 5; the destination need not exist yet. Ask the user only when no authorized destination exists.`
      });
    }
  }
  return resolverReport(context);
}

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function loadEffectiveBlueprintContext(): EffectiveBlueprintContext | undefined {
  const phaseRead = readEffectivePhaseSnapshot();
  const phaseResolution = phaseRead.resolution;
  if (phaseResolution.status === 'invalid-selection') {
    throw new Error(formatInvalidSelection(phaseResolution));
  }
  if (phaseRead.kind === 'missing-state' || phaseResolution.status !== 'resolved') {
    return undefined;
  }
  const activePhase = phaseRead.snapshot.currentPhaseIndex === null
    ? null
    : phaseResolution.phases[phaseRead.snapshot.currentPhaseIndex] ?? null;
  return {
    blueprint: phaseResolution.blueprint,
    phases: phaseResolution.phases,
    activePhase: activePhase && (!phaseRead.snapshot.phase || phaseRead.snapshot.phase === activePhase.name)
      ? activePhase
      : null,
    blueprintBindings: phaseRead.snapshot.blueprintBindings,
    projectBinding: null
  };
}

function parseCliArgs(args: string[]): ResolverInput {
  if (args[0] !== 'draft' || !args[1]) {
    throw new Error('Usage: handoff-resolver.ts draft <skill-name> --mode <blueprint|direct> [--blueprint <name>] [--phase <name>] [--scope <name>] [--workspace <name>] [--project <name>] [--overlay <json-file>] [--existing-handoff <json-file>] [--delta-scope <json-file>] [--state <json-file>]');
  }

  const skillName = args[1];
  const values: Record<string, string> = {};
  for (let i = 2; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected argument: ${arg}`);
    }
    const key = arg.slice(2);
    const next = args[i + 1];
    if (!next || next.startsWith('--')) {
      throw new Error(`Missing value for --${key}`);
    }
    if (key === 'subroutines' || key === 'subroutine') {
      throw new Error('--subroutines is removed; the blueprint phase route selects subroutines');
    }
    values[key] = next;
    i++;
  }

  const mode = values.mode;
  if (mode !== 'blueprint' && mode !== 'direct') {
    throw new Error('--mode must be blueprint or direct');
  }

  const overlayPath = typeof values.overlay === 'string' ? values.overlay : undefined;
  const existingPath = typeof values['existing-handoff'] === 'string' ? values['existing-handoff'] : undefined;
  const blueprint = typeof values.blueprint === 'string' ? values.blueprint : undefined;
  const phase = typeof values.phase === 'string' ? values.phase : undefined;
  return {
    skillName,
    mode,
    blueprint,
    phase,
    scope: typeof values.scope === 'string' ? values.scope : undefined,
    workspace: typeof values.workspace === 'string' ? values.workspace : undefined,
    project: typeof values.project === 'string' ? values.project : undefined,
    dependencyRegistry: loadSkillDependencies(),
    userOverlay: overlayPath ? validateUserOverlayShape(readJsonFile<unknown>(overlayPath)) : undefined,
    existingHandoff: existingPath ? readJsonFile<HandoffObject>(existingPath) : undefined,
    deltaScope: typeof values['delta-scope'] === 'string' ? readJsonFile<HandoffObject['delta']>(values['delta-scope']) : undefined,
    state: typeof values.state === 'string' ? readJsonFile<Record<string, unknown>>(values.state) : undefined
  };
}

function main(): void {
  try {
    const input = parseCliArgs(process.argv.slice(2));
    const report = draft(input);
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
