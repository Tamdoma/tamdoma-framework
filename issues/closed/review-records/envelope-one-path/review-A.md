---
verdict: nits
slot: A
phase: check.review
head: e6c25eceba
base: bb97317f0b
---

# Check A

**Verdict: Nits.**

## Findings

- Nit: `run-satellite-update-replay.ts:2230` still reads the rendered-review envelope through a literal `path.join(paths.artifactRoot, '08-review', 'repairs.json')`; every other rendered-envelope consumer derives `reviewEnvelopePath`. Path-equal today; a future path change would break this replay silently. Cosmetic, does not block.

## Criteria check

| Criterion | Verdict | Evidence |
|-----------|---------|----------|
| 1. `networkArtifactRoot(id)/08-review/repairs.json` is the writer's only path | Pass | `verify-rendered-review.ts` writes via `reviewEnvelopePath(networkRoot)`; T1a case proves a blueprint-shaped handoff (`deliverable_dir`, no `report_dir`) lands the canonical file and none under `_variant-review` |
| 2. No stale envelope survives a HALT | Pass | `rmSync(reviewEnvelopePath(networkRoot), {force:true})` runs first; T2 halts a rerun (SITE_REVIEW_STALE) and asserts the canonical file is gone |
| 3. `reviewEnvelopePath` exported and readers derive from it | Pass | `network-paths.ts` exports it; `satellite-review-records`, `gather-network-state`, `discard-update`, `satellite-trial-ledger` all call it; `gateReceiptDirs` prefers `path.dirname(reviewEnvelopePath(...))` for bound `network-review-verify` handoffs |
| 4. Gate log stamp counts designed repairs | Pass | stamp writes `repairs: envelope.repairs.length`; T4 asserts 2 (the 2 design-blocked rows), not `blocked_pairs.length` (1) |
| 5. `inputs.network_id` is the only network id source | Pass | CLI takes one arg; `readGateHandoff` refuses missing/non-string `inputs.network_id` INVALID_GATE_HANDOFF; T5a covers both shapes; subroutine inputs reduced to `gate_handoff_path` |

## Verify summary

`akrogon verify` green at `e6c25eceba` (implement evidence); review re-ran the three focused bun files — 76 pass / 0 fail (`check-review-a-targets3-*.log`).

## Design exclusions

Confirmed: `advance-phase.ts` membership check unchanged; shared `gateRunDir` signature unchanged (ledger kept a local canonical-first `gateRunDirOf` for `network-review-verify` only, per plan D8); no `batch-lane` change; `parallel.md` untouched; no `reviewEnvelopePath` param on `gateRunDir`/`resolveRepoPathField`.

## Test-Change audit

Every test-file edit sits in `623c5f84a7` (new cases + expectations, trailers present) or `a3dff69e71` (call-site adaptation for the one-arg signature, trailer states no expectation changed). No worker commit edits a test expectation.

## Grant and count lines

report.md carries the grants (`run-fixtures.ts`, `rendered-pairs-test.ts`, `satellite-review-spine.test.ts`, `verify-rendered-review.test.ts` test-file writes were exercised at implement; this review writes code nowhere). Worker count lines (3 workers) match the report.
