# Review B: worker-identity-replace

Date: 2026-10-27. Phase: check.review. Verdict: **ready**.

Base: `8d960a4616dfd261e9e10b00b35160f2b9133134`.
Reviewed head: `17dccc7ef1ae5e926b4e42b7d02e09cb6fcfefcf`.

## Findings

No Fixes or Nits. Reviewed the complete four-file diff against the brief, design, plan and implementation report, without reading the peer review. The standing dissent about preserved work identity is excluded by the locked design and is not a finding.

Worker identity now comes from both handoffs in the cross-window break and failed-record scans. Blueprint, phase, unit coverage and ordering restrictions remain. Both live dispatches and preserved attempts pass completion outcome into eligibility. A blocked completion without failure evidence cannot replace or supersede, while accepted-current attributed residue still can. The planned rerun eligibility widening and removal of the preserved launcher fallback match D3 and D4.

No documented behavior changed. Read `docs/reference-index.md`, both affected area entry points, and the residue-triage, HALT and parallel-dispatch contracts. The existing same-worker supersession contract now works through pooled launchers. No `AREA.md` is changed or deleted, and no lesson line is changed.

## Criterion evidence

| Proof | Result |
| --- | --- |
| C1: pooled-slot break replacement and worker/blueprint/phase/unit/unfinished negatives | The decision suite covers the pooled-slot success and worker, phase and partial-unit refusals. Existing residue-verdict tests cover other-blueprint and unfinished/failed/missing replacement refusals. |
| C2: blocked candidates in either window, accepted residue preserved | Both blocked-no-evidence cases refuse. The blocked-with-accepted-residue case passes. |
| C3: failed-record supersession | Decision tests cover another pooled slot, blocked plain/units candidates and preserved-attempt handoff identity. |

Read back the saved logs with `akrogon log`. No proof input changed after the final green runs. The report's `./.claude/...` test paths resolve to the same files named by the plan. Neither the planned runners nor their configuration were skipped, filtered or disabled in the diff. The deliberately filtered mutation run supplements the complete unfiltered suites.

```text
check residue-verdicts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/worker-identity-replace/implementation/check-residue-verdicts-1793134836047-1704528.log
check phase-advance-decisions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/worker-identity-replace/implementation/check-phase-advance-decisions-1793134836456-1704655.log
check hooks-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/worker-identity-replace/implementation/check-hooks-typecheck-1793134781212-1670762.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/worker-identity-replace/implementation/check-cheap-1793134868138-1712500.log
```

Results: 15 residue-verdict tests and 96 phase-decision tests pass. Typecheck passes. The configured cheap log names the exact reviewed base/head and completes its runners, including hooks typecheck. The implementation report records `akrogon verify` green on the reviewed head. Reused this current evidence instead of rerunning unchanged checks.

Red-first evidence was also read back: `check-residue-verdicts-full-1793134601813-1636850.log` has the two intended failures, and `check-phase-advance-decisions-full-1793134604201-1637107.log` has the six intended failures. `check-deliberate-break-1793134791264-1672092.log` shows the pooled-slot regression failing when launcher comparison is restored. The subsequent complete green runs follow that discarded mutation.

## Test-Change trailers

Both existing test files match the installed `src/test-files.ts` path rule. Commit `b24b8e10bf148e31d6363c78de910fa417690dc4` carries:

```text
Test-Change: .claude/hooks/tests/residue-verdicts.test.ts — three hard-break cases: a completion_outcome 'blocked' candidate with no failure_evidence replaces no break on a newer or the same window; a blocked candidate with all residue accepted still replaces
Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts — decide-level cases: pooled-slot break replaced by same-worker run under another slot; same-slot/other-worker, partial-units and other-phase guards; failed pooled-slot record superseded by handoff-skill match; blocked-no-evidence supersedes nothing on plain and units paths; preserved attempt names its worker by handoff skill
```

Accepted: these additions map to brief criteria 1–3 and the design's consequential negatives. No old assertion, fixture or recorded output was changed or deleted. The other commit changes product code only and needs no test trailer.

## Review traces

```text
check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/worker-identity-replace/implementation/check-review-b-diff-1793134909301-1722778.log
check review-b-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/worker-identity-replace/implementation/check-review-b-docs-1793134925379-1725936.log
```

These logs were read back with `akrogon log`. Final working-tree and index diffs are empty, and HEAD is unchanged. Exploratory searches returning no match were not failed product checks. No code was edited, no commit was made, and no new live action or grant was needed. There are no operator actions or reusable Nits to record.
