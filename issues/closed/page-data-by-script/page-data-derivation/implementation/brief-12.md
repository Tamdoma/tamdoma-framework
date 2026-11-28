# Brief 12 — check.fix U12: shown-array exemption requires a live binding (review-B F13)

## Assignment
Repair finding F13 in `review-B.md` (re-check section). The exemption added for typed `shown` arrays in `section-contract.js` `shownFieldErrors` exempts a populated `entry[field]` array even when the composition does not bind that prop — stale page data now passes a composition that requires `shown: steps` without binding it.

## Lane HEAD
`428b9c0be0` (includes Bs F14 test commit) — contains all prior repairs.

## The defect
`section-contract.js` ~lines 302-316: the filter `!(Array.isArray(entry[field]) && entry[field].length > 0)` short-circuits before checking whether `field` is actually bound in `binding.props`. B's repro: take the heading-only integration, generate the typed page JSON, remove only `binding.props.steps` from the composition — the coverage CLI exits 0; prior behavior correctly reported `SECTION_FIELD_EMPTY:...:shown:steps`.

## Fix
In `shownFieldErrors`: the non-empty-array exemption applies only when the shown field is among the section's bound props (`targeted.props`/the resolved bound-prop set the function already computes — reuse it, no second binding parse). Unbound shown fields keep the existing resolution/blank path so they still report `SECTION_FIELD_EMPTY`. Everything else in the function stays.

## Files you own
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
- `.claude/hooks/tests/heading-only-extraction.test.ts`

Do not touch any other file.

## Tests
`heading-only-extraction.test.ts` (or the coverage-reader unit cases it hosts): keep the valid typed `shown: steps` case green; add/repair a case proving a populated `steps[]` in the entry with `steps` REMOVED from `binding.props` still fails `SECTION_FIELD_EMPTY`. If this belongs in a different test file that already covers `sectionBound`/`shownFieldErrors`, use that file instead and name it in your report — still yours to edit.

## Checks
- `bun test ./.claude/hooks/tests/heading-only-extraction.test.ts`
- `bun run hooks:typecheck`
- Rerun whichever suite covers `section-contract.js` readers (e.g. `bun test ./.claude/hooks/tests/` coverage/extracted-entries tests — find the nearest existing ones; `test:extract-template-family` exercises the same lib).

## Constraints
- Minimum diff — one condition, no refactor. `Test-Change:` trailers for test paths.

## Report
Commit SHA(s), per-finding change, check lines with exits, mismatches. Write to `implementation/w12-report.md`.
