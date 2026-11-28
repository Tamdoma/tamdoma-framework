# Brief 7: hover aim hits wrapped links (U7, review-A F1)

## 1. Goal

Repair review-A F1 of leaf link-states-stay-readable (Tamdoma/tamdoma-framework#867). The state contrast measure's hover aim (`EXPR_STATE_CONTRAST_AIM` in `.claude/skills/_shared/libraries/page-measure.mjs`) aims at the center of `target.getBoundingClientRect()`. For an inline link wrapped over several lines that box covers every line fragment, so its center can land on the paragraph between fragments or on a sibling link. The link is then never hovered and is listed as `hover target does not hit-test`, though it is visible and uncovered (real output on the committed site-2 preview at 360, 390 and 1440).

## 2. Numbered acceptance criteria

1. The aim tries the center of each of the target's `getClientRects()` entries with non-zero width and height, in order, and aims at the first whose `document.elementFromPoint` hit lies inside the target (`target.contains(hit)`). The returned object keeps its shape `{ selector, x, y, hits, topmost }`.
2. When no line box hits, `hits` is false and `topmost` names what the first line box's center hit (`'none'` for null), so a covered or off-screen target is still listed unmeasured exactly as before.
3. The scroll into view before aiming stays as it is.
4. The reproduction case "unreadable hover text on a wrapped link is refused" in `.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts`, red on the starting head, passes. Every other case in that file still passes (10 cases in total).
5. `.claude/skills/_shared/libraries/page-measure.test.ts`, the C8 reader agreement test and `skills:typecheck` pass.

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs` around `EXPR_STATE_CONTRAST_AIM` (about line 1975) and `measureStateContrast`, which consumes `hits`, `x`, `y` and `topmost`.
- The new test case above (it uses site-2 with one body link wrapped one word per line and tall line boxes).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Files: `.claude/skills/_shared/libraries/page-measure.mjs` only (the AIM expression). `page-measure.d.mts` does not change.
- Owned paths: that file. Prerequisites landed: reproduction test commit `2c4f4abde7`. Shared test resource: none.
- Worktree created by A at commit: `2c4f4abde7`, path `/home/ivan/.akrogon/worktrees/framework/link-states-stay-readable-u7`.

## 5. Do-not, reasons and exceptions

- Do not edit any test. A planned or reproduction test that looks wrong is a mismatch returned to A with its output.
- Do not change the hover read, focus pass, menu states or `pinned-renderer-check.ts`: the defect is the aim point only.
- Never run any `git stash` subcommand: every worktree shares one stash. To set work aside, commit a WIP commit and, before returning, `git reset --soft 2c4f4abde7` and make the unit's single returned commit.
- No process kill by pattern (`pkill -f`, `killall`). Stop a run with `akrogon stop-run <run-id>`.

Reasons and exceptions restated: tests are A's; the finding names only the aim; the stash is shared. The only exception is a revised brief from A.

## 6. Ordered steps

1. Edit the AIM expression: criteria 1-3.
2. Run the section 7 commands: criteria 4-5.
3. Commit once: `fix(link-states): hover aim tries each line box of a wrapped target (review-A F1)`. No co-author line.

Advisory size: one expression in one file, under 8 turns.

## 7. Commands

From the worktree root, after `bun install --frozen-lockfile --backend=copyfile`:

- `akrogon run-check --name u7-state-contrast -- bun test --timeout=600000 ./.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts` (under a minute)
- `akrogon run-check --name u7-page-measure -- bun test --timeout=300000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/libraries/page-measure-text-style.test.ts`
- `akrogon run-check --name u7-typecheck -- bun run skills:typecheck`

All must exit 0.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and all commands pass. Cite each `check <label>: <exit> <path>` line. Keep output only through `akrogon run-check`; read logs back with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
