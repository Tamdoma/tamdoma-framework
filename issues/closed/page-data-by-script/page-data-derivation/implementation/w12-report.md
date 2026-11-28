# w12 report — sa-12 "Merry"

## Finding

**B/F13 — shown-array exemption must require a live binding.** shownFieldErrors exempted any populated entry[field] array before checking the prop was bound. Stale page data (populated steps[] with binding.props.steps removed) passed coverage.

## Commit

b4f332042d87332cf957c95a3dbc0125c14d718f — fix(page-data): shown array exemption requires a bound prop

## Changes

- .claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js — in shownFieldErrors, the non-empty-array exemption now requires field in targeted.props (the bound-prop set the function already computes). One added condition, no second binding parse. Unbound shown props take the existing resolution/blank path and report SECTION_FIELD_EMPTY (values has no key, blankShownCovered returns false for a non-ref binding). Comment updated.
- .claude/hooks/tests/heading-only-extraction.test.ts — two cases added:
  - CLI-level (B's repro): real extraction produces typed page JSON, .page-map.json written, binding.props.steps deleted from the composition, verify-composition-coverage.js exits 1 with SECTION_FIELD_EMPTY and shown:steps.
  - Unit-level: requiredSectionFieldErrors with shown: ['heading','steps'], steps absent from binding.props, populated steps[] still reports steps.
  - Existing positives (bound populated array, empty array) unchanged and green.

## Checks

- bun test ./.claude/hooks/tests/heading-only-extraction.test.ts — 15 pass, 0 fail (exit 0)
- bun run hooks:typecheck — exit 0
- bun test template-shared-source conditional-consumer-ts-binding extract-template-family-spine extracted-entries-regressions — 17 pass, 0 fail (exit 0)
- bun run test:extract-template-family — all fixtures PASS + 28 tests pass (exit 0)
- bun test reader-consistency internal-gate-function — 30 pass, 0 fail (exit 0)
- Red-proof: with section-contract.js stashed to 428b9c0be0, both new cases fail (13 pass, 2 fail), then restored.

## Mismatches

None.
