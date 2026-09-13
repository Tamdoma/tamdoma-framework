# Review B: slot-and-hero-fields

Base: `e378be1c99b0c4c73b241c90e08aaef5c7e50d55` — Reviewed head: `7d06b4a32`

## Verification evidence

- `bun run test:section-required-fields` → `[PASS]` (run by B at implement; fixture set exercised: new `fail-custom-hero-eyebrow-empty`/`fail-custom-hero-subheadline-empty` emit the named `SECTION_FIELD_EMPTY` codes, `pass-custom-hero-complete`/`pass-template-hero-complete` pass).
- `bun run test:section-content-purity` → `[PASS]`.
- `bun test ./.claude/hooks/tests/scan-section-shape-alignment.test.ts` → 7 pass, 0 fail (T01b asserts the new triple).
- `bun run hooks:selftest` → 1507 pass, 0 fail.
- `bun run hooks:parity` → 36 pass, 0 fail. `bun run contracts:verify` → `contracts: ok`. `bun run hooks:typecheck` → exit 0.
- Diff read in full: contract, mirror doc, contracts.md §G, finalize Step 4.1, all 11 fixture files, T01b.

## Findings

### Nits

- N1: `client-gallery` gained `items[].description` in `fields` (D2 audit fix), but that narrative-shaped path is not registered in `NARRATIVE_FIELD_PATHS_BY_ROLE` in `section-contract.js`, so the purity walk will never inspect it — unlike `child-listing`'s identical `items[].description`, which is registered. Coverage gap, not a defect: the plan's audit scoped to slot completeness, and registering the path would expand gate behavior beyond this leaf.

## Verdict

`nits` — implementation matches plan D1–D9 verbatim; fixtures demonstrate red→green on both custom and template lanes; all blocking checks pass; one non-blocking coverage observation.
