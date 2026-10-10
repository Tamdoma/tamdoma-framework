# Brief 1: triage core + per-finding state (U1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/residue-triage-u1`
Wave record: lands first: none. Owns the paths in section 4. Shared test resource: none (spec-sandbox only).

## 1. Goal

Plan D1, D2, D3, D5 (record + execution/effort writers), D6. New module `.claude/hooks/infrastructure/residue-triage.ts` owns the triage record, the recommendation rule, answer recording, freshness and the one disposition function; hook state gains per-finding gates, triage problems, acceptances and hard-break facts.

## 2. Numbered acceptance criteria

1. `buildTriageProblems` turns two worker leftovers plus one checker finding into three `TriageProblem` records, each carrying location, effect, recommendation, evidence, uncertainty, evidence_revision, scope and acceptable flag.
2. `recommend` returns `harmless` only with cited evidence and a named uncertainty; a problem with unproven harmlessness returns `fix`.
3. `recordAnswer` on `good enough` returns an acceptance holding operator words verbatim, the recommendation at answer time, problem identity, evidence revision, operator and date; on `fix` it returns a routed-to-repair marker; on a hard-break id it returns refused naming the id.
4. Per-finding gates: two findings under one gateId coexist; resolving one leaves the other; `resolveVerificationGate()` with no arg clears all; `getPendingVerificationGate()` returns the earliest entry or null; `setPendingVerificationGate` without `finding_id` keeps old single-gate behavior. The five existing gate-function test files stay green untouched.
5. `recordHardBreak` is idempotent per (boundary, phase-or-dispatch, detail-hash); `recordDispatchFailure` and `setEffortFailure` each write one fact with the right boundary (`execution`, `effort`).
6. `residueDisposition` returns accepted for a current acceptance, void after an artifact change or phase re-entry, open for unanswered, fix for fix-routed, hard-break for hard-break ids.
7. One deliberate break of new behavior (e.g. flip the recommend default) turns its test red.

Existing assertions change only with a cited brief outcome; new tests need no source. Extend `verification-gates.test.ts` only if a new case belongs there; otherwise the new test file below.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-core.ts` (state types) and `hook-state-tracking.ts` (set/get/resolve pattern to copy).
- `.claude/hooks/infrastructure/hook-state.ts` (facade re-exports).
- `.claude/hooks/infrastructure/log-facts.ts` (`LogFacts`, residue obligations, `findings[]`).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`UnitOutcome.evidence.findings`, dispositions triage names).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/infrastructure/residue-triage.ts` (new), `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/tests/residue-triage.test.ts` (new), `.claude/hooks/tests/fixtures/residue-triage/` (new, only if fixtures are needed).

Export from `residue-triage.ts` (later units build on these exact names):

```ts
export type TriageProblemKind = 'leftover' | 'checker' | 'unknown' | 'hard-break';
export type TriageRecommendation = 'fix' | 'harmless';
export type TriageAnswer = 'good enough' | 'fix';
export interface TriageProblem { problem_id: string; kind: TriageProblemKind; location: string; obligation: string; effect: string; recommendation: TriageRecommendation; evidence: string; uncertainty: string; evidence_revision: string; scope: { obligations: string[]; artifact_revision: string }; acceptable: boolean; answer?: TriageAnswer; answered_by?: string; date?: string }
export interface Acceptance { problem_id: string; operator_words: string; recommendation: TriageRecommendation; evidence_revision: string; operator: string; date: string }
export function buildTriageProblems(input: { leftovers: { location: string; obligation: string; effect: string; evidence: string; uncertainty: string; evidence_revision: string }[]; gateFindings: { gateId: string; finding_id: string; location: string; obligation: string; effect: string; evidence: string; uncertainty: string; evidence_revision: string }[]; unrunChecks: { gateId: string; location: string; obligation: string; evidence_revision: string }[]; hardBreaks: { location: string; obligation: string; effect: string; evidence: string; evidence_revision: string }[] }): TriageProblem[]
export function recommend(problem: Pick<TriageProblem, 'evidence' | 'uncertainty'>): TriageRecommendation
export function recordAnswer(problemId: string, answer: TriageAnswer, operatorWords: string, operator: string): Acceptance | { routed: true; problem_id: string } | { refused: true; problem_id: string; reason: string }
export function residueDisposition(state: HookStateData, problemId: string): { status: 'accepted' | 'fix' | 'open' | 'void' | 'hard-break'; current: boolean }
export function recordHardBreak(boundary: 'contract-input' | 'context-delivery' | 'execution' | 'effort', fact: { category: string; detail: string; phase: string; dispatch: string | null }): void
```

State keys (additive): `pending_verification_gates: Record<string, FindingGate & { finding_id: string }>`, `triage_problems: Record<string, TriageProblem>`, `residue_acceptances: Record<string, Acceptance>`, `hard_breaks: Record<string, HardBreakFact>`. `problem_id` = sha256 of kind/location/obligation/evidence_revision, hex, 16 chars. Disk reads tolerate legacy `pending_verification_gate` as one map entry; writes use the map only. Freshness: acceptance is current while the phase has not been re-entered (`phase_entered_at` unchanged for the problem's phase) and artifact bytes still hash to `evidence_revision` (hash the file at `location` when it is a repo file, else compare the stored revision string).

## 5. Do-not, reasons and exceptions

- Do not touch `skill-completion.ts`, any enforcement rule, `advance-phase.ts` or the reconcile script: U3/U4/U6 own them. Reason: disjoint waves. Exception: none.
- Do not change recommendation or disposition semantics beyond the plan: unproven means fix, changed artifact voids. Reason: locked decisions. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Do not alter existing tests: compat wrappers keep them green. Reason: churn. Exception: a test that contradicts brief criterion 3 or 5, fixed with a `Test-Change:` trailer citing the criterion.
- Restated: stay in owned paths because waves share the lane; keep locked semantics because the design binds them; return a mismatch with evidence rather than widening scope, unless a revised brief from A authorizes it.

## 6. Ordered steps

1. Write `.claude/hooks/tests/residue-triage.test.ts` first: criteria 1–6 cases plus the deliberate-break case (criterion 7). Run it red: `bun test ./.claude/hooks/tests/residue-triage.test.ts`.
2. Add state keys + tolerant disk read in `hook-state-core.ts`; per-finding writers + compat wrappers + fact writes inside `recordDispatchFailure`/`setEffortFailure` in `hook-state-tracking.ts`; re-export in `hook-state.ts`.
3. Write `residue-triage.ts` (build, recommend, recordAnswer against `triage_problems`/`residue_acceptances` state, disposition with freshness walk, recordHardBreak keyed map).
4. Run the new test green; run the five existing gate-function test files green; run section 7.
5. Update only your own `checksums.json` entries (new/edited hook .ts files incl. tests) with the sha256 snippet, never full regen.

Advisory size: about 6 files and under 24 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./.claude/hooks/tests/residue-triage.test.ts
bun run hooks:typecheck
```

Checksum snippet (run from repo root, list your files relative to `.claude/hooks/`):

```sh
bun -e "import {createHash} from 'node:crypto'; import * as fs from 'fs'; const p='.claude/hooks/checksums.json'; const d=JSON.parse(fs.readFileSync(p,'utf8')); for (const f of process.argv.slice(2)) { d.files[f]=createHash('sha256').update(fs.readFileSync('.claude/hooks/'+f)).digest('hex'); } d._generated=new Date().toISOString(); fs.writeFileSync(p, JSON.stringify(d,null,2));" <rel-paths...>
```

## 8. Done-when, evidence and report

Done when criteria 1–7 pass, the five existing gate-function test files pass unmodified, and section 7 is green. Report links each criterion to its test. A commit changing an existing test file ends with a `Test-Change: <exact path> <source and reason>` trailer per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
