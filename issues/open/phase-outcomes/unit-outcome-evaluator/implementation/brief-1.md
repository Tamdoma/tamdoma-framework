# Brief U1: evaluator core + retry helper + unit tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u1`

## 1. Goal

Implement plan.md D1/D2/D6 for leaf `unit-outcome-evaluator`: one shared module `.claude/skills/_shared/scripts/unit-outcomes.ts` that turns batch-worker log facts into persisted per-unit dispositions, plus `.claude/hooks/tests/unit-outcomes.test.ts` proving criteria 1, 2, 4 (evaluator half), and 8 of `plan.md`.

## 2. Numbered acceptance criteria

1. `evaluateAttempt(handoffPath, logPath)` records one disposition per dispatched unit: `done`+passing domain evidence → `complete`; `failed` → `failed`; `not_run` → `unresolved`; `done` with a listed output missing/empty/failing domain validation → `unresolved`. A `done` unit with non-empty `findings` is `complete` and keeps its findings in `evidence` (criterion 2).
2. A missing log or a log `parseLogFacts` refuses records every dispatched unit `unresolved` (criterion 8 tail).
3. Two attempts of one batch combine per unit: a unit `done` in either attempt is `complete`; attempts are preserved in `attempts[]`; re-evaluating the same `(request_id, attempt_id, unit_id)` writes no duplicate attempt (criterion 8 head).
4. `unfinishedUnits(manifestDir, units)` returns exactly the units with no record or disposition `failed`/`unresolved`/`pending` or a voided `complete` (criterion 1 tail).
5. Voiding (criterion 4, store half): a `complete` record whose `artifact_revision` no longer matches bytes on disk, or whose `input_revision` no longer matches rehashed inputs, is not current — `unfinishedUnits` returns it and `readOutcomes` exposes `current: false`. Editing the artifact within a new attempt records the new revision and stays complete. Show both the kept case (same request, worker's own correction re-recorded under a new attempt) and the voided case.
6. `unitStatus(manifestDir, unit)` → `'complete'` only for a current `complete` disposition, else `'pending'`.
7. `request_id` = `sha256:` hex fingerprint of `{blueprint, output_dir, units[]}` from the manifest file; identical re-prep → same id, changed units → new id and old outcomes stop matching it.
8. Family review: a `review_only` unit carrying `review_for` gets `evidence.family`, `evidence.representative: unit_id`, `evidence.sampled_scope` = `script_families[review_for]` read from the assignments file beside the manifest when present, else the unit's own `path` (criterion 7).

## 3. Read-first list

- `.claude/hooks/infrastructure/log-facts.ts` — `parseLogFacts`, `LogFacts`, `LogFactsUnit`, `LogFactsContext`, `UnresolvedLogFacts`. Import only types + `parseLogFacts` (+ `readLogFacts`); do NOT use `contextFromHandoff`/`logFactsContextForLogPath` (they pull hook state). Build context as `{skill: handoff.skill, route: null, entries: [], unit_ids: work.items[].unit_id}`.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — handoff shape (`inputs.manifest_path`, `outputs.log_path`, `work.items`), `Unit` type location.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `parseSiteReview`/`writeSiteReview` validation entry (read its signature; the rendered-review adapter validates the record parses and `result === "pass"` when the caller opts in).
- `.claude/hooks/tests/log-facts.test.ts` — test style and `factsLog` fixture helper pattern.
- `.claude/skills/_shared/scripts/context-pages.ts` — module style (exported consts, strict types).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**Create `.claude/skills/_shared/scripts/unit-outcomes.ts`:**

```ts
export type UnitDisposition = 'pending' | 'failed' | 'complete' | 'unresolved';
export type UnitKind = 'ordinary' | 'extraction-review' | 'satellite-update' | 'rendered-review';
export interface UnitOutcome {
  unit_id: string; kind: UnitKind; disposition: UnitDisposition;
  request_id: string; attempt_id: string; artifact_revision: Record<string, string>;
  input_revision: string; evidence: { log_path: string | null; result: string | null; outputs: string[]; findings: string[]; family?: string; representative?: string; sampled_scope?: string[] };
  recorded_at: string;
}
export interface OutcomeStore { schema_version: 1; requests: Record<string, { phase: string; manifest_path: string; units: Record<string, UnitOutcome & { attempts: AttemptRecord[] }> }> }
export function requestIdFor(manifest: { blueprint: unknown; output_dir?: unknown; units: unknown }): string
export function outcomesPath(manifestDir: string): string            // <manifestDir>/unit-outcomes.json
export function readOutcomes(manifestDir: string): OutcomeStore      // {} when absent
export function evaluateAttempt(handoffPath: string, logPath: string | null): UnitOutcome[]
export function unfinishedUnits(manifestDir: string, manifest: { units: unknown[] }): Set<string>
export function unitStatus(manifestDir: string, unit: { unit_id: string }): 'complete' | 'pending'
```

Semantics:

- `evaluateAttempt` reads the handoff JSON, resolves `inputs.manifest_path`, loads or creates the store at `outcomesPath(dirname(manifestAbs))`, computes `request_id`, then evaluates every `work.items[].unit_id`. `logPath === null` or `parseLogFacts` throwing `UnresolvedLogFacts` → all units `unresolved`, attempt still recorded. Facts parse clean → map `units[]` results per the rule in §2.1. `artifact_revision` = `{path: sha256}` over `outputs[]` ∪ `path` (skip missing files; a `done` unit whose output is absent becomes `unresolved`). `input_revision` = sha256 over `{spec_path content, context_paths contents, manifest unit_id}`.
- `kind` derivation: manifest `skill === 'dev-extract-batch'` + `review_only` → `extraction-review`; skill `write-satellite-batch` + `review_only` → `satellite-update`; skill `test-rendered-satellite-batch` → `rendered-review`; else `ordinary`. For `rendered-review`, add `peerHashes` (the `compared_with[].capture_manifest_hash` set) into `input_revision`; validate the artifact with the review-record schema and require `result === 'pass'` for complete.
- Write the store atomically (tmp+rename). Never delete records.
- `evaluateAttempt` does not throw for a missing store/manifest mismatch with `request_id`: a different fingerprint starts a fresh `requests` entry (the old stays).

**Create `.claude/hooks/tests/unit-outcomes.test.ts`:** temp dirs under `$TMPDIR` (mkdtemp), write minimal manifest + assignments + handoff + log fixtures (no hook state needed — pass context explicitly inside the module). Cover §2.1–2.8 including the voided/kept pair and the two-attempt combine.

## 5. Do-not, reasons and exceptions

- Do not touch `log-facts.ts`, any SKILL.md, `batch-lane.ts`, `batch-size-fit.ts`, `prepare-briefs.ts`, `satellite-review-records.ts`, `skill-completion.ts` — later units own those; a needed signature change is a mismatch return.
- Do not add YAML deps; hand-serialize or use the existing `js-yaml`/`loadYaml` helpers already imported by `batch-lane.ts`.
- Do not read `.env*`, never touch hook state files.
- No classes; match `_shared/scripts` style (exported consts/functions, strict types, no `any`).
- A conflicting requirement returns a mismatch with evidence, not a scope change; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` in the worktree (480ms; needed for real imports in tests).
2. Read the read-first files; write the test file red for §2.1–2.8.
3. Implement `unit-outcomes.ts` green.
4. Deliberate-break proof: flip `done`→`unresolved` mapping, confirm red, revert.

Advisory size: ~3 files, under 60 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u1 && AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun test ./.claude/hooks/tests/unit-outcomes.test.ts`

## 8. Done-when, evidence and report

Green test output pasted; commit on the worktree branch (`git add` only owned paths, commit message `feat: unit outcome evaluator core (U1)`); report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
