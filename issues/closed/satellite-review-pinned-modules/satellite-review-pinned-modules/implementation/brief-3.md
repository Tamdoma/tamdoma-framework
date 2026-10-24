# Brief U3: reviewer doc drops module enumerations; stale doc test deleted

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-review-pinned-modules-u3

## 1. Goal

Implement plan decisions D7 and D8 for leaf `satellite-review-pinned-modules`: `rendered-satellite-review.md` enumerates no module ids and directs every module proposal to the per-site `pinned_modules` list the review item carries; `dev-render-satellite/test/review-doc-modules.test.ts`, which requires the doc to name every newest-version module, is deleted as a now-false expectation.

## 2. Acceptance criteria

1. `rendered-satellite-review.md` contains no module id from any frozen renderer table (the committed test unions every `renderers/*/modules.json` id and asserts none appears, `pinned_modules` must appear). The rubric test's required tokens — `peer_capture_path`, `design_profile`, `menu-open`, `header`, `closes.tap.closed`, `closes.tap.focus_on_toggle`, `js_off.opens`, `js_off.closes`, `brand_clipped`, `overflow_x_px`, `toggle_visible`, `rows`, `overflow_px` — must all still appear verbatim.
2. Step 3 keeps the slot-pair rule and the look-alike rule wording; only the parenthetical module-name enumerations are replaced by a direction: the review item's `pinned_modules` field (carrying the site's pinned `renderer_version` and the `header_nav`, `hero`, `columns`, `footer` id lists) is the only source for naming compositions and proposed ids; when nothing on the pinned list resolves the defect, the reviewer proposes the module it would need and the verify gate halts `REVIEW_MODULE_NOT_PINNED`, routing the site to `renderer_upgrade`.
3. The Step 4 findings table keeps its `slots` shape; its P2-fail row directs `slots` proposals at `pinned_modules`.
4. `dev-render-satellite/test/review-doc-modules.test.ts` is deleted (`git rm`).
5. `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` passes fully, including the doc-enumeration test.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — the doc you own; the two enumerations live in Step 3 (`main` and `chrome` paragraphs).
- `.claude/skills/dev-render-satellite/test/review-doc-modules.test.ts` — the file you delete; read it once for the reason note.
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — the committed doc test (read only, never edit).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `unitFor` writes `pinned_modules` (peer unit's surface; read for the field name only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` and the deletion `.claude/skills/dev-render-satellite/test/review-doc-modules.test.ts`. No shared test resource; nothing must land first.

Changes:

- Step 3 `main` paragraph: remove the parenthetical enumeration `(hero-lede, hero-split, hero-plain, hero-band)` and `(single, two-col, two-col-left, cards)`; keep the sentence's pair rule and add the direction that the item's `pinned_modules` lists the site's own compositions for that region (hero + columns for `main`, header_nav + footer for `chrome`) and is the only source for proposed ids.
- Step 3 `chrome` paragraph: same treatment for `(brand-left, brand-center, nav-minimal, brand-right, including the menu-open presentation)` and `(single-line, grid, centered, cta)`.
- Wherever the doc implies the reviewer picks module names (the findings table's `assignment` row `slots` description), direct proposals at `pinned_modules` and name the gate behavior once: an off-list proposal halts `REVIEW_MODULE_NOT_PINNED` and routes the site to `renderer_upgrade`.
- Keep every rubric token from criterion 1 verbatim.
- `git rm .claude/skills/dev-render-satellite/test/review-doc-modules.test.ts`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or script — code changes belong to U1/U2. Exception: none.
- Do not reintroduce module ids as examples — criterion 1 requires zero, including in prose. Exception: none.
- Do not weaken the slot-pair or look-alike rules — the design locks them. Exception: none.
- Do not delete any other test — only the one named file. Exception: none.
- Do not add a replacement test file — the negative test already lives in `test-audit-satellite-network/test/verify-rendered-review.test.ts` (committed). Exception: none.

Restating: any deviation above returns a mismatch with evidence; a revised brief from A is the only authorization.

## 6. Ordered steps

1. Read the doc and the deleted test; make the Step 3 + findings-table edits (criteria 1–3).
2. `git rm` the test file (criterion 4).
3. Run the targeted command in section 7 until green (criteria 1–5).
4. Commit the doc change and the deletion in one commit.

Advisory size: 2 files, under 6 turns.

## 7. Commands

- `akrogon run-check --name 'u3-doc' -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — must exit 0 (all tests pass, including the doc-enumeration one).
- `akrogon run-check --name 'u3-render-satellite' -- bun test ./.claude/skills/dev-render-satellite/test/` — must exit 0 without the deleted file.
- `akrogon run-check --name 'u3-doc-token-grep' -- sh -c 'grep -c pinned_modules .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md'` — sanity count > 0.

Cite the printed `check <label>: <exit> <path>` lines in your report.

## 8. Done-when, evidence and report

Done when: the full `verify-rendered-review.test.ts` suite passes (doc test green), the dev-render-satellite test dir passes without the deleted file, and the doc edit + deletion are committed on the detached HEAD (`git -c commit.gpgsign=false commit`). The deletion removes a test file rather than changing one; carry the trailer line `Test-Change: .claude/skills/dev-render-satellite/test/review-doc-modules.test.ts satellite-review-pinned-modules plan D8: now-false expectation — the doc no longer enumerates module ids, so a test requiring every newest-version id would block the locked design` in the commit's final trailer block.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
