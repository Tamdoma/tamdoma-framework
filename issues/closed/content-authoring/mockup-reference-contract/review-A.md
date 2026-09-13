# Review A: mockup-reference-contract

Base: `20816b5b316de5a424eba23bb91363577a4fd98d` (AKROGON_BASE)
Reviewed head: `f89b1cbe3` — "design-create-mockup: reference site is a binding constraint"
Debate: `no` — no positions/rebuttal artifacts expected or present.

## Criteria check

| # | Criterion | Result |
|---|-----------|--------|
| 1 | SKILL.md: two optional inputs, `one_of` exactly_one, `shared_inputs`, Universal Rule | Pass — `inputs.optional` gains `reference_site_path` (path) + `reference_url` (string); `one_of` exactly_one group present; both keys in `shared_inputs`; Universal Rule row states constraint-not-inspiration with `handoff.objective` deviation authority |
| 2 | contracts.md Reference Section Mapping | Pass — source resolution (built site `src/components`+`dist`/rendered for path, fetched live page for URL, never static mockup when built site exists), ordered enumeration, `data-section` mapping before writing, order+spacing one-to-one, `UNMAPPED_REFERENCE_SECTION: [name]` in execution log and notes file; checklist line added to both Per-Variant and Page Mockup checklists |
| 3 | Blocking map step + checklist line in the four HTML-writing subroutines | Pass — variant-builder Step 8.5 before Step 9; page-builder Step 5.5 before Step 6; homepage-variants Step 4.5 before Step 5; page-mockups Step 6.5 before Step 7; each names the contracts.md section and adds the checklist line |
| 4 | quickref.md two input rows | Pass — both rows present with "Exactly one of path/url" |
| 5 | Fixture fails only on `exactly_one` | Pass — direct `validateHandoffSchema` run: `valid: false`, errors = exactly the `exactly_one` group error, no other errors (3 warnings only) |
| 6 | Blocking checks | Pass — `bun run hooks:parity` 36/0; `bun run contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings only); `bun test ./.claude/hooks/tests/handoff-fixtures.test.ts` 2/0 |

No `AREA.md` files in the diff; area-path check not applicable.

## Findings

### N1 (Nit) — Six subroutine files outside the plan's change list received frontmatter edits

`finalize/page-assembler`, `finalize/variant-assembler`, `phases/whole-skill-mockup-refine`, `prep/page-planner`, `prep/variant-planner`, `targeted/apply-change` each gained `optional` + `one_of` frontmatter. The plan's change list and the brief's do-not list name these files as untouched.

The deviation is mechanically required, not scope creep: `resolveEffectiveInputManifest` (validate-handoff-schema.ts:1160) merges only the routed subroutine manifests — a subroutine with its own `inputs:` frontmatter replaces the skill manifest for that route. Without these edits, `mockup-refine`, `targeted`, `landing-variants`, `variant-planner`, and the `default` route would validate against manifests with no `one_of`, leaving the constraint unenforced — contradicting the plan's own open limitation that every design-create-mockup handoff must carry a reference source. The edits are minimal frontmatter only; no mapping steps were added to non-HTML-writing files, preserving the do-not rationale. Recorded as a Nit because the plan/brief should have scoped this; the implementation is correct.

### N2 (Nit) — Duplicate `one_of` group text on multi-entry routes

Routes listing several subroutines that each declare the same `one_of` group (e.g. `landing-variants`: `prep/variant-planner` + two input-less validation entries) produce a merged manifest with duplicate groups, so a violating handoff gets the same error line repeated. Cosmetic, inherent to the flatMap merge, no functional defect.

## Verification evidence

- `validateHandoffSchema(fixture)` → `valid:false`, single `exactly_one` error (run directly, output above).
- `bun run hooks:parity` → 36 pass / 0 fail.
- `bun run contracts:verify` → ok; only pre-existing `test-audit-backlink-portfolio` warnings.
- `bun test ./.claude/hooks/tests/handoff-fixtures.test.ts` → 2 pass / 0 fail (note: the plan's `--isolate` path form needs `./` prefix to be treated as a path).
- Fixture `verified_inputs` covers all required `type: path` inputs; supplied optional path inputs (`chosen_variant_path`, `composition_maps_path`) are also listed, consistent with `enforceEntry` presence-based enforcement.

## Verdict

`nits` — all acceptance criteria met, blocking checks pass, no defects. Two nits recorded.

## Merge evidence (slot A)

- First rebase onto `origin/main` `adc714582` clean; push rejected non-fast-forward (remote moved to `f64ac900b`).
- Re-fetched, rebased onto `origin/main` `f64ac900b` (clean, no conflicts); head `cfd5029ca`.
- `AKROGON_BASE` refreshed to `f64ac900b7534813c950a98f776d4aea72f36696` post-rebase.
- `bun run hooks:parity` → 36 pass / 0 fail (run post-second-rebase).
- `bun run contracts:verify` → ok (pre-existing test-audit-backlink-portfolio warnings only).
- `test` / `test_changed` (parity + contracts with refreshed `AKROGON_BASE`) → pass.
- `bun run hooks:selftest` → 1455 pass / 0 fail (post-second-rebase).
- Push `HEAD:main` → `f64ac900b..cfd5029ca` fast-forward, confirmed.
