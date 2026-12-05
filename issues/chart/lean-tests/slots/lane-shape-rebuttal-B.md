# lane-shape rebuttal, slot B (2026-12-05)

## 1. Merged lines to correct

- R1. "Criterion lower wall time stays (B P2, C, D)" is the opposite of my P2. Serial emdash can raise wall time, since it runs `--parallel=4` today. I pass on the before and after record, not on "lower". C and D ask for end-to-end timing under the V1 quota, which I accept.
- R2. "A top-level stage, which `lanePlanFor` already parses" holds only when `TAMDOMA_VERIFY_JOBS` is set. `runStages` calls `lanePlanFor` behind `laneLimit === null ? null`. Unset, a top-level stage is one child.
- R3. Same line, two costs of a third top-level stage. `runStages` stops after a red stage, so heavy tests do not run when core is red, and a leaf finds their failures one round later. The stage also runs after core instead of beside it, so wall time is the sum. That makes R1's "lower" harder.
- R4. C's 412 includes the four files `hooks:selftest` ignores. The lane holds 408.

## 2. Q2 pick: unchanged

No leaf owns the split now. C's 40 and my 27 differ by rule strictness, and both are small. The 112 files whose imports stay inside `.claude/hooks/` hold 79 s of 377 s, so 40 files hold less. A lane keyed on `.claude/hooks/` also re-runs on 237 of 398 lands. C's own missing question, a time floor, points the same way. Measure per file in V3's ledger first.
