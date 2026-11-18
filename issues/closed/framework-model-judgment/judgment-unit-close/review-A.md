# Review A: judgment-unit-close

check.review, slot A, blind. Base `7aa04d702b`, reviewed head `c2f329c475`. Diff: 2 files, +71/−1.

## Verification evidence

- `akrogon verify` on `c2f329c475`: `verify leaf c2f329c47563335d9527da8f2e5fc5a6015a927a: green` (run this pass).
- `akrogon run-check --name phase-close-obligations -- bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts` on `c2f329c475`: exit 0, 12 pass — `implementation/check-phase-close-obligations-1794936238036-1590022.log`.
- `akrogon run-check --name batch-scripts -- bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` on `c2f329c475`: exit 0, 47 pass — `implementation/check-batch-scripts-1794936246534-1592476.log`.
- `Test-Change` trailer on `918b9ec362` cites plan + reason, correct path, single-line trailer block.

## Criterion reads

- **Criterion 1 (model-choice record):** the passage sits in the **Finalize** bullet (plan D1 spot), is indented as continuation of that bullet, and states each required clause: `done` + declared output; "nothing applies" as written output; choice/reason/evidence in the declared output or log body outside `findings`; never `failed`/gate finding/residue as the close channel; `done` findings never excuse a live gate finding; review findings unchanged. Runtime mechanics only; standing line not restated. Read as a phase designer: the routing instruction is unambiguous and the promised close semantics match `unit-outcomes.ts` + `advance-phase.ts` as traced in plan D4.
- **Criterion 2:** the two new cases drive the real `completeDispatch` (opens the leftover problem, asserted present and not `accepted`) and the real spawned `advance-phase.ts`: clean `done`-with-findings dispatch exits 0 `units -> review`; the missing-output variant exits 1 naming `u2`. Assertions target literal process output and triage state, never model text. Test committed before the product edit with trailer.
- **Criterion 3:** `implementation/report.md` states the answer (no operator stop) with cites to `recordLeftoverProblems`, `isStaleLeftover` and `residue-triage.md`, and records the passage match. Matches my own trace.
- **Design exclusions held:** no unit-outcomes/log-facts/residue-triage/advance-phase edits, no LESSONS.md, no excluded test file, no wireframe-revamp names.
- **Docs:** one behavior-doc change (`parallel.md`); no AREA.md in the diff; no other doc's claims go stale — no documented behavior changed beyond the edited passage.

## Findings

### Nit N1 — "records residue" reads broader than the mechanism

The passage's "a quality call never makes a unit `failed`, creates a gate finding or records residue" is literally about the choice's close channel, but a phase designer could read it as "a `done` unit's findings create no residue state". `recordLeftoverProblems` does open a `kind: leftover` triage problem for such findings (the criterion-2 fixture asserts exactly that record exists). Reproduction: the new case's `readTriageProblems()` filter returns the problem. Deferred because: the operative rule (the choice is never the close signal; nothing refuses) is correct and criterion 3's answer documents the recorded-but-nonblocking split; no close behavior is affected. Promotion evidence: an operator being stopped by such a problem at close, or a report of a designer misreading the triage list.

## Verdict: nits

No Fixes. `akrogon phase judgment-unit-close merge --slot A --verdict nits`.
