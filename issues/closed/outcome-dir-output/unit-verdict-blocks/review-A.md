# Review A: unit-verdict-blocks

Base: `7addeb478897f7af827d9ad419cae3697520c6c1` — Reviewed head: `7e022facbab5e3c5330c1654cf1fc478afe2b172`

## Verification evidence

- `verify leaf 7e022facbab5e3c5330c1654cf1fc478afe2b172: green` — `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/unit-verdict-blocks/implementation/check-cheap-1795578688671-2273685.log`
- Criterion proofs (T-A..T-C, T-E, T-H, T-I0, T-I1): `check green-unit-verdict-blocks-v3: 0 .../implementation/check-green-unit-verdict-blocks-v3-1795578427879-1693542.log` — 7 pass, run after the final fixture correction.
- Evaluator proofs (T-F1..T-F5, T-G1..T-G3): `check green-unit-outcomes-eval-v2: 0 .../implementation/check-green-unit-outcomes-eval-v2-1795578512630-1712698.log` — 36 pass, run after the final edit of that file (the T-F3 expectation correction).
- Adjacent pins: `check green-adjacent-suites: 0 .../implementation/check-green-adjacent-suites-1795578526728-1715747.log` (99 pass), `check green-satellite-declared: 0 .../implementation/check-green-satellite-declared-1795578528598-1742067.log` (2 pass).
- Full hook suite on the implementation: `check green-hooks-selftest: 0 .../implementation/check-green-hooks-selftest-1795578649783-1947190.log` — 5971 tests, 0 fail.

Proof-currency check: the green run of `unit-verdict-blocks.test.ts` (v3) postdates the lane-split fixture edit, and no edit to that file followed it; the green run of `unit-outcomes.test.ts` (v2) postdates the T-F3 expectation correction, and no edit followed it. `akrogon verify` ran on the committed head. No planned test is skipped, filtered or disabled.

## Judgment against plan, design and brief

Every plan decision landed as written or as its implementation notes record:

- D1/D2: `artifactBytesAt` routes every declared-output read in `evaluateUnits` (revision read through `readArtifactBytes`/`artifactRevisionFor`, `domainCheck`'s empty read through the same, both pinned page-unit reads), the `revisionsMatch` artifact-hash leg reads softly, and the directory label `<path> is a directory, list its files` is produced in `artifactRevisionFor`'s missing list. Inputs stay strict — `inputRevisionFor` defaults to `fileBytes` and T-F4 proves the ENOTDIR throw aborts with nothing recorded. Input reads were never in the brief's scope ("every read of a declared output"), so the soft-read boundary is correct.
- D3/D8: the eval-throw hard-break call is deleted and its message joins `unitOutcomeEvidence` verbatim; the done/not-complete comparison hooks into the `readLogFacts` parse; the `UNIT_OUTCOMES` verdict leg sits after the signal legs and before the gate classes; evidence ordering in the composed `failureEvidence` is signal → unit → gate, matching the design's "ahead of the gates" without reordering the pre-existing classes.
- D5: the same-key rule matches the store rule verbatim — append only when no key attempt completed and the disposition moved from the latest of that key. The mirror-move consequence is exactly what criterion 6 requires: a redelivered output under an unchanged log appends and the mirror follows the new complete attempt (proven by T-E/T-G1).
- The satellite-network deletion is the one false expectation the design named, removed with its dead fixture parameter; the header edit matches. T-F4 in the leaf's own evaluator file replaces the strict-raise coverage the deleted header line described, so no documented behavior lost its proof.
- Docs: no `AREA.md` is in the diff. I opened `.claude/hooks/AREA.md` (the doc covering the changed surfaces): it documents gates, baselines and state but makes no claim about verdict codes, hard breaks on eval errors, or directory reads, so no documented behavior changed and no claim is wrong after this leaf. One line, per the review rule: no documented behavior changed.

Trace checks I ran beyond the tests:

1. **Combined signal + unit defect**: when a terminal signal coexists, `failureEvidence` composes to the signal line alone — see Nit N1.
2. **Recheck replayability**: `attemptEvidenceClear` (`residue-triage.ts`) gates on attributed non-break problems; the unattributed problem the block writes clears only through the passing replay, and T-E/T-I1 prove both close paths end-to-end through the real recheck and advance-phase children.
3. **Gate consumption on a unit-blocked completion**: gates still run when unit evidence is the only defect (the `gateExcused` coexistence clause), and consumption does not retire unexcused failed findings — pre-existing behavior shared with every blocking class; a recheck after the unit repair still sees the gate's findings. T-H proves the excused arm end-to-end.
4. **Store invariants**: `combineDisposition` unchanged — a unit any attempt completed reads complete; the new rule only adds attempts to uncompleted keys, so `close-lost-stop` criterion 3's "a later complete attempt leaves every unit complete" reading is preserved.
5. **determinism of the same-key rule**: same fingerprint means same log bytes, so a same-key re-evaluation's disposition can differ only through disk drift — exactly the redelivery case the rule exists for; the `latest-of-key` reading collapses to `latest-overall` in every reachable case.

## Findings

### Nits

- N1 — When a completion carries both a terminal signal and unit evidence, the dispatch record's `failure_evidence` holds the signal line alone; the unit evidence reaches the record only in the blocked verdict's detail (which `finalizeDispatchRecord` does not store as a separate field). Concern: evidence completeness on a combined-class record. Deferred because the verdict ordering (signal legs ahead of unit outcomes) is the design's explicit choice, the outcome store holds the same missing entries the evidence would repeat, no consumer reads `failure_evidence` for unit entries, and every replay path (recheck, re-dispatch) re-derives the defect from a fresh evaluation. Promotion evidence: a consumer that needs the unit entries from the record of a signal-blocked completion.

No Fixes.

## Verdict: nits
