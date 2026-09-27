# Review-B: hero-subheadline

Blind initial review; peer review not read. `debate: no`, so no positions/rebuttal artifacts are expected.

- Base: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
- Reviewed head: `dc2e8bde4cb649dfd450140e48e453e8043f4124` (branch `hero-subheadline`, worktree clean)

## Diff judged

14 files: hero case in `extract-template-family.ts`, four hero eyebrow props, one writer hero extended to two paragraphs, four expected heroes rewritten, new `fail-hero-no-subheadline/` case (3 files), one `package.json` chain insertion. No `AREA.md` in the diff, so no area-path audit applies. `section-shape-contract.ts` and `fail-field-empty/` are untouched; no `issues/` paths on the branch.

No documented behavior changed: the hero `extractor_projection` in `section-shape-contract.ts` (unchanged) already required first-paragraph-into-subheadline plus rest-into-body-and-blocks, and the implementation now follows it. The trailing-CTA clause stays unprojected per design D8 and is recorded as an open limitation, not a defect.

## Verification evidence (rerun at reviewed head)

- `bun run test:extract-template-family`: `[PASS]` for `fail-field-empty`, `fail-hero-no-subheadline`, `fail-shape-mismatch`, `pass-three-families`, then verified.
- Direct `fail-shape-mismatch/services` run halts with `SECTION_SHAPE_MISMATCH: plumbing/faq declared=faq detected=paragraphs`, and `grep -c "hero:"` on that output is 0 (criterion 4 absence half, which the runner does not assert).
- Plumbing golden: `subheadline` is paragraph 1, `body` and `blocks[0].content` are paragraph 2, paragraph 1 appears in neither `body` nor `blocks` (checked programmatically). Electrical golden: `subheadline` the paragraph, `body: ""`, `blocks: []`.
- Each expected file has exactly one diff hunk in the hero region; each composition diff touches only the hero line. `package.json` anchor confirmed: `test:section-traceability && bun run test:extract-template-family && bun run integrations:verify`.
- Report's lint analysis accepted without rerun: stash comparison pasted identical counts (8 errors at base and head, 9 warnings on the touched TS file at both), and zero findings name a touched file. Full `framework:verify:core` minus the red-at-baseline `lint` segment ran green with the new segment in position (log `/tmp/hero-verify-nolint.log`).

Tests are real extractor runs through the existing fixture runner with byte-compared goldens and a determinism rerun; no mocks of the unit under test. Plan criteria 1-8 each map to a fixture or command above.

## Findings

No Fix. One Nit:

- N1: Hero H3 blocks hardcode shape `body-prose` instead of the kind-derived `BLOCK_SHAPE_BY_KIND[kind]`. Reason it is only a Nit: in every passing single-role hero the detected kind is necessarily `paragraphs` (otherwise the existing mismatch halt fires), so the generic builder would emit the identical value and D2's "keep their generic mapping" holds for all realistic inputs. It differs only for a hypothetical multi-role hero composition with a non-paragraphs kind, which has no precedent in the repo. No action needed; recorded for a future multi-role hero author.

## Verdict

`nits`
