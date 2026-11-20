/**
 * DELIVERABLE VERIFICATION
 *
 * Deterministic local checks that run after skill phase completion.
 * Shared mechanical foundation for phase progression and shared-output promotion.
 *
 * Checks (all from declared obligations, never from log prose):
 * 1. Log file exists and is non-empty
 * 2. Legacy top-level deliverable_dir exists and is non-empty if specified
 * 3. Output paths from handoff.outputs exist on disk
 * 4. Resolved route outputs_written, work.items[].output_path, and log-facts
 *    unit outputs plus inventory exist on disk (a directory obligation proves
 *    the directory, not its contents)
 * 5. Existing obligation files do not contain placeholder text
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import { normalizeRepoRelative, repoRelativePath, resolveInRepo, resolveRepoPathField } from './paths';
import { emit } from './hook-logger';
import { resolveHandoffRouteEntries } from './handoff-route';
import {
  declaredOutputShape,
  loadSubroutineOutputsWrittenResult,
  normalizeDeclaredOutputPath,
  substituteTemplateSegments
} from './subroutine-registry';
import { contextFromHandoff, readLogFacts, UnresolvedLogFacts } from './log-facts';
import {
  buildTriageProblems,
  canonicalJson,
  residueDisposition,
  saveTriageProblems
} from './residue-triage';
import type { DispositionFreshness } from './residue-triage';
import { mutateHookStateStrict } from './hook-state-core';
import type { HookStateData, TriageBindings, TriageProblem } from './hook-state-core';

export interface ObligationFailure {
  path: string;
  source: string;
  // The repo-relative path and sha of the regular file the scan read, when
  // the failure was judged on real bytes (missing paths and directories
  // carry none).
  read?: { path: string; sha: string };
}

export interface ObligationUnknown {
  reason: string;
}

export interface DeliverableVerificationResult {
  passed: boolean;
  checks: { name: string; passed: boolean; detail: string }[];
  failed: ObligationFailure[];
  unknown: ObligationUnknown[];
}

export const DELIVERABLE_GATE_ID = 'deliverable-verification';
const CHECKER_LOCATION_PREFIX = `checker:${DELIVERABLE_GATE_ID}:`;
const UNKNOWN_LOCATION_PREFIX = `unknown:${DELIVERABLE_GATE_ID}:`;

const MAX_PLACEHOLDER_SCAN_LINES = 200;

export function resolveRepoRelativePath(inputPath: string): string {
  const normalized = inputPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized.split('/')[0] === '.spec') {
    return resolveRepoPathField(normalized);
  }
  return resolveInRepo(inputPath.replace(/^[/\\]+/, ''));
}

export interface DeclaredObligation {
  path: string;
  source: string;
  directory: boolean;
}

/** Canonical local->shared root pair backed by a matching promotion record. */
export interface PromotionRoots {
  localRootRelative: string;
  sharedRootRelative: string;
}

function remappedObligationPath(normalizedPath: string, promotion?: PromotionRoots): string {
  if (!promotion) {
    return normalizedPath;
  }
  const localRoot = normalizeDeclaredOutputPath(promotion.localRootRelative);
  const sharedRoot = normalizeDeclaredOutputPath(promotion.sharedRootRelative);
  if (normalizedPath === localRoot) {
    return sharedRoot;
  }
  if (normalizedPath.startsWith(localRoot + '/')) {
    return sharedRoot + '/' + normalizedPath.slice(localRoot.length + 1);
  }
  return normalizedPath;
}

function collectRouteObligations(
  handoff: Record<string, unknown> | null | undefined,
  skillName: string
): { obligations: DeclaredObligation[]; unknown: ObligationUnknown[] } {
  const obligations: DeclaredObligation[] = [];
  const unknown: ObligationUnknown[] = [];
  const { route, entries } = resolveHandoffRouteEntries(
    handoff as { mode?: string; blueprint?: string; phase?: string; scope?: string; skill?: string; route?: string } | null,
    skillName
  );
  const inputs = (handoff !== null && typeof handoff === 'object' && handoff.inputs !== null && typeof handoff.inputs === 'object' && !Array.isArray(handoff.inputs)
    ? handoff.inputs as Record<string, unknown>
    : null);
  for (const entry of entries) {
    const result = loadSubroutineOutputsWrittenResult(skillName, entry);
    if (result.status === 'file-missing' || result.status === 'absent') {
      continue;
    }
    if (result.status === 'frontmatter-unparseable') {
      unknown.push({ reason: `${skillName}/${entry} outputs_written unreadable: ${result.error}` });
      continue;
    }
    for (const declared of result.entries) {
      if (typeof declared.path !== 'string' || declared.path.trim() === '') {
        unknown.push({ reason: `${skillName}/${entry} outputs_written has an empty path` });
        continue;
      }
      const substituted = substituteTemplateSegments(declared.path, inputs);
      if (/\[[^\]]+\]/.test(substituted)) {
        unknown.push({ reason: `${skillName}/${entry} outputs_written has unresolved template: ${substituted}` });
        continue;
      }
      obligations.push({
        path: substituted,
        source: `route ${route ?? '?'} entry ${entry}`,
        directory: declaredOutputShape(substituted) === 'directory'
      });
    }
  }
  return { obligations, unknown };
}

function collectUnitObligations(handoff: Record<string, unknown> | null | undefined): DeclaredObligation[] {
  const obligations: DeclaredObligation[] = [];
  const work: unknown = handoff !== null && typeof handoff === 'object' ? handoff.work : undefined;
  const items: unknown = typeof work === 'object' && work !== null && !Array.isArray(work)
    ? (work as Record<string, unknown>).items
    : undefined;
  if (!Array.isArray(items)) {
    return obligations;
  }
  items.forEach((item: unknown, index: number) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return;
    }
    const record = item as Record<string, unknown>;
    if (typeof record.output_path !== 'string' || record.output_path === '') {
      return;
    }
    const unitId = typeof record.unit_id === 'string' && record.unit_id !== '' ? record.unit_id : `#${index}`;
    obligations.push({
      path: record.output_path,
      source: `unit ${unitId} output_path`,
      directory: declaredOutputShape(record.output_path) === 'directory'
    });
  });
  return obligations;
}

function collectLogFactsObligations(
  logPath: string | null,
  handoff: Record<string, unknown> | null | undefined,
  skillName: string
): { obligations: DeclaredObligation[]; unknown: ObligationUnknown[] } {
  if (!logPath) {
    return { obligations: [], unknown: [] };
  }
  try {
    const facts = readLogFacts(
      logPath,
      handoff !== null && typeof handoff === 'object'
        ? contextFromHandoff(handoff as unknown as Parameters<typeof contextFromHandoff>[0], skillName)
        : null
    );
    const obligations: DeclaredObligation[] = [
      ...facts.units.flatMap((unit) => unit.outputs.map((output) => ({
        path: output,
        source: `unit ${unit.unit_id} log output`,
        directory: declaredOutputShape(output) === 'directory'
      }))),
      ...facts.inventory.map((output) => ({
        path: output,
        source: 'log inventory',
        directory: declaredOutputShape(output) === 'directory'
      }))
    ];
    return { obligations, unknown: [] };
  } catch (error) {
    if (error instanceof UnresolvedLogFacts) {
      return { obligations: [], unknown: [{ reason: `log facts unresolved: ${error.repair}` }] };
    }
    return { obligations: [], unknown: [{ reason: `log facts unreadable: ${(error as Error).message}` }] };
  }
}

/**
 * The single declared-obligation set: route outputs_written, handoff work
 * items, and log-facts unit outputs plus inventory. The deliverable verifier
 * and shared promotion share this collector; unknowns surface unresolved or
 * unreadable obligation sources.
 */
export function collectObligations(
  logPath: string | null,
  handoff: Record<string, unknown> | null | undefined,
  skillName: string
): { obligations: DeclaredObligation[]; unknown: ObligationUnknown[] } {
  const route = collectRouteObligations(handoff, skillName);
  const dynamics = collectLogFactsObligations(logPath, handoff, skillName);
  return {
    obligations: [...route.obligations, ...collectUnitObligations(handoff), ...dynamics.obligations],
    unknown: [...route.unknown, ...dynamics.unknown]
  };
}

function findPlaceholderPattern(content: string): string | null {
  if (content.includes('[TODO]')) {
    return '[TODO]';
  }
  if (content.includes('[PLACEHOLDER]')) {
    return '[PLACEHOLDER]';
  }
  if (/lorem ipsum/i.test(content)) {
    return 'Lorem ipsum';
  }
  // A template slot like [Your Company] that was never substituted; a real
  // markdown link whose text starts with "Your" is followed by ( and passes.
  const yourSlot = content.match(/\[Your [^\]\n]{1,60}\](?!\()/);
  if (yourSlot !== null) {
    return yourSlot[0];
  }
  return null;
}

// The resolved candidates one obligation is probed at: the declared path
// (remapped under a validated promotion) then each declared output root. The
// satisfied probe and the scan-read binding share this walk so they never
// diverge on where an obligation's bytes live.
function obligationCandidates(obligation: DeclaredObligation, promotion?: PromotionRoots, extraRoots?: string[]): string[] {
  const normalized = remappedObligationPath(normalizeDeclaredOutputPath(obligation.path), promotion);
  const candidates = [resolveRepoRelativePath(normalized)];
  // A unit's log outputs may be written relative to the handoff's output
  // dir (unit paths rebase the same way), so a repo-relative miss retries
  // under each declared root before it fails.
  for (const root of extraRoots ?? []) {
    candidates.push(resolveRepoRelativePath(normalizeDeclaredOutputPath(root) + '/' + normalized));
  }
  return candidates;
}

// The repo-relative path and sha of the regular file a check read; undefined
// for missing paths, directories and unreadable files.
function scannedArtifact(resolved: string): { path: string; sha: string } | undefined {
  try {
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return undefined;
    }
    return {
      path: repoRelativePath(resolved),
      sha: crypto.createHash('sha256').update(fs.readFileSync(resolved)).digest('hex')
    };
  } catch {
    return undefined;
  }
}

export function obligationSatisfied(obligation: DeclaredObligation, promotion?: PromotionRoots, extraRoots?: string[]): boolean {
  const candidates = obligationCandidates(obligation, promotion, extraRoots);
  for (const resolved of candidates) {
    if (!fs.existsSync(resolved)) {
      continue;
    }
    if (!obligation.directory || fs.statSync(resolved).isDirectory()) {
      return true;
    }
  }
  return false;
}

// Roots a relative log-declared output may sit under: the handoff inputs'
// output_dir and output_path, like unitOutcomes' output_dir rebase.
function outputRootsOf(handoff: Record<string, unknown> | null | undefined): string[] {
  const inputs = (handoff !== null && handoff !== undefined && typeof handoff === 'object' && handoff.inputs !== null && typeof handoff.inputs === 'object' && !Array.isArray(handoff.inputs)
    ? handoff.inputs as Record<string, unknown>
    : {});
  const roots: string[] = [];
  for (const key of ['output_dir', 'output_path']) {
    const value = inputs[key];
    if (typeof value === 'string' && value.trim() !== '' && !roots.includes(value.trim())) {
      roots.push(value.trim());
    }
  }
  return roots;
}

/**
 * Run deliverable verification checks for a phase completion.
 *
 * @param logPath - Path to the execution log
 * @param handoff - The handoff object (may contain deliverable_dir, outputs, work, route)
 * @param skillName - The completing skill, resolving route entries and log-facts context
 * @param promotion - Validated local->shared roots; obligation paths under the
 *   local root resolve under the shared root instead
 * @returns Result with pass/fail, individual check details, and structured failures
 */
export function runDeliverableVerification(
  logPath: string | null,
  handoff: Record<string, unknown> | null | undefined,
  skillName: string,
  promotion?: PromotionRoots
): DeliverableVerificationResult {
  const checks: DeliverableVerificationResult['checks'] = [];
  const failed: ObligationFailure[] = [];
  const unknown: ObligationUnknown[] = [];
  const skill = skillName;

  // Check 1: Log file exists and is non-empty
  if (logPath) {
    try {
      const resolved = resolveInRepo(logPath);
      if (fs.existsSync(resolved)) {
        const stat = fs.statSync(resolved);
        if (stat.size > 0) {
          checks.push({ name: 'log_exists', passed: true, detail: `Log exists (${stat.size} bytes)` });
        } else {
          checks.push({ name: 'log_exists', passed: false, detail: 'Log file is empty' });
          failed.push({ path: logPath, source: 'log file is empty', read: scannedArtifact(resolved) });
        }
      } else {
        checks.push({ name: 'log_exists', passed: false, detail: `Log not found: ${logPath}` });
        failed.push({ path: logPath, source: 'log file not found' });
      }
    } catch (e) {
      checks.push({ name: 'log_exists', passed: false, detail: `Log check error: ${(e as Error).message}` });
      failed.push({ path: logPath, source: `log check error: ${(e as Error).message}` });
    }
  }

  // Check 2: deliverable_dir exists and is non-empty
  if (handoff?.deliverable_dir && typeof handoff.deliverable_dir === 'string') {
    try {
      const resolved = resolveInRepo(
        remappedObligationPath(normalizeDeclaredOutputPath(handoff.deliverable_dir), promotion)
      );
      if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
        const files = fs.readdirSync(resolved);
        if (files.length > 0) {
          checks.push({ name: 'deliverable_dir', passed: true, detail: `Directory has ${files.length} file(s)` });
        } else {
          checks.push({ name: 'deliverable_dir', passed: false, detail: 'Deliverable directory is empty' });
          failed.push({ path: handoff.deliverable_dir, source: 'deliverable directory is empty' });
        }
      } else {
        checks.push({ name: 'deliverable_dir', passed: false, detail: `Directory not found: ${handoff.deliverable_dir}` });
        failed.push({ path: handoff.deliverable_dir, source: 'deliverable directory not found', read: scannedArtifact(resolved) });
      }
    } catch (e) {
      checks.push({ name: 'deliverable_dir', passed: false, detail: `Directory check error: ${(e as Error).message}` });
      failed.push({ path: handoff.deliverable_dir, source: `directory check error: ${(e as Error).message}` });
    }
  }

  // Check 3: output paths from handoff.outputs
  if (handoff?.outputs && typeof handoff.outputs === 'object') {
    const outputs = handoff.outputs as Record<string, unknown>;
    for (const [key, value] of Object.entries(outputs)) {
      if (key === 'ownership') {
        continue;
      }
      if (typeof value === 'string' && (value.includes('/') || value.includes('\\'))) {
        try {
          const resolved = resolveInRepo(remappedObligationPath(normalizeDeclaredOutputPath(value), promotion));
          if (fs.existsSync(resolved)) {
            checks.push({ name: `output.${key}`, passed: true, detail: 'Output exists' });
          } else {
            checks.push({ name: `output.${key}`, passed: false, detail: `Output not found: ${value}` });
            failed.push({ path: value, source: `handoff outputs.${key}` });
          }
        } catch {
          // Skip non-path outputs
        }
      }
    }
  }

  // Check 4: resolved route, unit, and log-facts obligations exist
  const outputRoots = outputRootsOf(handoff);
  const collected = collectObligations(logPath, handoff, skill);
  unknown.push(...collected.unknown);
  const seen = new Set<string>();
  for (const obligation of collected.obligations) {
    const key = normalizeDeclaredOutputPath(obligation.path);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    let satisfied = false;
    try {
      satisfied = obligationSatisfied(obligation, promotion, outputRoots);
    } catch (error) {
      checks.push({
        name: 'obligation',
        passed: false,
        detail: `Obligation check error for ${obligation.path}: ${(error as Error).message}`
      });
      failed.push({ path: obligation.path, source: obligation.source });
      continue;
    }
    checks.push({
      name: 'obligation',
      passed: satisfied,
      detail: satisfied
        ? `Obligation exists (${obligation.source}): ${obligation.path}`
        : `Obligation not found (${obligation.source}): ${obligation.path}`
    });
    if (!satisfied) {
      const read = obligationCandidates(obligation, promotion, outputRoots)
        .map((candidate) => scannedArtifact(candidate))
        .find((entry) => entry !== undefined);
      failed.push({ path: obligation.path, source: obligation.source, read });
    }
  }

  for (const item of unknown) {
    checks.push({ name: 'unknown', passed: false, detail: item.reason });
  }

  // Check 5: existing obligation files do not contain placeholder content
  for (const key of seen) {
    const normalizedKey = remappedObligationPath(key, promotion);
    const candidates = [resolveRepoRelativePath(normalizedKey)];
    for (const root of outputRoots) {
      candidates.push(resolveRepoRelativePath(normalizeDeclaredOutputPath(root) + '/' + normalizedKey));
    }
    const resolved = candidates.find((candidate) => fs.existsSync(candidate));
    if (resolved === undefined || !fs.statSync(resolved).isFile()) {
      continue;
    }

    try {
      const limitedContent = fs.readFileSync(resolved, 'utf8')
        .split(/\r?\n/)
        .slice(0, MAX_PLACEHOLDER_SCAN_LINES)
        .join('\n');
      const placeholderPattern = findPlaceholderPattern(limitedContent);
      checks.push({
        name: 'placeholder',
        passed: placeholderPattern === null,
        detail: placeholderPattern === null
          ? `No placeholder text in ${resolved}`
          : `Placeholder text found in ${resolved}: ${placeholderPattern}`
      });
      if (placeholderPattern !== null) {
        failed.push({ path: key, source: `placeholder text ${placeholderPattern}`, read: scannedArtifact(resolved) });
      }
    } catch (error) {
      checks.push({
        name: 'placeholder',
        passed: false,
        detail: `Placeholder scan error for ${resolved}: ${(error as Error).message}`
      });
      failed.push({ path: key, source: `placeholder scan error: ${(error as Error).message}`, read: scannedArtifact(resolved) });
    }
  }

  const passed = checks.length === 0 || checks.every(c => c.passed);

  if (!passed) {
    const failedNames = checks.filter(c => !c.passed).map(c => `${c.name}: ${c.detail}`);
    emit('WARN', 'deliverable-verification-failed',
      `Deliverable verification failed: ${failedNames.join('; ')}`);
  } else {
    emit('INFO', 'deliverable-verification-passed',
      `Deliverable verification passed (${checks.length} checks)`);
  }

  return { passed, checks, failed, unknown };
}

function deliverableFindingId(dispatchKey: string | null, path: string): string {
  return crypto.createHash('sha256')
    .update([DELIVERABLE_GATE_ID, dispatchKey ?? '', path].join('|'))
    .digest('hex')
    .slice(0, 16);
}

export function isDeliverableProblem(problem: TriageProblem): boolean {
  return problem.location.startsWith(CHECKER_LOCATION_PREFIX)
    || problem.location.startsWith(UNKNOWN_LOCATION_PREFIX);
}

export interface DeliverableOutcomeInput {
  phase: string;
  dispatchKey: string | null;
  skill: string;
  logPath: string | null;
  failed: ObligationFailure[];
  unknown: ObligationUnknown[];
  handoff: Record<string, unknown> | null;
  handoffPath: string | null;
}

/**
 * Record one verification outcome in the triage store. Failed checks save one
 * acceptable checker problem each; unknown checks save unrun problems; a pass
 * (or a narrower failure) drops this dispatch's records that no longer apply.
 * Every saved problem carries bindings: the attempt the handoff names, and
 * the artifacts map holding the regular file its scan read ({} when none),
 * so an acceptance voids the moment the bound bytes change. Returns the
 * saved problems.
 */
export function recordDeliverableOutcome(input: DeliverableOutcomeInput): TriageProblem[] {
  const attempt = {
    path: input.handoffPath === null ? null : normalizeRepoRelative(input.handoffPath),
    id: typeof input.handoff?.id === 'string' ? input.handoff.id : '',
    inputs_sha: crypto.createHash('sha256').update(canonicalJson(input.handoff?.inputs ?? null)).digest('hex')
  };
  const problems = buildTriageProblems({
    leftovers: [],
    gateFindings: input.failed.map((item) => {
      const findingId = deliverableFindingId(input.dispatchKey, item.path);
      return {
        gateId: DELIVERABLE_GATE_ID,
        finding_id: findingId,
        skill: input.skill,
        location: `${CHECKER_LOCATION_PREFIX}${findingId}`,
        obligation: item.path,
        effect: `verification failed (${item.source}): ${item.path}`,
        evidence: `verification of ${input.logPath ?? 'log'} failed (${item.source}): ${item.path}`,
        uncertainty: '',
        evidence_revision: findingId
      };
    }),
    unrunChecks: input.unknown.map((item) => {
      const findingId: string = deliverableFindingId(input.dispatchKey, item.reason);
      return {
        gateId: DELIVERABLE_GATE_ID,
        location: `${UNKNOWN_LOCATION_PREFIX}${findingId}`,
        obligation: input.phase,
        evidence_revision: findingId,
        detail: item.reason
      };
    }),
    hardBreaks: []
  }, { phase: input.phase });
  input.failed.forEach((item, index) => {
    const bindings: TriageBindings = {
      artifacts: item.read !== undefined ? { [item.read.path]: item.read.sha } : {},
      attempt
    };
    problems[index].bindings = bindings;
  });
  for (let index = input.failed.length; index < problems.length; index++) {
    problems[index].bindings = { artifacts: {}, attempt };
  }
  for (const problem of problems) {
    problem.dispatch = input.dispatchKey;
    problem.skill = input.skill;
  }
  if (problems.length > 0) {
    saveTriageProblems(problems);
  }
  const currentIds = new Set(problems.map((problem) => problem.problem_id));
  mutateHookStateStrict((state) => {
    for (const [id, problem] of Object.entries(state.triage_problems ?? {})) {
      if (isDeliverableProblem(problem) && problem.dispatch === input.dispatchKey && !currentIds.has(id)) {
        delete state.triage_problems![id];
        if (state.residue_acceptances) {
          delete state.residue_acceptances[id];
        }
      }
    }
    if (state.triage_problems && Object.keys(state.triage_problems).length === 0) {
      delete state.triage_problems;
    }
    if (state.residue_acceptances && Object.keys(state.residue_acceptances).length === 0) {
      delete state.residue_acceptances;
    }
  });
  return problems;
}

export interface DeliverableProblemFilter {
  phase: string;
  skill?: string;
  dispatch?: string | null;
}

/**
 * Open deliverable problems for the filter: blocking means any disposition
 * other than accepted (open, fix, or voided acceptance).
 */
export function openDeliverableProblems(
  state: HookStateData,
  filter: DeliverableProblemFilter,
  fresh?: DispositionFreshness
): TriageProblem[] {
  return Object.values(state.triage_problems ?? {}).filter((problem) => {
    if (!isDeliverableProblem(problem) || problem.phase !== filter.phase) {
      return false;
    }
    if (filter.skill !== undefined && problem.skill !== filter.skill) {
      return false;
    }
    if (filter.dispatch !== undefined && problem.dispatch !== filter.dispatch) {
      return false;
    }
    return residueDisposition(state, problem.problem_id, fresh).status !== 'accepted';
  });
}
