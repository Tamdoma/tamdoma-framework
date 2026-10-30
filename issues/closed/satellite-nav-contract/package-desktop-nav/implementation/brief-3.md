# Sub-brief 3 — W1-U3: verifier + stub + rubric contract

## 1. Goal

Flip the desktop header judgment to the new `{form, wrapped, broken_labels, overflow_px, links}` shape: `measuredStateFailures` gains a `width` parameter, `requireMeasuredJudged` judges desktop `header` entries (currently skipped for `width >= 1024`), `STUB_STATE_MEASURE.header` emits the new shape, and the rubric/review `.md`s name the new fields. Plan decisions P-D6, P-D9.

## 2. Numbered acceptance criteria

1. `satellite-site-capture.test.ts:247` stub expectation green: `STUB_STATE_MEASURE.header = { form:'inline', wrapped:false, broken_labels:0, overflow_px:0, links:3, rows:1 }`.
2. `verify-rendered-review.test.ts` green: `measuredStateFailures('header', measured, width)` (3-arg signature — the committed tests call it this way); desktop `header` ≥1024 fails on `form:'none'|'both'`, `wrapped:true`, `broken_labels>0`, `overflow_px>0`; phone `<1024` and `menu_open` key sets unchanged; a `{rows, overflow_px}`-only desktop `header` JSON produces `REVIEW_CAPTURE_RECAPTURE` details naming the capture file + `missing field: form`.
3. `run-fixtures.ts` suite green, including the committed `gate-desktop-oldshape-2026-q2` case expecting halt details `['REVIEW_CAPTURE_RECAPTURE','site-1','home-1440-header.json','missing field: form']` on an old-shape JSON.
4. The rubric `.md`s name `form`, `wrapped`, `broken_labels`, `links` for the desktop header (a committed test greps these tokens in the file) — repaste the new `SITE_PACKAGE_RULES`-adjacent review text per P-D9 while staying verbatim where the agreement test requires.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `measuredStateFailures` :219 (3-arg target signature), desktop branch `if ("rows" in measured)` :254-258 (this becomes the expected-key check), `requireMeasuredJudged` :274, `isPhoneHeader` width gate :309-313, subset construction :341-346 (delete — pass `value` through), `REVIEW_CAPTURE_RECAPTURE` :353, `REVIEW_MEASURED_UNJUDGED` :359.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `STUB_STATE_MEASURE` :307.
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — committed new-shape cases (read first; exact expected key sets and failure semantics).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the committed `gate-desktop-oldshape-2026-q2` case (its expected details array is exact).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` and `rendered-satellite-variety.md` — desktop header rubric wording (grep for `rows`/`overflow`).
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — what the agreement check compares verbatim vs free text.
- `/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
- `.claude/skills/_shared/libraries/satellite-site-capture.ts`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`

Do NOT touch the three `design-satellite-homepage` `.md` files — another unit owns them. Do NOT touch any test file or fixture JSON.

Interfaces (consumed by nothing else in the leaf):
- `measuredStateFailures(state: string, measured: object, width: number)` — desktop header expected keys `{form, wrapped, broken_labels, overflow_px, links}`; missing keys → recapture detail `missing field: <name>` (the committed tests assert this wording); failure set per §2.2.
- `requireMeasuredJudged`: extend the loop's header branch from `isPhoneHeader` (`width < 1024`) to every `header` entry; drop the `{brand_clipped,…}` phone-field subset at :341-346 so the full measured object reaches `measuredStateFailures` with `width`.
- `STUB_STATE_MEASURE.header`: exact object in §2.1 (`rows` stays as diagnostic).

## 5. Do-not, reasons and exceptions

- Do not edit test files or fixture JSONs — the 68 restamped JSONs and the new cases are committed; a red that survives correct implementation is a mismatch returned to A.
- Do not change the phone (`width < 1024`) header key set or the `menu_open` set — committed tests pin them.
- Do not weaken `REVIEW_MEASURED_UNJUDGED` semantics — only the header branch's width gate widens.
- Do not add fields beyond `{form, wrapped, broken_labels, overflow_px, links}` to the judged set (`rows` is diagnostic-only, unjudged).
- Exception to any of these: a revised brief from A.

## 6. Ordered steps

1. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
2. Read the committed tests (§3); note the exact `missing field: form` detail wording and the expected desktop failure rows.
3. `verify-rendered-review.ts`: 3-arg `measuredStateFailures`; desktop `header` expected-keys + failure checks; `requireMeasuredJudged` header branch to all widths + delete the subset.
4. `satellite-site-capture.ts`: stub object.
5. The two `.md`s: rubric wording for the new fields (the committed test greps `form|wrapped|broken_labels|links` in `rendered-satellite-review.md`).
6. Run §7 until green.
7. Commit owned files only: `feat(package-desktop-nav): verifier judges desktop header form contract`.

Advisory: ~4 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name u3-verify -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`
- `akrogon run-check --name u3-capture -- bun test --isolate ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`
- `akrogon run-check --name u3-fixtures -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
- `akrogon run-check --name u3-design-instr -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/`

## 8. Done-when, evidence and report

All §7 commands exit 0 with cited `check` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
