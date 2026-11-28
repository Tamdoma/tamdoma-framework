# Sub-brief U1 — derivation lane (thin-states-declared)

Worktree: `/home/ivan/.akrogon/worktrees/framework/thin-states-declared-u1`
Created at commit: `39e670604e` (leaf head; no chunks must land first — wave 1)
Owned paths: `.claude/skills/_shared/libraries/binding-resolution/index.js`, `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts`, `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`

## 1. Goal

Implement plan decisions D7 and D8 of the thin-states-declared leaf: blank collection props in write-mode page-data derivation are valid when the section's component declares `thin_form` in the component map and unjudged in check mode, while scalar behavior stays byte-identical.

## 2. Numbered acceptance criteria

1. `blankShownCovered` in `binding-resolution/index.js` accepts an optional `collectionProps` (Set or array of prop names) in its options object; when the judged prop is in it, the function returns false immediately. Callers that pass no `collectionProps` behave exactly as before.
2. `extract-template-family.ts` computes per section `thinValid` = `check === true || (the component map entry for section.component carries a valid thin_form)`. Valid means exactly `"comp-section-note"` or exactly the component's own map key; any other value counts as undeclared. It passes `{ collectionProps, thinValid }` into `shownErrors` in `derive.ts` as one trailing parameter object, where `collectionProps` is the Set of props whose spec in `SECTION_SHAPE_BY_ROLE[role].component_props` is an object (CollectionSpec) rather than a bare string.
3. Inside `shownErrors`, before the literal/ref split, `if (collectionProps.has(field) && thinValid) continue;`. Check mode therefore never judges blank collection props (thinValid is unconditionally true there); write mode judges them only when the component declares nothing or declares an invalid value. Scalar shown props and blank literals of scalar props are untouched.
4. The `items`/`groups` fill exemption already in `shownErrors` (blank `items` satisfied by non-blank `groups`) is evaluated before the thin skip and keeps working.
5. Fixture `pass-template-thin-form-blank` passes write-mode extraction; `fail-template-thin-form-undeclared` fails with `SECTION_FIELD_EMPTY` + `shown:items` naming `service-a`; `pass-template-shown-prose-member` (whose blank items were previously rescued by collection coverage) still passes, now through its declaring `_component-map.json` — all already in the worktree, do not edit them.
6. `heading-only-extraction.test.ts` and `check-review-edit-derivation.test.ts` pass fully.
7. No regression in the other extraction fixtures: `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` shows no NEW failures beyond the two expected pre-existing fixture reds (`pass-template-thin-form-blank` must now pass; `fail-template-thin-form-undeclared` must fail in the expect-pass sense — read its fixture.json: it is an expected-failure fixture, so the runner considers it passing when extraction fails correctly).

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` — `shownErrors` (lines ~1020-1068), `collectionSpec` (lines 99-100).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — the `shownErrors` call site (~line 646), `fold.components` already in scope there, the check-mode flag plumbing.
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `blankShownCovered` (lines 177-264).
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — `SECTION_SHAPE_BY_ROLE`, CollectionSpec object-vs-string spec shapes.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan.md decisions D4, D5, D7, D8 (authoritative wording): `/home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/plan.md`

## 4. Change list and needed interfaces

- `binding-resolution/index.js`: add `collectionProps` handling to `blankShownCovered`; document the option in the header comment.
- `derive.ts`: `shownErrors` gains the trailing `{ collectionProps, thinValid }` parameter object (default: empty set, false) and the skip. Compute nothing new here — the caller supplies both.
- `extract-template-family.ts`: at the `shownErrors` call site compute `thinValid` per section from `fold.components` (the loaded component map; entries are keyed by component ID and may carry `thin_form`) and the `check` flag; compute `collectionProps` from `SECTION_SHAPE_BY_ROLE[role].component_props` (object specs only). Map entries that lack the component or carry an invalid `thin_form` mean thinValid false in write mode.
- The thin-skip must not change finding text for undeclared blanks: `SECTION_FIELD_EMPTY` output format stays byte-identical.

Interfaces other units rely on (do not change): `checkBinding` in `design-create-compositions/scripts/lib/candidate-binding.js` is U2's file, not yours. `shownFieldErrors`/`section-contract.js` is U2's. You own only the three files above.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture file — tests are locked; a planned test that is wrong or stays red once your code is correct is a mismatch returned to A with evidence. Exception: none.
- Do not edit files outside your owned paths — parallel workers own them; a need to do so is a mismatch. Exception: none.
- Do not run `git stash` in any form — every worktree shares one stash. To set work aside, commit it as WIP and before returning `git reset --soft 39e670604e` and make the unit's one returned commit.
- Do not stop processes by command-line pattern (`pkill -f` etc.).
- Do not weaken, skip or annotate any existing assertion.
- Restating: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the read-first files; trace how `fold.components` reaches the `shownErrors` call site in both write and check mode (check mode loads no map — confirm what `fold.components` is there).
3. Edit `binding-resolution/index.js` (criterion 1). Run the heading-only test (red-green: the flipped collection expectation must now pass while scalar cases stay green).
4. Edit `derive.ts` `shownErrors` (criterion 3).
5. Edit `extract-template-family.ts` threading (criterion 2). Run the extraction fixture runner and the two hooks tests.
6. Commit once with message `feat: blank collection props follow the declared thin form in derivation` (or similar) — no Test-Change trailer needed: you change no test file.

Advisory size: 3 files, under 30 turns.

## 7. Commands

Run each through `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared --name <label> -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/thin-states-declared-u1 && <cmd>'` and cite the printed `check <label>: <exit> <path>` line:

- `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` (label u1-extract-fixtures)
- `bun test --isolate ./.claude/hooks/tests/heading-only-extraction.test.ts` (label u1-heading-only)
- `bun test --isolate ./.claude/hooks/tests/check-review-edit-derivation.test.ts` (label u1-checkmode)

Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

Acceptance outcomes: criteria 1-7 green with cited check lines; one commit on top of `39e670604e`; `git status` clean. Report back with the four lines below plus your commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
