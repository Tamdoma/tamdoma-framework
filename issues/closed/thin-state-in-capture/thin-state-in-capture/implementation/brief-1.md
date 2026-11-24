# Unit 1: record `data-state` in `structure_signature` (leaf thin-state-in-capture, plan D1+D2)

## 1. Goal

`EXPR_STRUCTURE` records each section root's non-empty `data-state` attribute as `state` on its `structure_signature.sections[]` entry; the `LightMeasurement` type gains `state?: string`. Plan decisions D1 and D2.

## 2. Numbered acceptance criteria

1. `EXPR_STRUCTURE` in `.claude/skills/_shared/libraries/page-measure.mjs` (around line 705) emits `state` on each `sections[]` entry only when `s.getAttribute('data-state')` is non-null and non-empty — `data-state=""` and absent both yield no `state` key. `section_order` stays name-only.
2. `LightMeasurement.structure_signature.sections[]` in `.claude/skills/_shared/libraries/page-measure.d.mts` (around line 83) gains `state?: string`. `MeasuredPage.sections` stays `unknown[]`.
3. The planned criterion test passes: `bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t "the measured signature"`.

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs` — `EXPR_STRUCTURE` (the `sections` map line), `measurePageLight` and `capturePage` eval usage.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `LightMeasurement` interface.
- `.claude/skills/test-verify/test/site-capture-by-unit.test.ts` — the committed describe "thin-state-in-capture: data-state in the signature and the cover union" (read-only reference).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Edit only `page-measure.mjs` (`EXPR_STRUCTURE`'s sections map) and `page-measure.d.mts` (`LightMeasurement`).
- Owned paths: those two files. No other unit touches them (unit 2 owns `site-capture.ts`; unit 3 owns a doc).
- Wave: 1, no prerequisites. Worktree created at commit `3b12262d9db3defcfce6881bc9a2783a85169469`.

## 5. Do-not, reasons and exceptions

- Do not touch tests: the planned tests are A's; a red or wrong test is a mismatch returned to A, never fixed here.
- Do not change `section_order`, the `shape` helper or other EXPRs — criterion 1 requires unattributed signatures to stay byte-identical.
- Do not add `state` to `MeasuredPage`'s typed `sections` (it is `unknown[]` already) or to any other interface — outside scope.
- Do not run `git stash` any worktree shares one stash; commit work instead. Before returning, commit the unit's work as ONE commit: if interim commits were made, `git reset --soft 3b12262d9db3defcfce6881bc9a2783a85169469` then a single `git commit`.
- A conflicting requirement or a needed interface change returns as a mismatch with evidence, not a self-authorized edit.

Restated: keep the diff to the two named files and the one conditional spread; return mismatches instead of widening scope; one final commit, no stash.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (the suite needs node_modules).
2. Edit `EXPR_STRUCTURE`: inside `sections: secs.map(...)`, add a conditional spread — `...(s.getAttribute('data-state') ? { state: s.getAttribute('data-state') } : {})` — keeping `section` and `layout_shape` unchanged (criterion 1-2).
3. Edit `LightMeasurement` in `page-measure.d.mts`: `sections: { section: string | null; layout_shape: string; state?: string }[]` (criterion 2).
4. Run the command in section 7; it must go green (criterion 3 of this brief).

Advisory size: 2 files, ~10 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t "the measured signature"` — launches Playwright-managed headless Chromium (~6 s); keep output via `akrogon run-check --name u1-measured-signature -- <cmd>`.

Run nothing else: the other new tests cover the selection engine, which a sibling unit edits; they may still be red after this unit — report that, do not chase it.

## 8. Done-when, evidence and report

Both files edited per criteria 1-2, the section-7 command green through `akrogon run-check` (cite its `check u1-measured-signature: <exit> <path>` line), one commit on the detached HEAD, and the four report lines below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
