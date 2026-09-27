# Review A: hero-subheadline

- Base: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
- Reviewed head: `dc2e8bde4cb649dfd450140e48e453e8043f4124` (branch `hero-subheadline`, 14 files, worktree clean)
- Debate: `no` — no positions/rebuttal artifacts expected, none present.

## Verdict: ready

## Evidence

Independent runs in the worktree:

- `bun run test:extract-template-family` → `[PASS] fail-field-empty`, `[PASS] fail-hero-no-subheadline`, `[PASS] fail-shape-mismatch`, `[PASS] pass-three-families`, `[PASS] extract-template-family fixtures verified` (exit 0).
- `bun run hooks:typecheck` → exit 0.
- `framework:verify` full chain: report records baseline-red `lint` (8 pre-existing errors in untouched `.claude/hooks/infrastructure/*`), identical error/warning/info counts at base and head via stash comparison, and the rest of `verify:core` green with the extractor segment running in position. Verified the script wiring directly: `framework:verify:core` contains `bun run test:extract-template-family` after `test:section-traceability` (Done 7).

## Criterion walk

- C1 (split hero): plumbing.md gains a second paragraph; plumbing.json golden shows `subheadline` = para 1, `body` = para 2, `blocks` = one `body-prose` block for para 2. Para 1 absent from body and blocks.
- C2 (single paragraph): electrical, harrison, restaurants goldens show `subheadline` = paragraph, `body: ""`, `blocks: []`; runs exit 0.
- C3 (empty hero): new `fail-hero-no-subheadline` case supplies H1 + eyebrow prop, empty hero section; `expectIncludes` requires `SECTION_FIELD_EMPTY: plumbing/hero:hero:subheadline`. Truncation runs before section parsing (`discoverPages` → `truncateAtMetadataBoundary`), so the hero lead is genuinely absent, not merely empty-after-marker.
- C4 (shape mismatch): composition gains eyebrow prop; hero passes (heading + eyebrow + subheadline all satisfied), then faq section detects `paragraphs` vs declared `faq`. `expectIncludes` asserts `SECTION_SHAPE_MISMATCH`, `plumbing/faq`, `declared=faq`, `detected=paragraphs`. A halt exits on first failure, so a hero-field output cannot also contain the asserted strings — transitively enforced.
- C5: all four goldens match byte-for-byte under the verifier's two-run determinism check.
- C6: `fail-field-empty` untouched and still `[PASS]` (halts on `hero:heading`, the first required field); non-hero golden sections byte-identical (diff shows only hero entries changed).
- C7–C8: verified above.

## Plan conformance

- D1: split expression matches verbatim; trims, drops empty chunks, keeps inline markdown.
- D2: paragraph blocks carry no `heading` key; preserved H3 units keep `heading`/`content`/`shape`. Hard-coded `body-prose` for hero H3s is equivalent to the generic `BLOCK_SHAPE_BY_KIND[kind]` because hero admits only `shape_kind: paragraphs`; any H3 pattern producing another kind halts on `SECTION_SHAPE_MISMATCH` earlier.
- D3: prop merge order untouched; `subheadline` prop still overwrites (excluded boundary, operator reopenable).
- D4–D7: eyebrow props in four compositions, goldens updated, new fixture, verify wiring — all present as specified.
- D8: `section-shape-contract.ts`, `detectShapeKind`, `splitUnits`, generic blocks builder, and `fail-field-empty` all untouched in the diff.

## Doc surface

Doc page describing changed behavior: `subroutines/phases/content-extraction.md` line 191 (Mode A projects H1 into hero `heading` before required-field validation) — still accurate. `kit/contracts.md` §G already required hero `subheadline` per page_type; consistent with new extraction. No documented behavior changed; no doc edits required by the plan, none made.

## AREA.md

None named by the diff.

## Findings

None. The two known limitations (composition `subheadline` prop can mask a missing writer paragraph; trailing CTA line unprojected) are explicitly excluded by design D8/held disagreement and recorded in the plan's open limitation.

## Merge evidence (slot A)

- Rebase: `origin/main` fetched and rebased cleanly; old base `e1239972329b38c00aa8e99f4e6366e7cafcad5c`, new base `240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6`, rebased head `40060968021119c6f31517abff58f6466a889c11`. `git range-diff` shows `dc2e8bde4 = 400609680` (identical patch, no conflicts).
- `AKROGON_BASE=240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6` refreshed post-rebase.
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio malformed-outputs warnings only).
- `bun run test:extract-template-family` → 5×[PASS] including the new `fail-hero-no-subheadline` case.
