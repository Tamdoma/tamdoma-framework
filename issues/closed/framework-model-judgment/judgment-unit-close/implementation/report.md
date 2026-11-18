# Report: judgment-unit-close

Serial-solo implement run (plan's waves each hold one unit). Base: `7aa04d702b` (refreshed from `bd7136c98c`). Head: `c2f329c475`.

## Changed files

- `.claude/workflow/orchestrator/parallel.md` — one indented paragraph appended to the **Finalize** bullet under `### The Batch Model`: a unit whose work is a model's choice reports `done` and writes its declared output; "nothing applies" is a written output; choice, reason and evidence weighed sit in the declared output (or the log body outside `findings`), never only in log `findings`, never through `failed`, a gate finding or residue; a `done` unit's findings never excuse a live gate finding; review units report findings as today. Runtime mechanics only (plan D1/D2).
- `.claude/hooks/tests/phase-close-obligations.test.ts` — two cases: `a clean dispatch with a done unit carrying findings closes without an operator answer` (seeded record → real `completeDispatch` → spawned `advance-phase.ts` exits 0 with the recorded leftover problem unaccepted) and `a done unit whose declared output is missing refuses the close` (exit 1 naming `u2`). Committed first, `Test-Change` trailer (plan's criterion-2 fixture; test file committed before product edits).

## Commits

- `918b9ec362` test: a clean done-with-findings dispatch closes; a missing declared output refuses (rebased onto 7aa04d702b)
- `c2f329c475` docs: batch units report model choices as done with a written output

Refresh record: prior base `bd7136c98c` → new base `7aa04d702b` (origin/main); prior head `1569a1f1a` → rebased head `918b9ec362`; docs commit `c2f329c475` on top. Clean, no conflicts.

## Criterion 3 answer

A `done` unit with non-empty `findings` in a dispatch with no failed unit does **not** stop for an operator answer. Evidence:

- `recordLeftoverProblems` (`.claude/hooks/posttool/skill-completion.ts`) opens one `kind: 'leftover'` triage problem per unit with findings on any successfully read log; the criterion-2 case asserts the problem exists (`obligation: u2`) and its disposition is not `accepted`.
- `triageRefusals` (`.claude/workflow/scripts/advance-phase.ts`) skips a leftover problem whose log no live *failed* dispatch references (`isStaleLeftover`); the clean dispatch's leftover is skipped and the close advances — exit 0, `units -> review`.
- `.claude/workflow/orchestrator/residue-triage.md` records acceptance only through an operator answer; nothing in the close path requires or records one for a clean dispatch's unit findings.
- The criterion-1 passage matches this answer (strengthened under B F1, `0934d4911`): it states the choice is never the close signal, that a `done` unit's findings never excuse a live gate finding, and now explicitly that those findings open a leftover problem record which is unblocking at close when the dispatch has no failed unit — needs no operator answer — while a dispatch carrying a failed unit keeps it as a close-refusing obligation. Step 8 names the same exception.
- Corollary for the door: no code change is needed; the observed behavior (no stop) is what the passage documents.

## Recording/checksum answer (design's model-facing open)

No recording or checksum pins `parallel.md`. Consumers naming the path: `.claude/hooks/validation/validate-parallel-execution.ts` (block/warning messages pointing designers at the runbook), `.claude/hooks/tests/batch-scripts.test.ts` (`every doc log-path example …` spec-path lint over a doc list — checks `/.spec/…` examples are allowed paths, not content identity) and comments in `.claude/hooks/tests/finished-site-review.test.ts`. No `record-*` script, frozen mirror or content hash consumes the file. No re-record needed; none was granted.

## Proofs

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 2 | `akrogon run-check --name phase-close-obligations -- bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts` | `c2f329c475` | exit 0, 12 pass 0 fail — `check phase-close-obligations: 0 implementation/check-phase-close-obligations-1794936238036-1590022.log` |
| 1 | no command: model-choice record read by the reviewing seat (standing-design model-choice line); the passage is the parallel.md diff at `c2f329c475` | `c2f329c475` | for review |
| 3 | statement above; function support is the criterion-2 green run plus the code trace cited | `c2f329c475` | stated |
| targeted | `akrogon run-check --name batch-scripts -- bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` (lint that lists parallel.md) | `c2f329c475` | exit 0, 47 pass — `check batch-scripts: 0 implementation/check-batch-scripts-1794936246534-1592476.log` |
| checks | `akrogon verify` | `c2f329c475` | `verify leaf c2f329c47563335d9527da8f2e5fc5a6015a927a: green` |

## Notes for review

- Criterion 1 carries no wording test by design (model-choice record); B reads the passage as a phase designer.
- The fixture's leftover problem stays recorded and unaccepted in test state — it demonstrates the recorded-problem/non-blocking split, which the passage and this report both describe.
- check.fix repair (B F1, handed to A as recorded model choice): before `c2f329c475`, after `0934d4911`. The former known limitation is removed: the passage and Round Dispatch Protocol step 8 now state the recorded-but-unblocking distinction. Proof on `0934d4911`: `akrogon run-check --name batch-scripts -- bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` → exit 0, 47 pass (`check batch-scripts: 0 implementation/check-batch-scripts-1794936590848-1775788.log`); `akrogon verify` → `verify leaf 0934d4911a203ca5154f2e5b2377a3e10986c3ed: green`. The repair touched only `parallel.md`, so criterion 2's proof inputs are unchanged and its `c2f329c475` green run stands. plan.md carries a dated `## Implementation notes` line for this refinement.
- No env vars, grants, paid calls or live operations used.
