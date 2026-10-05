# Rebuttal A: size-fixture-boundary

Live measurements taken this round (real tree, `buildSlotRender` + `pageBodies`):

- Empty-items write-batch render S = 51,521 chars (2 pages).
- Repair-shaped items (~58K payload each) render +56,876 per item: 1 -> 123,991; 2 -> 180,867; 3 -> 237,743 (fits, <= 278,710); 4 -> 294,619 (over limit). Split 3-then-2 confirmed empirically, not just by the passing test.

## Resolutions

D1 (scope of the move). Fork: B moves 3 cases; A moves 4. Resolved: move 4. The measured bounds show `repair refuses a singleton oversize unit` (`:339`) refuses iff S > ~35,000 (big1's ~220K-item render fits under 278,710 once S drops ~16.5K), while the 3-then-2 split (`:317`) breaks iff S <= 35,612 - a ~600-char separation. Any rewrite that shrinks write-batch's shared context below ~35.6K simultaneously fails the split test and flips the singleton test into a false pass. Same mechanism, same boundary, same helper; the brief's line list is stale, not exclusive. Moving all four is the minimal change that removes the defect class.

D2 (fixture name / principles pinning). Concede B's goal, simplify the mechanism. B pins `principles-test.md` into the copy because a `test-` prefix auto-loads it and a rewrite of that real file would shift S. Name the pair `size-fit-batch` / `size-fit-parent` instead: `skillName.split('-')[0]` = `size`, `principles-size.md` does not exist, the principles branch skips by construction, and no pin file is needed. Same guarantee, one less file and one less rewrite surface. Every other check on the worker (pool capacity, skillBuildable, reads validation) is name-prefix-agnostic; `isTamdomaSkill` only ever sees `meta-batch-slot-1`.

D3 (temp root placement). Keep my `.temp/size-fit/<case>` placement over B's "unique OS temp root." B concedes the copy needs "dependency resolution through the checkout's installed node_modules" - under `.temp/` that resolution is automatic through ancestor walk-up, whereas `os.tmpdir()` needs a `node_modules` symlink or install. `git init -q` in the copy root is required either way (batch-lane + check-batch-reads resolve REPO via `git rev-parse`); `.temp/` is gitignored, so `requireClean` sees no diff, matching the existing `fixtureRoot = .temp/batch-size-fit-test` convention in the same file. Env pinning (CLAUDE_PROJECT_DIR, TAMDOMA_TEST_SPEC_ROOT, child cwd) applies identically.

D4 (named-break mutations). Concede B's F3 set over my "raise PAGE_COUNT" example: the tests import `PAGE_COUNT`, so mutating the constant lets assertions adapt and the break may not fire. Mutate copied production code that the assertions do not read back - disable `checkFit`'s context-over-limit branch (slot block never produced), corrupt fit's reported page count (equality assertion fails), force the repair cut after 2 items (order assertions fail). Run, record, discard.

D5 (boundary premises as assertions). Adopt B's D3: assert the premises - worker context <= 10 pages while render > 10, each eq batch >= 2 pages, 3-prefix fits while the 4-item candidate does not - rather than only the outcome. This is what makes the fixture's "declared size" a check instead of a comment.

## Corrections to my own position (evidence from measurement)

- My S bound (55,942 < S < 111,884) was computed on per-item = ~55K payload; real per-item render delta is 56,876 and the first item adds ~16K more, giving the true window S in (~35,612, ~92,488). Pad target S ~= 80,000 still sits mid-window; unchanged.
- With S = 80,000 the slot crossing lands near item ~1,500; the existing 2000-item loop bound suffices. Retract the "bump to ~2600" suggestion.
- In-process `await import` of copied modules with env pin/restore stays (current test already mutates spec root in-process); B's child-process alternative is heavier for the same isolation inside `--isolate`. No objection if synthesis prefers it.

## Agreements carried forward

Literal, checked padding lengths with a declared size contract; no dynamic resize; no deriving expected splits from the partitioner; two scratch copies for criterion 1 (old fails, repaired passes) with valid frontmatter and ordered inject lines preserved; baseline 24 tests / 133 expects must not shrink; real-worker pool cases and `context-paging-walk.test.ts` untouched; no production code changes; scratch-only proofs with named-break records.

## Open items for synthesis

- The `eq` case's per-batch `pages >= 2` assertion needs handoff+S > 27,871 - automatic at S = 80K; state it as a premise assertion per D5.
- Fixture pad file must keep every line < PAGE_USABLE (wrap at 60 chars).
