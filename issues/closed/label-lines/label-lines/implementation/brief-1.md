# Brief 1 (U1): header_fit.label_lines in page-measure

## 1. Goal
Add `label_lines` to both header measures and reuse one label walk for `broken_labels` (plan D1–D6, measure side). The diff at `/home/ivan/Work/infra/tamdoma/framework/issues/open/label-lines/label-lines/plan-prototype/page-measure.mjs.diff` already implements D1–D5 and passed every planned test. Apply it as the starting point.

## 2. Acceptance criteria
1. `measureHeaderFit` (1024, 1440) and `measurePhoneHeader` (360, 390) return `label_lines: { text: string; lines: number }[]`, listing each measured control whose label takes more than one line. The phone null-root early return carries it too.
2. The control set is every shown `a[href]`, `button` and `summary` inside `JS_CHROME_ROOT`, plus the visible top-level list items, deduped by element. Shown means `checkVisibility({ checkVisibilityCSS: true })` and a non-empty rect. The brand is excluded: an `a` containing `img.site-logo`, or a same-origin `a` with pathname `/`, empty search, empty hash, that is not a list item.
3. Walk (D2): text nodes whose parent is visible and whose parent rect is >1px in both dimensions, outside script/style/template/noscript. `text` = node text in order, `<br>`/blank nodes add a space, U+00AD removed, whitespace collapsed and trimmed. Lines (D3): fragments share a line when their vertical centres differ by less than half the smaller fragment height.
4. `broken_labels` keeps its meaning and scope (top-level list items), reads nested text through the walk: a word whose fragments straddle the right viewport edge or form >1 line.
5. `form`, `wrapped`, `rows`, `links`, `overflow_px` and the phone brand fields are unchanged.
6. `page-measure.d.mts`: `HeaderFitMeasure` and `PhoneHeaderMeasure` gain `label_lines: Array<{ text: string; lines: number }>`.

Planned tests (already committed, do not edit): page-measure.test.ts `label-lines header measure` block plus updated `toEqual` shapes; package-desktop-nav.test.ts updated shapes.

## 3. Read-first
- `.claude/skills/_shared/libraries/page-measure.mjs` lines 245–530 (`JS_CHROME_ROOT`, `EXPR_PHONE_HEADER`, `EXPR_HEADER_FIT`).
- `.claude/skills/_shared/libraries/page-measure.d.mts` lines 90–125.
- The prototype diff above.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list
- `page-measure.mjs`: apply the prototype diff with `git apply`. It adds `JS_HEADER_LISTS`, `JS_LABEL_LINES` and rewires both expressions. The diff already includes the U+00AD strip. Also update the comment block above `EXPR_HEADER_FIT` so it points at `JS_HEADER_LISTS` for list discovery and describes `broken_labels` through the shared walk.
- `page-measure.d.mts`: add the field (after `broken_labels`, and after `clip_ancestors` in the phone shape), with a one-line comment naming label-lines.
- Owned paths: these two files only. No prerequisite. Shared test resource: managed Chromium (per-test launch).

## 5. Do-not
- Do not edit any test file. A planned test that is wrong or red after correct code is a mismatch to return with output. Reason: tests are locked after planning. Exception: a revised brief from A.
- Do not touch `satellite-site-capture.ts`, rubric or fixtures (other units own them).
- Do not change `EXPR_PHONE_HEADER`'s brand rule or any other field's semantics. Reason: verify gates read them.
Restated: no test edits (mismatch instead, unless A revises the brief); stay in the two owned files; keep other fields' semantics.

## 6. Steps
1. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Apply the diff, update the comment (criteria 1–5).
3. Update d.mts (criterion 6).
4. Run the commands in section 7. Commit with message `feat(page-measure): header_fit.label_lines and nested-text broken_labels (label-lines D1-D6)`. No co-author line.
Advisory size: 2 files, under 10 turns.

## 7. Commands
- `akrogon run-check --name u1-pm -- bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Report
Paste the `check <label>:` lines and the pass/fail counts. Return the commit ID.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
