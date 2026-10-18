# Proof cases

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. A prerequisite leaf, forms-capture-cases, adds case selection to the existing wiring proof (`run-formspark-build-wiring-proof.ts`) for the always-write empty case and the first-form status case, with a good and a broken case. Both cases seed a ready receipt and make no provider writes (B, A).
2. shown-prop-coverage and deferred-form-action recapture through the existing composition recorder (`record-composition-spine.ts`) and wiring proof. The recorder's fixed consumer is a named shared resource, so its captures run one after another (B).
3. satellite-no-inert-form uses the full satellite replay, which waits on the same pending Sonnet 5.5 high launch probe as satellite-plan-fit.

## Proofs
- 2026-10-17T21:21Z, A: `claude -p --output-format json --model claude-sonnet-5-5 --effort medium "Reply with the single word READY." --allowedTools Skill` in a fresh scratch git folder. Identity: operator's local Claude Code login. Claude Code 2.1.302. Exit 0, is_error false, result READY, 2568 ms, $0.078. Folder removed. Limits: proves the launch flags of the wiring proof and composition recorder (`run-formspark-build-wiring-proof.ts:73`, `:857`, `record-composition-spine.ts:63`) on this host, not a skill run or output quality.

## Correction 2026-10-17, after [B's leaf review](../slots/leaf-review-B.md) F1-F3
1. forms-capture-cases also adds a read-only request boundary that refuses provider mutations before sending, proved with a synthetic attempted mutation, because the call-log shim forwards after logging (`lib/fetch-call-log-shim.ts:54-61`) (B).
2. It adds a third case, `real-site-form-marker`, since `real-site-form` always submits (`run-formspark-build-wiring-proof.ts:1532`) and plants the final endpoint (`lib/blueprint-fixture.ts:91-101`). deferred-form-action now depends on it (B).
3. Case names follow the runner's `real-` prefix (`:943-945`). The fresh empty case is `real-landing-noform` (B).
