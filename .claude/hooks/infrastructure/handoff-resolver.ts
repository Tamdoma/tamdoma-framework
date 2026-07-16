#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { getSkillInputs } from './skill-registry';
import { loadSubroutineInputs } from './subroutine-registry';
import { activeWorkspace, repoRoot, resolveInRepo } from './paths';
import { validateOutputPathPolicy, validatePathSecurity } from './path-security';
import { formatInvalidSelection, readEffectivePhases, type ParsedPhase } from './phase-actor';
import { activeApplicableRefs, loadActiveInvariants, releasedBySupersession } from './operator-invariants';
import { escapeRegex } from './enforcement/normalize';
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
}

interface EffectiveBlueprintContext {
  blueprint: string;
  phases: ParsedPhase[];
}

function blueprintNamesMatch(requested: string, resolved: string): boolean {
  return requested === resolved || (!requested.includes('/') && resolved.endsWith(`/${requested}`));
}

export interface ResolverInput {
  skillName: string;
  mode: 'blueprint' | 'direct';
  blueprint?: string;
  phase?: string;
  workspace?: string;
  project?: string;
  scope?: string;
  subroutines?: string[];
  phaseInputs?: Record<string, unknown>;
  blueprintPhases?: ParsedPhase[];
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
  'inputs',
  'outputs',
  'libraries',
  'fidelity_sources',
  'work',
  'options',
  'delta'
]);
const PAGE_ASSEMBLY_SCOPE = 'page-assembly';
const CHOSEN_VARIANT_KEY = 'chosen_variant_path';
const PAGE_ASSEMBLY_FIDELITY_KEY = 'fidelity_sources';
const HOME_PAGE_ID = 'homepage';
const HTML_ARTIFACT_FIDELITY_LIBRARY = '../_shared/libraries/html-artifact-fidelity.md';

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
  return entry.type === 'path' || entry.source === 'deliverable';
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

function outputOverlayError(outputs: HandoffObject['outputs']): string | null {
  if (!outputs) return null;
  const outputPaths: Array<{ key: string; value: string | undefined }> = [
    { key: 'log_path', value: outputs.log_path },
    { key: 'deliverable_path', value: outputs.deliverable_path },
    { key: 'deliverable_dir', value: outputs.deliverable_dir }
  ];

  for (const { key, value } of outputPaths) {
    if (!value) continue;
    const securityError = validatePathSecurity(value, `outputs.${key}`);
    if (securityError) return securityError;
    const policyError = validateOutputPathPolicy(value, `outputs.${key}`);
    if (policyError) return policyError;
  }

  return null;
}

function repoRelative(value: string): string {
  return value.replace(/^\/+/, '');
}

function defaultFileExists(repoRelativePath: string): boolean {
  return fs.existsSync(resolveInRepo(repoRelativePath));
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

function interpolatePattern(pattern: string, input: ResolverInput): string {
  const project = input.project || input.scope || input.blueprint || 'project';
  const projectSlug = project.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const workspace = input.workspace || 'global';
  return pattern
    .replace(/\[workspace\]/g, workspace)
    .replace(/\[project_slug\]/g, projectSlug)
    .replace(/\[project\]/g, project)
    .replace(/\[skill\]/g, input.skillName);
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

function addHtmlArtifactFidelityLibrary(libraries: HandoffObject['libraries']): HandoffObject['libraries'] {
  const forceLoad = Array.isArray(libraries?.force_load)
    ? libraries.force_load.filter((entry): entry is string => typeof entry === 'string')
    : [];
  return {
    ...(libraries || {}),
    force_load: Array.from(new Set([...forceLoad, HTML_ARTIFACT_FIDELITY_LIBRARY]))
  };
}

function confirmedChosenVariantPath(input: ResolverInput, draftHandoff: HandoffObject): string | undefined {
  const overlayValue = input.userOverlay?.inputs?.[CHOSEN_VARIANT_KEY];
  if (typeof overlayValue === 'string' && overlayValue.trim() !== '') return interpolatePattern(overlayValue, input);

  const handoffValue = draftHandoff.inputs?.[CHOSEN_VARIANT_KEY];
  return typeof handoffValue === 'string' && handoffValue.trim() !== '' ? interpolatePattern(handoffValue, input) : undefined;
}

function resolveChosenVariant(input: ResolverInput, draftHandoff: HandoffObject, dependencies: Record<string, DependencyEntry>, fileExists: (repoRelativePath: string) => boolean): ChosenVariantResolution {
  const dependency = dependencies[CHOSEN_VARIANT_KEY];
  const confirmedPath = confirmedChosenVariantPath(input, draftHandoff);
  const candidates = confirmedPath ? [confirmedPath] : candidatePaths(dependency, input);
  return {
    candidates,
    existingCandidates: existingCandidatePaths(candidates, input, fileExists),
    dependency,
    confirmed: confirmedPath !== undefined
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
  fileExists
}: PageAssemblyFidelityDerivationTarget): void {
  if (input.scope !== PAGE_ASSEMBLY_SCOPE || draftHandoff.fidelity_sources !== undefined) {
    return;
  }

  const resolution = resolveChosenVariant(input, draftHandoff, dependencies, fileExists);
  if (resolution.existingCandidates.length === 1) {
    const sourcePath = resolution.existingCandidates[0];
    draftHandoff.inputs = { ...(draftHandoff.inputs || {}), [CHOSEN_VARIANT_KEY]: sourcePath };
    draftHandoff.fidelity_sources = [makePageAssemblyFidelitySource(sourcePath)];
    draftHandoff.libraries = addHtmlArtifactFidelityLibrary(draftHandoff.libraries);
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
  if (overlay.outputs !== undefined) draft.outputs = { ...(draft.outputs || {}), ...overlay.outputs };
  if (overlay.libraries !== undefined) draft.libraries = overlay.libraries;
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

function resolveDraftBlueprintContext(input: ResolverInput): EffectiveBlueprintContext | undefined {
  if (input.mode !== 'blueprint') {
    return undefined;
  }
  const context = input.blueprintPhases
    ? { blueprint: input.blueprint || '', phases: input.blueprintPhases }
    : loadEffectiveBlueprintContext();
  if (context && input.blueprint && !blueprintNamesMatch(input.blueprint, context.blueprint)) {
    throw new Error(`Handoff blueprint mismatch: requested "${input.blueprint}" but active workspace resolves "${context.blueprint}"`);
  }
  return context;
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

export function draft(input: ResolverInput): ResolverReport {
  const fileExists = input.fileExists || defaultFileExists;
  const overlay = input.userOverlay;
  const existing = input.existingHandoff || {};
  const blueprintContext = resolveDraftBlueprintContext(input);
  const blueprintPhases = blueprintContext?.phases;
  const phaseInputs = input.phaseInputs || blueprintPhases?.find((phase) => phase.name === input.phase)?.inputs || {};
  const phaseInputKeys = new Set(Object.keys(phaseInputs));
  const dependencies = input.dependencyRegistry?.input_producers || {};
  const draftHandoff: HandoffObject = {
    $schema: 'handoff-v1',
    mode: input.mode,
    skill: input.skillName,
    inputs: { ...phaseInputs, ...(existing.inputs || {}) },
    outputs: existing.outputs ? { ...existing.outputs } : undefined
  };

  applyDraftBlueprintIdentity(draftHandoff, input, blueprintContext);
  if (input.phase) draftHandoff.phase = input.phase;
  const selectedSubroutines = input.subroutines || [];
  if (selectedSubroutines.length > 0) {
    draftHandoff.subroutines = selectedSubroutines;
  }
  if (existing.objective !== undefined) draftHandoff.objective = existing.objective;
  if (existing.libraries !== undefined) draftHandoff.libraries = existing.libraries;
  if (existing.fidelity_sources !== undefined) draftHandoff.fidelity_sources = existing.fidelity_sources;
  if (existing.work !== undefined) draftHandoff.work = existing.work;
  if (existing.options !== undefined) draftHandoff.options = existing.options;
  if (existing.delta !== undefined) draftHandoff.delta = existing.delta;
  if (input.deltaScope !== undefined) draftHandoff.delta = input.deltaScope;

  applyPassThroughFields(draftHandoff, overlay);
  const workspace = activeWorkspace();
  if (workspace) {
    const declarations = input.loadInvariants ? input.loadInvariants(workspace) : loadActiveInvariants(workspace);
    const phaseOrder = blueprintPhases?.map((phase) => phase.name);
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

  const resolvedFields: ResolverField[] = [];
  const ambiguousFields: ResolverField[] = [];
  const missingFields: ResolverField[] = [];
  const verificationActions: VerificationAction[] = [];
  const nextSteps: OrchestratorNextStep[] = [];
  const manifest = input.manifest || null;
  const requiredEntries = activeRequiredEntries(manifest, overlay?.inputs
    ? { ...draftHandoff, inputs: { ...(draftHandoff.inputs || {}), ...overlay.inputs } }
    : draftHandoff);
  const manifestEntriesByKey = new Map(allManifestEntries(manifest).map(entry => [entry.key, entry]));
  const handledInputKeys = new Set<string>();
  const excludedKeys = deltaExcludedKeys(draftHandoff.delta);

  applyPageAssemblyFidelityDerivation({
    input,
    draftHandoff,
    dependencies,
    resolvedFields,
    ambiguousFields,
    missingFields,
    verificationActions,
    nextSteps,
    fileExists
  });

  for (const entry of requiredEntries) {
    handledInputKeys.add(entry.key);
    const dependency = dependencies[entry.key];
    const verificationRequired = requiresVerification(entry);

    if (excludedKeys.has(entry.key)) {
      resolvedFields.push(makeField(entry.key, 'RESOLVED', 'existing_handoff', verificationRequired));
      continue;
    }

    if (dependency?.resolver_skip) {
      resolvedFields.push(makeField(entry.key, 'RESOLVED', 'resolver_skip', verificationRequired));
      continue;
    }

    const overlaidValue = overlayInputValue(overlay, entry.key);
    const existingInputValue = existing.inputs?.[entry.key];
    const draftValue = draftHandoff.inputs?.[entry.key];
    if (hasValue(existingInputValue)) {
      resolvedFields.push(makeField(entry.key, 'RESOLVED', 'existing_handoff', verificationRequired, { value: existingInputValue }));
      if (verificationRequired && typeof existingInputValue === 'string') {
        addVerification(verificationActions, entry.key, existingInputValue, 'existing handoff path-backed input must be verified before spawn');
      }
      continue;
    }

    if (hasValue(overlaidValue)) {
      const pathError = overlayPathError(entry, overlaidValue);
      if (pathError) {
        addOverlayPathSecurityAmbiguity(ambiguousFields, nextSteps, entry, overlaidValue, verificationRequired, pathError);
        continue;
      }

      if (entry.type === 'path' && typeof overlaidValue === 'string' && !fileExists(repoRelative(overlaidValue))) {
        addOverlayMissingAmbiguity(ambiguousFields, verificationActions, nextSteps, entry, overlaidValue, verificationRequired);
        continue;
      }

      draftHandoff.inputs = { ...(draftHandoff.inputs || {}), [entry.key]: overlaidValue };
      resolvedFields.push(makeField(entry.key, 'RESOLVED', 'user_overlay', verificationRequired, { value: overlaidValue }));
      if (verificationRequired && typeof overlaidValue === 'string') {
        addVerification(verificationActions, entry.key, overlaidValue, 'user overlay path-backed input must be verified before spawn');
      }
      continue;
    }

    if (hasValue(draftValue)) {
      const source: ResolverSource = phaseInputKeys.has(entry.key) ? 'blueprint_phase' : 'existing_handoff';
      resolvedFields.push(makeField(entry.key, 'RESOLVED', source, verificationRequired, { value: draftValue }));
      if (verificationRequired && typeof draftValue === 'string') {
        addVerification(verificationActions, entry.key, draftValue, 'existing handoff path-backed input must be verified before spawn');
      }
      continue;
    }

    if (dependency?.shared_business_mode && dependency.shared_business_mode !== 'exact') {
      ambiguousFields.push(makeField(entry.key, 'AMBIGUOUS', 'shared_business', verificationRequired, {
        reason: 'no_contract_for_shared_business_candidate'
      }));
      addNextStep(nextSteps, {
        type: 'ask_user',
        field: entry.key,
        message: `Shared-business input ${entry.key} has no exact canonical contract`
      });
      continue;
    }

    const candidates = candidatePaths(dependency, input);
    const existingCandidates = candidates.filter(candidate => fileExists(repoRelative(candidate)));
    if (existingCandidates.length === 1) {
      const value = existingCandidates[0];
      draftHandoff.inputs = { ...(draftHandoff.inputs || {}), [entry.key]: value };
      const source: ResolverSource = dependency?.shared_business_mode === 'exact' ? 'shared_business' : 'canonical_path';
      resolvedFields.push(makeField(entry.key, 'RESOLVED', source, verificationRequired, { value }));
      if (verificationRequired) {
        addVerification(verificationActions, entry.key, value, 'canonical path-backed input must be verified before spawn');
      }
      continue;
    }

    if (existingCandidates.length > 1) {
      ambiguousFields.push(makeField(entry.key, 'AMBIGUOUS', 'canonical_path', verificationRequired, {
        reason: 'multiple_candidates',
        candidates: existingCandidates
      }));
      addNextStep(nextSteps, {
        type: 'ask_user',
        field: entry.key,
        candidates: existingCandidates,
        message: `Multiple candidates found for ${entry.key}`
      });
      continue;
    }

    if (candidates.length > 0) {
      for (const candidate of candidates) {
        addVerification(verificationActions, entry.key, candidate, 'candidate path must be verified before handoff writing');
      }
    }

    missingFields.push(makeField(entry.key, 'MISSING', 'skill_manifest', verificationRequired, {
      producer_skill: dependency?.producer_skill || null
    }));
    addNextStep(nextSteps, {
      type: dependency?.producer_skill ? 'producer_skill' : 'ask_user',
      field: entry.key,
      producer_skill: dependency?.producer_skill || null,
      message: `Resolve required input ${entry.key}`
    });
  }

  for (const [key, value] of Object.entries(overlay?.inputs || {})) {
    if (handledInputKeys.has(key)) continue;
    const manifestEntry = manifestEntriesByKey.get(key);
    if (manifestEntry) {
      const verificationRequired = requiresVerification(manifestEntry);
      const pathError = overlayPathError(manifestEntry, value);
      if (pathError) {
        addOverlayPathSecurityAmbiguity(ambiguousFields, nextSteps, manifestEntry, value, verificationRequired, pathError);
        continue;
      }

      if (manifestEntry.type === 'path' && typeof value === 'string' && !fileExists(repoRelative(value))) {
        addOverlayMissingAmbiguity(ambiguousFields, verificationActions, nextSteps, manifestEntry, value, verificationRequired);
        continue;
      }

      if (verificationRequired && typeof value === 'string') {
        addVerification(verificationActions, manifestEntry.key, value, 'user overlay path-backed input must be verified before spawn');
      }
    }
    draftHandoff.inputs = { ...(draftHandoff.inputs || {}), [key]: value };
  }

  const outputError = outputOverlayError(draftHandoff.outputs);
  if (outputError) {
    throw new Error(outputError);
  }

  const status = ambiguousFields.length > 0 ? 'AMBIGUOUS' : missingFields.length > 0 ? 'MISSING' : 'RESOLVED';

  return {
    status,
    draft_handoff: draftHandoff,
    resolved_fields: resolvedFields,
    ambiguous_fields: ambiguousFields,
    missing_fields: missingFields,
    verification_actions: verificationActions,
    orchestrator_next_steps: nextSteps
  };
}

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function loadEffectiveBlueprintContext(): EffectiveBlueprintContext | undefined {
  const phaseResolution = readEffectivePhases();
  if (phaseResolution.status === 'invalid-selection') {
    throw new Error(formatInvalidSelection(phaseResolution));
  }
  return phaseResolution.status === 'resolved'
    ? { blueprint: phaseResolution.blueprint, phases: phaseResolution.phases }
    : undefined;
}

function parseCliArgs(args: string[]): ResolverInput {
  if (args[0] !== 'draft' || !args[1]) {
    throw new Error('Usage: handoff-resolver.ts draft <skill-name> --mode <blueprint|direct> [--blueprint <name>] [--phase <name>] [--scope <name>] [--subroutines <partition/name>]... [--workspace <name>] [--project <name>] [--overlay <json-file>] [--existing-handoff <json-file>] [--delta-scope <json-file>] [--state <json-file>]');
  }

  const skillName = args[1];
  const values: Record<string, string | string[]> = {};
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
    if (key === 'subroutine') {
      throw new Error('Use repeatable --subroutines for selected targets');
    }
    if (key === 'prior-log' || key === 'subroutines') {
      const current = values[key];
      values[key] = Array.isArray(current) ? [...current, next] : current ? [current, next] : [next];
    } else {
      values[key] = next;
    }
    i++;
  }

  const mode = values.mode;
  if (mode !== 'blueprint' && mode !== 'direct') {
    throw new Error('--mode must be blueprint or direct');
  }

  const overlayPath = typeof values.overlay === 'string' ? values.overlay : undefined;
  const existingPath = typeof values['existing-handoff'] === 'string' ? values['existing-handoff'] : undefined;
  const subroutines = Array.isArray(values.subroutines) ? values.subroutines : typeof values.subroutines === 'string' ? [values.subroutines] : undefined;
  const selectedSubroutines = subroutines || [];
  const skillManifest = selectedSubroutines.length > 0 ? loadSubroutineInputs(skillName, selectedSubroutines[0]) || getSkillInputs(skillName) : getSkillInputs(skillName);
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
    subroutines,
    manifest: skillManifest,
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
