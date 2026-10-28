# Rebuttal C: merge-verify-time merged map

Disagreements only. Evidence tiers as in map-C: T1 measured log/jsonl, T2 source or map-C.md inspected/written 2026-10-28, T3 estimate.

## Evidence

none

## System view

- Missing: R4, the timeout ratchet. Two tests carry 900,000 ms timeouts with a comment normalizing minutes-long live runs, so the next minutes-long test needs no argument. (T2, map-C.md R4; `site-design-chain.test.ts` and `site-nav-routes.test.ts`, 2026-10-28.)
- Missing: why a red attempt costs a full verify. Rest lanes run `--sequential --no-exit-on-error`, so an early script failure does not stop the chain renders; only the cheap/core stage boundary short-circuits. The merged R3 states the cost without this mechanism, and the mechanism is what a future fail-fast chart would change. (T2, map-C.md R3; package.json rest lanes and `run-verify-stages.ts`, 2026-10-28.)

## Options per fork

- Fork 2: "A 'dist hash', same intent" glosses a material difference. My pick binds build input hashes, checkable before the audited pass with the existing `currentBuildInputHashes`; I rejected dist-hash binding because the evidence is consumed during the audited render, before that pass's final dist hash exists. Same strength, different plumbing, and the plumbing decides whether refusal can happen up front. (T2, map-C.md D2-O2/O3; `render-sites.ts` evidence flow, 2026-10-28.)
- Fork 5: misattributed to C. "Pool scheduler rejected for now (A,C)" — map-C never mentions a pool scheduler. My D5 rejected splitting lanes while keeping live tools, and `bun test --parallel` for `test:satellite-network`. No C position on a pool scheduler exists to merge. (T2, map-C.md D5, 2026-10-28.)
- Fork 6: misattributed to C. "Per-script duration history (B suggests; A,C put it with akrogon, off route here)" — I rejected it outright as a cheap-stage check because `verify-runs.jsonl` is generated state and cannot attribute a cost increase to the leaf being checked. I did not route it to akrogon. (T2, map-C.md D6-O3, 2026-10-28.)
- Fork 6: my written target is misstated by omission. It was two numbers: merge verify ≤ 5 min and no single merge-lane script over ~60 s without a recorded reason. The per-script half is the part that catches the next `chainRunBuild` before it becomes the lane. (T2, map-C.md D6-O2, 2026-10-28.)
- Forks 4-6: missing link to E8 and to the rest-b ceiling. My projections were T3 estimates, and they carry a hard consequence the merged map drops: after recordings alone, verify is rest-b-bound at 255 s + cheap 14.5 s ≈ 4.5 min (T1, latest merge log, 2026-10-28), so any under-4-min target requires the lane rebalance, not just fork 1. Decisions on forks 4 and 6 that ignore this will mis-set expectations. (T1/T3, map-C.md section 1, 2026-10-28.)

## Pitfalls

- Missing: a renderer or lighthouse version bump invalidates all three recordings at once, by design, and the bump leaf must budget the re-record. Without this stated, the first version-bump leaf meets it as a surprise red. (T2, map-C.md P3, 2026-10-28.)
- Missing: the pinned fake exiftool version string is the same fake-evidence class F2 rejected, harmless only while chain sites carry no photo evidence; the capture set should carry a real exiftool recording. The merged map's fork 1 and pitfalls never mention exiftool. (T2, map-C.md D2; `chainRunBuild` exiftool pin, 2026-10-28.)

## Missing sections

- "The issue fixed yesterday" is absent. The merged map never resolves F2 (cutover review-B, fabricated audit evidence) against bun-test isolation, and never states the explicit rejection that matters operationally: removing `--isolate` saves nothing on the critical lane (T1, E4) and reopens cross-file stub leaks. The operator asked for this identification by name. (T2, map-C.md section 4, 2026-10-28.)
- The leaf split is absent. No merged L1/L2/L3 or equivalent ordering exists, so the same-file sequencing (recorded evidence before determinism-child change, lane rebalance after new numbers) is undecided in this file. (T2, map-C.md section 6, 2026-10-28.)

## Points where slots differ: final positions

- D-a: No extra current-build browser/font check; input-hash plus tool-version binding already proves the recording measured this dist, the audit's other checks still run real on every merge, and an added browser check reintroduces gate cost and environment dependence for no named defect class.
- D-b: Under 4 min as the expected outcome after lane rebalance, ≤ 5 min plus ~60 s per script as the written guardrail; under 4 must not be the guardrail itself until E8 replaces my T3 projection with a measurement.
- D-c: Filter chain steps inside child run 2; moving the steps out of the runner is a larger restructure of step registration and ownership for zero extra evidence over the filter.
- D-d: Separate cheap-stage guard test; fail-closed replay only protects the `chainRunBuild` path, while the guard catches any future merge path that reaches live tools, and it fires at leaf time where the cost is created.
