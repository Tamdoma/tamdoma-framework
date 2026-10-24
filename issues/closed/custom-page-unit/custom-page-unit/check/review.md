# Check: custom-page-unit

## Verdict: Changes requested

## Summary

The custom-page unit ships complete: `map-unit-types.ts` maps and refuses correctly (verified live on a synthetic IA beyond the templates: `/about/` still URL-binds, `/careers/` is refused, `/shop/` maps with correct `has_child_pages`), the subroutine/registrations/docs are consistent, the fixture IA and plants were re-grounded, and every spine stage replays green on re-recorded artifacts. One defect in `check-writing-pages.ts` widens the new `sections: null` acceptance beyond the contract.

## Approach

Read `map-unit-types.ts` against real-input edge cases (SECONDARY-without-URL, `/careers/`, `/about/`, custom under custom); executed `parseIaRows`/`mapRows` on a synthetic hierarchy not covered by the templates; read the new subroutine against `kit/contracts.md` and `extract-unit-specs.md` Step 4; diffed every test adaptation in `client-voice-spine.test.ts`, `inject-context.test.ts`, `validate-handoff-schema.test.ts`; reviewed the two checker fixes; checked recording ordering (`recorded_at` asserts) and the re-bound plants.

## Out of Scope

- `review-plants.ts` refactor or new plant kinds
- New map-unit-types flags, slug schemes, or table-position fallbacks
- Recorded-input parity for `verify/website/` (no test requires it; N2)
- `unit_id` last-segment collision behavior (pre-existing slug class; N3)

## Labels

- Zone: none — a non-UI, single-skill area
- Urgency: `time`
- Intensity: `fresh`
- Weight: none

## Findings

- F1 (Fix): `readSpec` accepts `sections: null` for every unit type — `.claude/skills/test-verify/scripts/check-writing-pages.ts` `readSpec` and `structureIssues`. The contract (`contracts.md` custom-page block) permits `sections: null` only for `unit_type: custom-page`. Pre-leaf, a wireframe-bound spec missing `sections` threw `MISSING_INPUT`; now it returns `sections: []` and `structureIssues` silently skips section order and membership coverage. A `service-page` spec where prep dropped wireframes (extract-unit-specs' own documented "set field to null with a note" path) yields zero coverage findings instead of a halt. B repairs this — see Repair brief.

## Non-blocking Nits

- N1: `map-unit-types.ts` `Flags` interface comment says `--has-ecomerce` (three e's); the flag itself is `--has-ecommerce`. `.claude/skills/write-content/scripts/map-unit-types.ts` line ~36.
- N2: `verify/website/` was recorded before the grant-3 `review/website/` recapture, so its restored inputs are the superseded review `after/`. No test requires parity and the freshness ordering holds, but a reader comparing restored inputs to current `after/` will see older text. Documented in `implementation/report.md` already.
- N3: `mapRows` derives `unit_id` from the last route segment only; two CUSTOM pages sharing a last segment (`/services/injectables/`, `/careers/injectables/`) both claim `unit-specs/injectables.yaml` and `custom-pages/injectables.md`. The prior prose had the same class across unit types; the new script makes it live inside one directory. No failing case in scope — flagging for awareness.

## Gate Output

```
reuse receipt 0f7ab84b-9cc9-47f1-8431-94b827616183 tree=4c0fe8091b71d172485547862a10db666a4c3822
```

## Decision

Changes requested. F1 is a one-condition narrowing inside the leaf's own diff; slot B can land it with a repro assertion, no scope expansion.

## Proof

- `akrogon verify` -> receipt `0f7ab84b-9cc9-47f1-8431-94b827616183` (green, tree `4c0fe809`)
- Live probe `bun -e` on `parseIaRows`/`mapRows` with synthetic IA -> `/shop/` -> `custom-page`, `/careers/` -> null (refused), `/about/` -> `core-about`, `/` -> `core-homepage`
- `git diff c45cdf6d0..HEAD` reviewed across all non-fixture paths plus fixture IA/plants/README
- `grep -n unit_type` on recorded `unit-specs/services.yaml` -> `unit_type: custom-page` present at spec level (supports the repair)

## Repair brief (for slot B)

- Required outcome: `sections: null` is accepted only when the spec's `unit_type` is `custom-page`; any other unit type with `sections: null` throws `MISSING_INPUT` at `readSpec` as before.
- Likely repair: in `check-writing-pages.ts` `readSpec`, read `unit_type` from the spec YAML (add `unit_type: string` to `UnitSpecYaml`) and gate the `=== null` acceptance on it; `structureIssues` needs no change once `readSpec` re-throws for non-custom nulls. A service-page spec fixture with `sections: null` + all required fields otherwise present should throw `MISSING_INPUT`, not return `sections: []`.
- Tests to rerun: `bun test ./.claude/hooks/tests/check-writing-pages.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts` then `akrogon verify`. Consider extending the existing repro test in `check-writing-pages.test.ts` to cover the non-custom null case.
- Explicitly out of scope: N2/N3, plants, fixtures, recordings, extractor docs.
- Risks: none material — the change narrows acceptance added in `310ba4ec7`; every recorded spec with `sections: null` is `custom-page` (asserted by the spine test), so no recording goes stale.
