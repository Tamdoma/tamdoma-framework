/**
 * RESIDUE TRIAGE
 *
 * One module for operator-accepted residue: triage records, the
 * recommendation rule, answer recording, freshness, and the single
 * disposition function read by close, Skill admission and effort
 * reconciliation. Builders of problems (gate runner, boundary recorders)
 * persist through saveTriageProblems; readers ask residueDisposition.
 */

import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { load as loadYaml } from 'js-yaml';
import { treeHashSync } from '../../skills/_shared/libraries/tree-hash';
import { readPublishedBuildRecord } from './published-build';
import { parseHandoffFile } from './handoff';
import type { ParsedHandoff } from '../types';
import { applyTriageProblems, checkerProblemId, effortProblemId, hardBreakProblem, mutateHookStateStrict, readHookState, triageProblemId, writeHardBreakFact } from './hook-state-core';
import type {
  AttemptRecord,
  FindingGate,
  GateAttempt,
  GateInput,
  GateRun,
  HardBreakBoundary,
  HardBreakFact,
  HookStateData,
  ResidueAcceptance,
  TriageAnswer,
  TriageBindings,
  TriageBuildBinding,
  TriageProblem,
  TriageProblemKind,
  TriageRecommendation
} from './hook-state-core';
import { normalizeRepoRelative, resolveDeclaredArtifact, resolveRepoPathField } from './paths';
import { computePhaseSlots, getSlotForPhaseIndex, readEffectivePhaseSnapshot } from './phase-actor';
import { sameBlueprintIdentity } from './blueprint-resolution';

export type {
  HardBreakBoundary,
  ResidueAcceptance as Acceptance,
  TriageAnswer,
  TriageProblem,
  TriageProblemKind,
  TriageRecommendation
};

// Untyped require: unit-outcomes sits under skills/_shared/scripts, outside
// the hooks tsconfig's checked set (same precedent as skill-completion).
// Lazy so a missing evaluator never breaks the admission import graph.
type OutcomesApi = {
  readOutcomes: (manifestDir: string) => {
    requests: Record<string, { units: Record<string, { current?: boolean; revisions_current?: boolean; attempt_id: string; input_revision: string }> }>;
  };
  requestIdFor: (manifest: { blueprint?: unknown; output_dir?: unknown; units?: unknown }) => string;
};
let outcomesApi: OutcomesApi | null | undefined;
function unitOutcomes(): OutcomesApi | null {
  if (outcomesApi !== undefined) return outcomesApi;
  try {
    outcomesApi = require('../../skills/_shared/scripts/unit-outcomes') as OutcomesApi;
  } catch {
    outcomesApi = null;
  }
  return outcomesApi;
}

export { checkerProblemId, effortProblemId, triageProblemId };

export type { TriageBindings };

export type DispositionStatus = 'accepted' | 'fix' | 'open' | 'void' | 'hard-break';

export interface Disposition {
  status: DispositionStatus;
  current: boolean;
}

export interface DispositionFreshness {
  phaseEnteredAt: number | null;
  // Phase-name set of the effective walk. Present on every resolved return
  // (normal slot and completed walk); absent when phase resolution fails or
  // the tuple is stale, where every item stays open under today's rules.
  walkPhases?: ReadonlySet<string>;
  // Phase-name set of the current entry's execution slot. Absent when the
  // slot cannot be derived (no resolved blueprint, no current index, or a
  // stale index/name tuple): the entry-time void then applies to every
  // problem, as before. An empty set marks the checked completed walk:
  // every walk phase is outside the slot.
  currentSlotPhases?: ReadonlySet<string>;
}

export function readResidueFreshness(): DispositionFreshness {
  const phase = readEffectivePhaseSnapshot();
  const entered = phase.kind === 'snapshot' ? phase.snapshot.phaseEnteredAt : null;
  if (phase.kind !== 'snapshot' || phase.resolution.status !== 'resolved'
    || phase.snapshot.currentPhaseIndex === null) {
    return { phaseEnteredAt: entered };
  }
  const { snapshot, resolution } = phase;
  const walkPhases = new Set(resolution.phases.map((item) => item.name));
  // The checked completed walk advanceFromChecked writes on the final
  // advance: phase 'completed' at the index just past the last phase. Read
  // before the indexed-name check so the out-of-range index is not treated
  // as unknown context; every walk phase is history and the slot set stays
  // empty.
  if (snapshot.phase === 'completed' && snapshot.currentPhaseIndex === resolution.phases.length) {
    return { phaseEnteredAt: entered, walkPhases, currentSlotPhases: new Set<string>() };
  }
  const indexed = resolution.phases[snapshot.currentPhaseIndex as number];
  if (indexed?.name !== snapshot.phase) {
    return { phaseEnteredAt: entered };
  }
  const slot = getSlotForPhaseIndex(computePhaseSlots(resolution.phases), snapshot.currentPhaseIndex as number);
  if (slot === null) {
    return { phaseEnteredAt: entered };
  }
  return { phaseEnteredAt: entered, walkPhases, currentSlotPhases: new Set(slot.phases.map((item) => item.name)) };
}

/**
 * The one open-phase predicate every blocking reader shares: an item is
 * history when its phase is a named phase of the effective walk outside the
 * current slot — any walk phase once the walk is completed. Items with
 * phase 'direct-mode', 'unknown', empty or a name the walk does not hold
 * stay open, and unresolved phase context keeps today's every-phase rules.
 */
export function phaseIsHistory(phase: string, fresh: DispositionFreshness | undefined): boolean {
  return fresh?.walkPhases !== undefined
    && fresh.walkPhases.has(phase)
    && !(fresh.currentSlotPhases?.has(phase) ?? false);
}

export interface LeftoverInput {
  location: string;
  obligation: string;
  effect: string;
  evidence: string;
  uncertainty: string;
  evidence_revision: string;
}

export interface GateFindingInput extends LeftoverInput {
  gateId: string;
  finding_id: string;
  skill?: string;
}

export interface UnrunCheckInput {
  gateId: string;
  location: string;
  obligation: string;
  evidence_revision: string;
  detail?: string;
}

export interface HardBreakInput extends LeftoverInput {
  acceptable?: false;
}

export interface TriageBuildInput {
  leftovers: LeftoverInput[];
  gateFindings: GateFindingInput[];
  unrunChecks: UnrunCheckInput[];
  hardBreaks: HardBreakInput[];
}

/** Harmless only with cited evidence and a named uncertainty; else fix. */
export function recommend(problem: Pick<TriageProblem, 'evidence' | 'uncertainty'>): TriageRecommendation {
  return problem.evidence.trim() !== '' && problem.uncertainty.trim() !== '' ? 'harmless' : 'fix';
}

function makeProblem(
  kind: TriageProblemKind,
  item: LeftoverInput,
  phase: string,
  acceptable: boolean,
  overrides?: Partial<TriageProblem>
): TriageProblem {
  const problem: TriageProblem = {
    problem_id: triageProblemId(kind, item.location, item.obligation, item.evidence_revision),
    kind,
    location: item.location,
    obligation: item.obligation,
    phase,
    effect: item.effect,
    recommendation: recommend(item),
    evidence: item.evidence,
    uncertainty: item.uncertainty,
    evidence_revision: item.evidence_revision,
    scope: { obligations: [item.obligation], artifact_revision: item.evidence_revision },
    acceptable,
    ...overrides
  };
  return problem;
}

export function buildTriageProblems(input: TriageBuildInput, context: { phase: string }): TriageProblem[] {
  const problems: TriageProblem[] = [];
  for (const item of input.leftovers) {
    problems.push(makeProblem('leftover', item, context.phase, true));
  }
  for (const item of input.gateFindings) {
    const problem = makeProblem('checker', item, context.phase, true);
    if (item.skill !== undefined) problem.skill = item.skill;
    problems.push(problem);
  }
  for (const item of input.unrunChecks) {
    problems.push(makeProblem('unknown', {
      location: item.location,
      obligation: item.obligation,
      effect: `check ${item.gateId} did not run; its outcome is unknown and it must run before close`,
      evidence: item.detail !== undefined && item.detail.startsWith('stale:')
        ? `gate ${item.gateId} run is stale: ${item.detail.slice('stale:'.length).trim()}`
        : `gate ${item.gateId} has no run record${item.detail !== undefined ? `: ${item.detail}` : ''}`,
      uncertainty: 'unrun check',
      evidence_revision: item.evidence_revision
    }, context.phase, false, { recommendation: 'fix' }));
  }
  for (const item of input.hardBreaks) {
    problems.push(makeProblem('hard-break', item, context.phase, false, { recommendation: 'fix' }));
  }
  return problems;
}

/** Merge problems into state, preserving recorded answers. */
export function saveTriageProblems(problems: TriageProblem[]): void {
  mutateHookStateStrict((state) => applyTriageProblems(state, problems));
}

export function readTriageProblems(): TriageProblem[] {
  return Object.values(readHookState().triage_problems ?? {});
}

export type AnswerResult =
  | ResidueAcceptance
  | { routed: true; problem_id: string }
  | { refused: true; problem_id: string; reason: string };

/** Pure answer application for use inside an existing state mutation. */
export function applyAnswerToState(
  state: HookStateData,
  problemId: string,
  answer: TriageAnswer,
  operatorWords: string,
  operator: string,
  entry: { phase: string; enteredAt: number | null }
): AnswerResult {
  const problem = state.triage_problems?.[problemId];
  if (problem === undefined) {
    return { refused: true, problem_id: problemId, reason: `unknown problem ${problemId}` };
  }
  if (answer === 'good enough' && !problem.acceptable) {
    const reason = problem.kind === 'hard-break'
      ? `problem ${problemId} is a hard-break and is never acceptable`
      : `problem ${problemId} is an unrun check and must run before close`;
    return { refused: true, problem_id: problemId, reason };
  }
  // accepted-complaints-survive-edits: a `good enough` answer writes a new
  // acceptance only when it can take effect. The answer itself re-stamps
  // entered_at and bindings_sha, so a re-entry or sha mismatch is cured by
  // recording; what it cannot cure is drift in the artifact bytes or in the
  // remaining bindings. Refuse naming the first failing check in the order
  // artifact, attempt, evaluator, build, writing nothing.
  if (answer === 'good enough') {
    const currencyRefusal = (check: string): AnswerResult =>
      ({ refused: true, problem_id: problemId, reason: `problem ${problemId} cannot be accepted: ${check} no longer matches` });
    if (!artifactCurrent(problem)) return currencyRefusal('artifact');
    const bindings = problem.bindings;
    if (bindings !== undefined) {
      if (!artifactsCurrent(bindings)) return currencyRefusal('artifact');
      if (!attemptCurrent(bindings)) return currencyRefusal('attempt');
      if (!evaluatorCurrent(bindings)) return currencyRefusal('evaluator');
      if (bindings.build !== undefined && !buildCurrent(bindings.build)) return currencyRefusal('build');
    }
  }
  const date = new Date().toISOString();
  state.triage_problems![problemId] = { ...problem, answer, answered_by: operator, date };
  if (answer === 'fix') {
    delete state.residue_acceptances?.[problemId];
    return { routed: true, problem_id: problemId };
  }
  const acceptance: ResidueAcceptance = {
    bindings_sha: createHash('sha256').update(canonicalJson(problem.bindings ?? null)).digest('hex'),
    problem_id: problemId,
    operator_words: operatorWords,
    recommendation: problem.recommendation,
    evidence_revision: problem.evidence_revision,
    operator,
    date,
    phase: entry.phase,
    entered_at: entry.enteredAt
  };
  state.residue_acceptances = state.residue_acceptances || {};
  state.residue_acceptances[problemId] = acceptance;
  return acceptance;
}

/**
 * Record one operator answer. `good enough` on an acceptable problem writes
 * the acceptance; `fix` marks the problem routed to repair/rerun; `good
 * enough` on a hard-break or unrun problem is refused and writes nothing.
 */
export function recordAnswer(
  problemId: string,
  answer: TriageAnswer,
  operatorWords: string,
  operator: string,
  entry: { phase: string; enteredAt: number | null }
): AnswerResult {
  return mutateHookStateStrict((state) => applyAnswerToState(state, problemId, answer, operatorWords, operator, entry));
}

/** Record a hard-break fact and its (never acceptable) triage problem. */
export function recordHardBreak(
  boundary: HardBreakBoundary,
  fact: { category: string; detail: string; phase: string; dispatch: string | null }
): string {
  return mutateHookStateStrict((state) => {
    const key = writeHardBreakFact(state, boundary, fact);
    const problem = hardBreakProblem(boundary, fact, key);
    state.triage_problems = state.triage_problems || {};
    state.triage_problems[problem.problem_id] = problem;
    return key;
  });
}

/**
 * Drop a log's leftover problems (genuine resolution supersedes them).
 * Called when a log reads clean; reruns overwrite residue with completion.
 */
export function clearLogLeftovers(logPath: string): number {
  return mutateHookStateStrict((state) => {
    let cleared = 0;
    for (const [id, problem] of Object.entries(state.triage_problems ?? {})) {
      if (problem.kind === 'leftover' && problem.location === logPath) {
        delete state.triage_problems![id];
        if (state.residue_acceptances) delete state.residue_acceptances[id];
        cleared++;
      }
    }
    if (state.triage_problems && Object.keys(state.triage_problems).length === 0) {
      delete state.triage_problems;
    }
    if (state.residue_acceptances && Object.keys(state.residue_acceptances).length === 0) {
      delete state.residue_acceptances;
    }
    return cleared;
  });
}

function artifactCurrent(problem: TriageProblem): boolean {
  let resolved: string;
  try {
    resolved = resolveRepoPathField(problem.location);
  } catch {
    return true;
  }
  try {
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return createHash('sha256').update(fs.readFileSync(resolved)).digest('hex') === problem.evidence_revision;
    }
  } catch {
    return false;
  }
  // A hash-shaped revision names bytes that are no longer on disk: void.
  // An opaque revision has nothing to recheck against.
  return /^[0-9a-f]{64}$/i.test(problem.evidence_revision) ? false : true;
}

/** Stable stringify with sorted object keys for revision hashing. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`);
  return `{${entries.join(',')}}`;
}

export function gateFindingId(skill: string, phase: string, enteredAt: number | null, unitIds: readonly string[] | null, output: string): string {
  return createHash('sha256').update(canonicalJson({
    skill,
    phase,
    entered_at: enteredAt,
    unit_ids: [...(unitIds ?? [])].sort(),
    output
  })).digest('hex').slice(0, 16);
}

function fileSha(absolute: string): string | null {
  try {
    return fs.existsSync(absolute) && fs.statSync(absolute).isFile()
      ? createHash('sha256').update(fs.readFileSync(absolute)).digest('hex')
      : null;
  } catch {
    return null;
  }
}

/** Evaluator scope: the pinned request must still be the manifest's live request with every obligated unit current. */
function evaluatorCurrent(bindings: TriageBindings): boolean {
  const scope = bindings.evaluator;
  if (scope === undefined) return true;
  const api = unitOutcomes();
  if (api === null) return true;
  let manifest: unknown;
  try {
    const abs = resolveRepoPathField(scope.manifest_path);
    if (!fs.existsSync(abs)) return true;
    manifest = loadYaml(fs.readFileSync(abs, 'utf8'));
  } catch {
    return true;
  }
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) return true;
  let requestId: string;
  try {
    requestId = api.requestIdFor(manifest as { blueprint?: unknown; output_dir?: unknown; units?: unknown });
  } catch {
    return true;
  }
  if (requestId !== scope.request_id) return false;
  let store: ReturnType<OutcomesApi['readOutcomes']>;
  try {
    store = api.readOutcomes(path.dirname(resolveRepoPathField(scope.manifest_path)));
  } catch {
    return true;
  }
  const request = store.requests[scope.request_id];
  if (request === undefined) return true;
  return scope.unit_ids.every((unitId) => {
    const unit = request.units[unitId];
    const revision = scope.unit_revisions?.[unitId];
    return unit !== undefined && revision !== undefined
      && unit.revisions_current === true
      && unit.attempt_id === revision.attempt_id
      && unit.input_revision === revision.input_revision;
  });
}

/** Published-build scope: record identity must match and the dist tree must rehash. */
export function buildCurrent(build: TriageBuildBinding): boolean {
  try {
    const record = readPublishedBuildRecord(build.project_path);
    if (record !== null) {
      if (typeof record.build_id === 'string' && record.build_id !== build.build_id) return false;
      const builtAt = typeof record.built_at === 'string' || typeof record.built_at === 'number' ? String(record.built_at) : null;
      if (builtAt !== null && builtAt !== build.built_at) return false;
    }
  } catch {
    // Unreadable record: the tree hash below still decides.
  }
  try {
    return treeHashSync(resolveRepoPathField(build.root), []) === build.tree_sha;
  } catch {
    return false;
  }
}

// Every recorded run artifact must still match live bytes: a run counts
// only against the revision it executed on. Shared by the completion-time
// consume and the phase-close coverage check.
export function runArtifactsCurrent(artifacts: Record<string, string>): boolean {
  for (const [declared, sha] of Object.entries(artifacts)) {
    try {
      const abs = resolveDeclaredArtifact(declared);
      if (abs === '' || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) return false;
      if (createHash('sha256').update(fs.readFileSync(abs)).digest('hex') !== sha) return false;
    } catch {
      return false;
    }
  }
  return true;
}

export function gateInputRevision(inputPath: string): string | null {
  const root: string = resolveRepoPathField(inputPath);
  if (!fs.existsSync(root)) return null;
  if (!fs.statSync(root).isFile()) return null;
  return createHash('sha256').update(fs.readFileSync(root)).digest('hex');
}

const SOURCE_TREE_REVISION_PREFIX = 'tree:';

export function gateSourceTreeRevision(inputPath: string): string {
  const root = resolveRepoPathField(inputPath);
  const status = fs.statSync(root, { throwIfNoEntry: false });
  if (status === undefined) return SOURCE_TREE_REVISION_PREFIX + 'absent';
  if (!status.isDirectory()) return SOURCE_TREE_REVISION_PREFIX + 'not-directory';
  return SOURCE_TREE_REVISION_PREFIX + treeHashSync(root, []);
}

function gateInputCurrent(input: GateInput): boolean {
  if (!input.revision?.startsWith(SOURCE_TREE_REVISION_PREFIX)) {
    return gateInputRevision(input.path) === input.revision;
  }
  try {
    return gateSourceTreeRevision(input.path) === input.revision;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return false;
    throw error;
  }
}

export function gateInputsCurrent(run: GateRun): boolean {
  return (run.inputs ?? []).every(gateInputCurrent);
}

export function gateInputDrift(run: GateRun): string[] {
  const drift: string[] = [];
  for (const input of run.inputs ?? []) {
    if (input.revision?.startsWith(SOURCE_TREE_REVISION_PREFIX)) {
      if (!gateInputCurrent(input)) drift.push(input.path);
      continue;
    }
    const resolved = resolveRepoPathField(input.path);
    if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
      drift.push(input.path + ' (was directory)');
      continue;
    }
    if (!fs.existsSync(resolved)) {
      drift.push(input.path + ' (missing)');
      continue;
    }
    if (gateInputRevision(input.path) !== input.revision) drift.push(input.path);
  }
  return drift;
}

export function runArtifactsDrift(run: GateRun): string[] {
  const drift: string[] = [];
  for (const [declared, sha] of Object.entries(run.artifacts ?? {})) {
    try {
      const abs = resolveDeclaredArtifact(declared);
      if (abs === '' || !fs.existsSync(abs) || !fs.statSync(abs).isFile()
        || fileSha(abs) !== sha) drift.push(declared);
    } catch {
      drift.push(declared);
    }
  }
  return drift;
}

export function buildDrift(run: GateRun): string[] {
  return run.build !== undefined && !buildCurrent(run.build) ? ['build ' + run.build.root] : [];
}

// The one stale report: every bound path that changed, artifacts first, then
// inputs, then the build, matching gateRunCurrent's own read order.
export function gateRunDrift(run: GateRun): string[] {
  return [...runArtifactsDrift(run), ...gateInputDrift(run), ...buildDrift(run)];
}

/**
 * Whether a recorded run belongs to this attempt and is still consumable:
 * the identity triple must match field-for-field and the run's recorded
 * artifacts and build must still be current. Records written before
 * gate-runs-outside-hooks carry no attempt fields and bind to nothing.
 */
export function gateRunCurrent(run: GateRun, attempt: GateAttempt | null): boolean {
  if (attempt === null) return false;
  return run.session === attempt.session
    && run.window_key === attempt.window_key
    && run.opened_at === attempt.opened_at
    && runArtifactsCurrent(run.artifacts ?? {})
    && gateInputsCurrent(run)
    && (run.build === undefined || buildCurrent(run.build));
}

/**
 * Recheck recorded bindings against live bytes: every bound artifact must
 * still match (a deleted artifact voids); manifest and attempt bindings
 * void on mismatch but skip when their files are gone (infra files with
 * their own lifecycle; never silently treated as current on mismatch).
 */
function attemptCurrent(bindings: TriageBindings): boolean {
  if (bindings.attempt === undefined || bindings.attempt.path === null) return true;
  let parsed: { id?: unknown; inputs?: unknown };
  try {
    const abs = resolveRepoPathField(bindings.attempt.path);
    if (!fs.existsSync(abs)) return true;
    parsed = JSON.parse(fs.readFileSync(abs, 'utf8')) as { id?: unknown; inputs?: unknown };
  } catch {
    return true;
  }
  if (parsed.id !== bindings.attempt.id) return false;
  const inputsSha = createHash('sha256').update(canonicalJson(parsed.inputs ?? null)).digest('hex');
  return inputsSha === bindings.attempt.inputs_sha;
}

function artifactsCurrent(bindings: TriageBindings): boolean {
  for (const [declared, sha] of Object.entries(bindings.artifacts)) {
    const resolved = resolveDeclaredArtifact(declared);
    if (resolved === '' || fileSha(resolved) !== sha) return false;
  }
  return true;
}

function bindingsCurrent(problem: TriageProblem): boolean {
  const bindings = problem.bindings;
  if (bindings === undefined) return true;
  // accepted-complaints-survive-edits: a stored bindings.manifest entry is
  // ignored — the input manifest is never a currency binding. The field
  // stays in the stored object so bindings_sha values still match.
  return artifactsCurrent(bindings)
    && attemptCurrent(bindings)
    && evaluatorCurrent(bindings)
    && (bindings.build === undefined || buildCurrent(bindings.build));
}

/**
 * The one disposition read by close, Skill admission and effort
 * reconciliation. Readers that know the current phase entry pass it for the
 * re-entry check; readers without it pass nothing and still get the
 * artifact, answer and kind verdicts.
 */
export function residueDisposition(state: HookStateData, problemId: string, fresh?: DispositionFreshness): Disposition {
  const problem = state.triage_problems?.[problemId];
  if (problem === undefined) {
    return { status: 'open', current: false };
  }
  if (problem.kind === 'hard-break') {
    return { status: 'hard-break', current: true };
  }
  const acceptance = state.residue_acceptances?.[problemId];
  if (acceptance !== undefined) {
    // Where the current phase entry is known, an acceptance stamped with no
    // entry time or a different one is not current for this entry — but only
    // for a problem whose phase still sits in the current slot: after the
    // walk advances, an accepted phase-A problem keeps admitting in B.
    if (fresh?.phaseEnteredAt !== undefined && fresh.phaseEnteredAt !== null
      && fresh.phaseEnteredAt !== acceptance.entered_at
      && (fresh.currentSlotPhases === undefined || fresh.currentSlotPhases.has(problem.phase))) {
      return { status: 'void', current: false };
    }
    // A closed-phase acceptance keeps admitting: close already judged its
    // phase, so the artifact, bindings-sha and bindings-current rechecks
    // apply only while the phase sits in the current slot.
    if (phaseIsHistory(problem.phase, fresh)) {
      return { status: 'accepted', current: true };
    }
    if (!artifactCurrent(problem)) {
      return { status: 'void', current: false };
    }
    if (problem.bindings !== undefined
      && acceptance.bindings_sha !== createHash('sha256').update(canonicalJson(problem.bindings)).digest('hex')) {
      return { status: 'void', current: false };
    }
    if (!bindingsCurrent(problem)) {
      return { status: 'void', current: false };
    }
    return { status: 'accepted', current: true };
  }
  if (problem.answer === 'fix') {
    return { status: 'fix', current: true };
  }
  return { status: 'open', current: true };
}

// ============================================================================
// WORK-SCOPED EVIDENCE VERDICTS (residue-verdicts leaf)
// One evaluation of whether a recorded gate finding or hard break is still
// live for a given work identity. Same work means the same walk (the state
// file itself plus the phase entry), skill, gate and phase, plus the unit
// set for unit-scoped work.
// ============================================================================

/** Sorted unit ids a finding is attributed to, or null when unattributed. */
export function findingUnitIds(finding: Pick<FindingGate, 'unit_ids' | 'origin'>): string[] | null {
  if (finding.unit_ids !== undefined) {
    return finding.unit_ids;
  }
  const unit = finding.origin?.unit_id;
  return typeof unit === 'string' && unit !== '' ? [unit] : null;
}

/** Gate id and finding id behind a checker problem's location, or null. */
export function checkerProblemGate(problem: Pick<TriageProblem, 'kind' | 'location'>): { gateId: string; findingId: string } | null {
  const prefix = 'checker:';
  if (problem.kind !== 'checker' || !problem.location.startsWith(prefix)) return null;
  const rest = problem.location.slice(prefix.length);
  const separator = rest.lastIndexOf(':');
  if (separator < 0) return null;
  return { gateId: rest.slice(0, separator), findingId: rest.slice(separator + 1) };
}

/**
 * Whether a finished run covers a finding's work scope. An unscoped
 * (phase-level) run covers every finding of its skill+gate+phase; a
 * unit-scoped run covers only findings whose whole unit set is inside the
 * run's set, and an unattributed finding stays uncovered.
 */
export function runCoversFinding(
  run: Pick<GateRun, 'unit_ids' | 'entered_at' | 'at'>,
  findingUnits: string[] | null,
  recordedAt: number | null
): boolean {
  if (run.entered_at !== undefined && run.entered_at !== null
    && (recordedAt === null || recordedAt < run.entered_at)) return false;
  if (recordedAt !== null && recordedAt > run.at) return false;
  return unitScopeCovered(run.unit_ids ?? null, findingUnits);
}

/**
 * Unit coverage shared by the pending-finding path (inside runCoversFinding)
 * and orphan checker retirement, which carries no entry window: a
 * phase-scoped run covers every unit scope; a unit-scoped run covers only a
 * scope whose whole unit set is inside the run's set, and an unattributed
 * scope stays uncovered.
 */
export function unitScopeCovered(runUnitIds: readonly string[] | null, scopeUnits: readonly string[] | null): boolean {
  if (runUnitIds === null || runUnitIds.length === 0) return true;
  if (scopeUnits === null || scopeUnits.length === 0) return false;
  const covered = new Set(runUnitIds);
  return scopeUnits.every((unit) => covered.has(unit));
}

// One attempt shape for the evidence verdict: the live dispatch record or
// its preserved attempt_records copy.
export interface AttemptView {
  key: string;
  log_path: string | null;
  opened_at?: number;
  completed_at?: number;
  failure_evidence?: string;
  completion_outcome?: 'passed' | 'blocked';
}

// Problems the attempt's own evidence produced: attributed to its dispatch
// key, or dispatch-less problems naming its log. Retired problems are
// history, not this attempt's live evidence.
function attributedProblems(state: HookStateData, attempt: AttemptView): TriageProblem[] {
  const logNorm = attempt.log_path === null ? null : normalizeRepoRelative(attempt.log_path);
  return Object.values(state.triage_problems ?? {}).filter((problem) => {
    if (problem.retired_at !== undefined) return false;
    if (problem.dispatch !== undefined && problem.dispatch !== null) {
      return problem.dispatch === attempt.key;
    }
    return logNorm !== null && normalizeRepoRelative(problem.location) === logNorm;
  });
}

/**
 * Whether the attempt completed with its own evidence passed or accepted:
 * no failure evidence, or every attributed problem accepted-current with at
 * least one attributed. A failed attempt with no attributed problems is
 * never clear (mirrors recordExcusedByAcceptance's attribution shape).
 */
export function attemptEvidenceClear(
  state: HookStateData,
  attempt: AttemptView,
  fresh?: DispositionFreshness
): boolean {
  // A blocked completion that produced no failure evidence is never clean;
  // a blocked run carrying residue falls through to the acceptance check.
  if (attempt.completion_outcome === 'blocked' && attempt.failure_evidence === undefined) return false;
  if (attempt.failure_evidence === undefined) return true;
  const attributed = attributedProblems(state, attempt);
  const carriesBreak: boolean = attributed.some((problem) => {
    if (problem.kind !== 'hard-break') return false;
    const fact: HardBreakFact | undefined = state.hard_breaks?.[problem.evidence_revision];
    if (fact?.boundary === 'contract-input') return false;
    return fact === undefined || attempt.opened_at === undefined || fact.recorded_at >= attempt.opened_at;
  });
  if (carriesBreak) return false;
  const evidence: TriageProblem[] = attributed.filter((problem) => problem.kind !== 'hard-break');
  // With no live non-break problem the recorded outcome decides; stored
  // failure evidence is never deleted or matched.
  if (evidence.length === 0) return attempt.completion_outcome === 'passed';
  return evidence.every((problem) => {
    const disposition = residueDisposition(state, problem.problem_id, fresh);
    return disposition.status === 'accepted' && disposition.current;
  });
}

// The one completion eligibility every replace/supersede scan reads: a
// finished attempt whose own evidence passed or was accepted. The blocked
// exclusion lives inside attemptEvidenceClear.
export function candidateClear(
  state: HookStateData,
  attempt: AttemptView,
  fresh?: DispositionFreshness
): boolean {
  return attempt.completed_at !== undefined && attemptEvidenceClear(state, attempt, fresh);
}

// Unit ids a handoff covers for break-scope comparison. Mirrors
// advance-phase's handoffUnitIds (work.items, then the top-level and
// inputs.unit_id fallbacks); local because importing either copy would
// cycle this module back through the tracking imports.
function breakHandoffUnitIds(handoff: ParsedHandoff): string[] {
  const work = handoff.work;
  if (work !== null && typeof work === 'object' && !Array.isArray(work)) {
    const items = (work as Record<string, unknown>).items;
    if (Array.isArray(items)) {
      const ids = items.flatMap((item): string[] => {
        const unitId = item !== null && typeof item === 'object'
          ? (item as Record<string, unknown>).unit_id
          : undefined;
        return typeof unitId === 'string' && unitId !== '' ? [unitId] : [];
      });
      if (ids.length > 0) return ids;
    }
  }
  const topLevel = handoff.unit_id;
  if (typeof topLevel === 'string' && topLevel !== '') return [topLevel];
  const inputUnit = handoff.inputs?.unit_id;
  return typeof inputUnit === 'string' && inputUnit !== '' ? [inputUnit] : [];
}

// A replacing handoff matches the break's blueprint by identity: two
// absent fields stay equal (the pre-identity text compare's behavior),
// one-sided absence never matches, and two strings compare through
// sameBlueprintIdentity so qualified and bare forms of one file match.
// A non-string blueprint never matches and never reaches the helper.
function blueprintsMatch(candidate: unknown, fact: unknown): boolean {
  if (candidate === undefined) return fact === undefined;
  return typeof candidate === 'string' && typeof fact === 'string'
    && sameBlueprintIdentity(candidate, fact);
}

/**
 * Whether a recorded hard-break fact stopped blocking: a later completed
 * attempt replaced it — on the same dispatch window, or on a newer handoff
 * for the same phase and skill — and that attempt completed with its own
 * evidence passed or accepted (attemptEvidenceClear). Reads the live window
 * plus attempt history; an unfinished replacing attempt, a
 * completed-but-blocked one, or a replaced window with no completed
 * replacement leaves the break blocking.
 */
export function hardBreakReplaced(
  state: HookStateData,
  fact: HardBreakFact,
  fresh?: DispositionFreshness
): boolean {
  if (fact.dispatch === null) return true;
  // Worker identity and work scope come from the fact's own handoff file,
  // never the stored launcher name: a pooled meta-batch-slot-N dispatch
  // names the slot while handoff.skill names the worker. A missing,
  // unparsable or skill-less handoff keeps a cross-window break live.
  const factHandoff = parseHandoffFile(fact.dispatch)?.handoff ?? null;
  const factSkill = factHandoff === null || factHandoff.skill === '' ? null : factHandoff.skill;
  const factUnits = factHandoff === null ? null : breakHandoffUnitIds(factHandoff);
  const candidates: AttemptView[] = [];
  const collect = (key: string, record: {
    opened_at?: number;
    completed_at?: number;
    failure_evidence?: string;
    completion_outcome?: 'passed' | 'blocked';
    log_path?: string | null;
    handoff_path?: string;
  }): void => {
    if (record.completed_at === undefined || record.completed_at <= fact.recorded_at) return;
    if (key !== fact.dispatch) {
      // Another window replaces only when it opened after the break and is a
      // newer handoff for the same phase, skill and unit scope; a
      // missing/unparsable handoff or a missing skill attribution keeps the
      // break live.
      if ((record.opened_at ?? 0) <= fact.recorded_at) return;
      if (factSkill === null || factUnits === null) return;
      const handoff = typeof record.handoff_path === 'string' && record.handoff_path !== ''
        ? parseHandoffFile(record.handoff_path)?.handoff ?? null
        : null;
      if (handoff === null || handoff.skill !== factSkill || handoff.phase !== fact.phase
        || !blueprintsMatch(handoff.blueprint, factHandoff!.blueprint)) return;
      if (factUnits.length > 0) {
        const covered = new Set(breakHandoffUnitIds(handoff));
        if (!factUnits.every((unit) => covered.has(unit))) return;
      }
    } else if (record.failure_evidence !== undefined && (record.opened_at ?? 0) <= fact.recorded_at) {
      // The breaking record itself still carries its failure: a same-window
      // replacement must open after the break.
      return;
    }
    candidates.push({ key, log_path: record.log_path ?? null, opened_at: record.opened_at, completed_at: record.completed_at, failure_evidence: record.failure_evidence, completion_outcome: record.completion_outcome });
  };
  const live = state.skill_dispatches?.[fact.dispatch];
  if (live !== undefined) {
    collect(fact.dispatch, { ...live, log_path: live.log_path });
  }
  for (const attempt of Object.values(state.attempt_records ?? {})) {
    if (attempt.dispatch_id === fact.dispatch) {
      collect(attempt.dispatch_id, attempt);
    }
  }
  for (const [key, record] of Object.entries(state.skill_dispatches ?? {})) {
    if (key === fact.dispatch) continue;
    collect(key, { ...record, log_path: record.log_path });
  }
  for (const attempt of Object.values(state.attempt_records ?? {})) {
    if (attempt.dispatch_id === fact.dispatch) continue;
    collect(attempt.dispatch_id, attempt);
  }
  return candidates.some((attempt) => attemptEvidenceClear(state, attempt, fresh));
}

/**
 * The one blocking verdict a triage problem carries for close/report
 * readers: retired problems and replaced hard breaks block nothing;
 * everything else keeps residueDisposition's live/open/fix verdicts.
 */
export function problemBlocking(
  state: HookStateData,
  problem: TriageProblem,
  fresh?: DispositionFreshness
): boolean {
  if (problem.retired_at !== undefined) return false;
  if (phaseIsHistory(problem.phase, fresh)) return false;
  if (problem.kind === 'hard-break') {
    const fact = state.hard_breaks?.[problem.evidence_revision];
    if (fact?.boundary === 'contract-input') return false;
    if (fact !== undefined && hardBreakReplaced(state, fact, fresh)) return false;
  }
  const disposition = residueDisposition(state, problem.problem_id, fresh);
  return !(disposition.status === 'accepted' && disposition.current);
}

/** Problems still blocking under the shared verdict, for the active report. */
export function readBlockingProblems(state: HookStateData, fresh?: DispositionFreshness): TriageProblem[] {
  return Object.values(state.triage_problems ?? {}).filter((problem) => problemBlocking(state, problem, fresh));
}
