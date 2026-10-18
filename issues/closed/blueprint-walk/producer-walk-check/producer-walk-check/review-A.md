# Review A — producer-walk-check

Base `10aa51d88`, reviewed head `51922adcf` (commits `0a2802017` tests+fixtures, `51922adcf` validator).

## Evidence

- `verify leaf 51922adcf…: green` (receipt `implementation/check-cheap-1792304299501-1226948.log`); `hooks:selftest` 4252/0 (`check-hooks-selftest-1792304225823-1178846.log`); targeted suites re-run on head: `check-pwc-bindings-1792304267747-1224821.log` 20/0, `check-pwc-spine-1792304269624-1225925.log` 5/0.
- Diff read in full against plan D1–D7, brief done-criteria, design exclusions. Docs: `.claude/hooks/AREA.md` still accurate ("validation/ holds validators" — generic, no documented behavior changed); no index pointer names this validator. No `Test-Change` trailer missing: test commit `0a2802017` carries two.
- Live walk output confirmed by hand: 8 `PRODUCER_PHASE_MISSING` findings all trace to real route/base-required keys with no in-walk producer (landing `ia_path`/`content_path`, technical-seo-fix `redirect-rebuild` route-required keys).

## Findings

### Fix

**F1 — `BLUEPRINT_KEY_MISSING` enforcement silently dropped for variant-required consumer inputs.**

- Location: `checkProducerConsumerBindings` blueprint violation gate (`validate-producer-consumer-bindings.ts`) now restricts to `manifest.required` only.
- Realistic source: a maintainer edit removing `schema_recommendations_path` (or `component_library_path`, `writer_content_path`, `analytics_config_path`) from a website blueprint's `dev-build-astro` phase `inputs:` block — the exact class of edit this check exists to catch.
- Consequence today: those keys are required by `dev-build-astro`'s `when: {blueprint: [local-business-website, national-brand-website, ecommerce-website]}` variant (SKILL.md:126-147), not by base `required`. A website blueprint that drops the binding now passes the live scan clean; the consumer's draft then stops `MISSING` at run time on `build-verify`/page-assembly gates. The old all-phases enforcement caught this; the new gate under-enforces the declared contract for variant-scoped required inputs.
- Gap hit: the producer-side binding check loses coverage for variant-required keys while still claiming `violations` semantics; criterion-1 "every shipped blueprint passes" stays green with a binding missing.
- Repair shape: requiredness per (blueprint, phase-route) — base `required` plus `variant.required` for variants whose `when` is statically determinate and matching, using the same `variantConditionIsDeterminate`/`variantConditionMatches` helpers the walk check already has (they handle unqualified `blueprint` names via split). Optional keys stay exempt; undeterminable variants do not compel.

### Nits

**N1 — First-occurrence `indexOf` in ordering check.** `consumingIndex`/`producerIndex` use `phaseSkills.indexOf`, so a repeated consumer skill with an interleaved producer (`[consumer, producer, consumer]`) reports `PRODUCER_PHASE_AFTER` on the second consumer even though a producer precedes it; a self-producing same-skill pair is also treated as satisfied (left edge is `==`, not `<`). No shipped blueprint contains that shape today (all findings verified real); deferred because the fix needs per-index iteration (`input.phases.indexOf(phase)`), and promoting evidence is a blueprint declaring the repeated shape.

**N2 — Duplicate violation emission.** One binding defect emits a `CONSUMER_INPUT_UNDECLARED`/`CONSUMER_ROUTE_UNKNOWN` entry per (blueprint, phase) the consumer appears in — one bad consumer key on a fleet-wide skill produces N identical violations. Reproduction: the live scan before the manifest fallback landed emitted 100+ entries for one underlying declaration. Deferred: violation count is not asserted anywhere and dedup loses per-phase naming. Promotes if report consumers need a deduped count.

## Verdict

`fix` — F1 is a contract-enforcement regression introduced by this leaf's widening of routing coverage.
