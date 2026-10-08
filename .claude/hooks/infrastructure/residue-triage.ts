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
import { checkerProblemId, effortProblemId, haltProblemId, hardBreakProblem, mutateHookStateStrict, readHookState, triageProblemId, writeHardBreakFact } from './hook-state-core';
import type {
  HardBreakBoundary,
  HookStateData,
  ResidueAcceptance,
  TriageAnswer,
  TriageBindings,
  TriageProblem,
  TriageProblemKind,
  TriageRecommendation
} from './hook-state-core';
import { resolveDeclaredArtifact, resolveRepoPathField } from './paths';
import { readEffectivePhaseSnapshot } from './phase-actor';

export type {
  HardBreakBoundary,
  ResidueAcceptance as Acceptance,
  TriageAnswer,
  TriageProblem,
  TriageProblemKind,
  TriageRecommendation
};

export { checkerProblemId, effortProblemId, haltProblemId, triageProblemId };

export type { TriageBindings };

export type DispositionStatus = 'accepted' | 'fix' | 'open' | 'void' | 'hard-break';

export interface Disposition {
  status: DispositionStatus;
  current: boolean;
}

export interface DispositionFreshness {
  phaseEnteredAt: number | null;
}

export function readResidueFreshness(): DispositionFreshness {
  const phase = readEffectivePhaseSnapshot();
  return { phaseEnteredAt: phase.kind === 'snapshot' ? phase.snapshot.phaseEnteredAt : null };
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
      evidence: `gate ${item.gateId} has no run record${item.detail !== undefined ? `: ${item.detail}` : ''}`,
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
  mutateHookStateStrict((state) => {
    state.triage_problems = state.triage_problems || {};
    for (const problem of problems) {
      const existing = state.triage_problems[problem.problem_id];
      state.triage_problems[problem.problem_id] = existing === undefined
        ? problem
        : { ...problem, answer: existing.answer, answered_by: existing.answered_by, date: existing.date };
    }
  });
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

function fileSha(absolute: string): string | null {
  try {
    return fs.existsSync(absolute) && fs.statSync(absolute).isFile()
      ? createHash('sha256').update(fs.readFileSync(absolute)).digest('hex')
      : null;
  } catch {
    return null;
  }
}

/**
 * Recheck recorded bindings against live bytes: every bound artifact must
 * still match (a deleted artifact voids); manifest and attempt bindings
 * void on mismatch but skip when their files are gone (infra files with
 * their own lifecycle; never silently treated as current on mismatch).
 */
function bindingsCurrent(problem: TriageProblem): boolean {
  const bindings = problem.bindings;
  if (bindings === undefined) return true;
  for (const [declared, sha] of Object.entries(bindings.artifacts)) {
    const resolved = resolveDeclaredArtifact(declared);
    if (process.env.RESIDUE_DEBUG === '1') console.log('DBG art', JSON.stringify(declared), '->', JSON.stringify(resolved), 'sha?', fileSha(resolved) === sha);
    if (resolved === '' || fileSha(resolved) !== sha) return false;
  }
  if (bindings.manifest !== undefined) {
    try {
      const abs = resolveRepoPathField(bindings.manifest.path);
      if (process.env.RESIDUE_DEBUG === '1') console.log('DBG man', abs, fs.existsSync(abs), fileSha(abs) === bindings.manifest!.sha);
      if (fs.existsSync(abs)) {
        if (fileSha(abs) !== bindings.manifest.sha) return false;
      }
    } catch {
      return false;
    }
  }
  if (bindings.attempt !== undefined && bindings.attempt.path !== null) {
    let parsed: { id?: unknown; inputs?: unknown };
    try {
      const abs = resolveRepoPathField(bindings.attempt.path);
      if (!fs.existsSync(abs)) return true;
      parsed = JSON.parse(fs.readFileSync(abs, 'utf8')) as { id?: unknown; inputs?: unknown };
    } catch {
      return true;
    }
    if (process.env.RESIDUE_DEBUG === '1') console.log('DBG att', JSON.stringify(parsed.id), JSON.stringify(bindings.attempt!.id), JSON.stringify(canonicalJson(parsed.inputs ?? null)), 'want', JSON.stringify(bindings.attempt!.inputs_sha));
    if (parsed.id !== bindings.attempt.id) return false;
    const inputsSha = createHash('sha256').update(canonicalJson(parsed.inputs ?? null)).digest('hex');
    if (inputsSha !== bindings.attempt.inputs_sha) return false;
  }
  return true;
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
  if (process.env.RESIDUE_DEBUG === '1') console.log('DBG accept?', problemId, JSON.stringify(acceptance), 'fresh', JSON.stringify(fresh));
  if (acceptance !== undefined) {
    if (fresh?.phaseEnteredAt !== undefined && fresh.phaseEnteredAt !== null
      && acceptance.entered_at !== null && fresh.phaseEnteredAt !== acceptance.entered_at) {
      return { status: 'void', current: false };
    }
    if (process.env.RESIDUE_DEBUG === '1') console.log('DBG artifact', artifactCurrent(problem), 'bindings', bindingsCurrent(problem));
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
