# Implementation brief-7: union test, single-entry table, leaf report

## 1. Goal

Finish plan D7c/D7d/D9: a table-driven single-entry `resolveEffectiveInputManifest` assertion for every subroutine that gained frontmatter in this leaf, a multi-entry union test on the `test-verify` `writing` route, and the leaf report. Criteria 2 and 4.

## 2. Acceptance criteria

1. `validate-handoff-schema.test.ts` gains a table-driven test: for each subroutine that gained or extended an `inputs:` block in this leaf (list below), `resolveEffectiveInputManifest(handoff, ['<entry>'])` resolves its declared required/optional/variant/one_of keys. Assert the declared keys appear in the resolved manifest sections.
2. A multi-entry test resolves `['verify/content-writing-coverage', 'verify/proper-noun-consistency']` (the `writing` route) and asserts the union contains both entries' required keys.
3. `implementation/report.md` in the worktree: the leaf report — every reviewed subroutine is covered by `implementation/review-tests.md` + `implementation/review-rest.md` (495 files); the report summarizes declared-key counts per skill, the replacement-semantics repair, and pastes verification output.
4. `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 0 failures.

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/plan.md` — D7c/d/e, D9
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `resolveEffectiveInputManifest` import :60, existing single-entry test ~:4207, `createPlaceholder` :3046
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` :1169
- `implementation/review-tests.md`, `implementation/review-rest.md` (worktree) — the reviewed-file lists and declared keys
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/tests/validate-handoff-schema.test.ts`: add the table-driven single-entry test and the `writing`-route union test near the existing `writing route blocks dispatch` tests (~:4105).
- `implementation/report.md` (worktree, uncommitted): the leaf report.
- `resolveEffectiveInputManifest(handoff: HandoffObject, entries: string[]): InputManifest | null` — `{ skill, inputs: {} }` suffices as the handoff (see :4207).

Touched-subroutine list: derive from `git status --short` under `.claude/skills/*/subroutines/` plus the two review tables; every file listed there with declared keys gets a table row. Files recorded as `none` need no row.

## 5. Do-not, reasons and exceptions

- Do not change `resolveEffectiveInputManifest` or any validator code: locked design. Exception: none.
- Do not weaken existing assertions or criteria. Exception: none.
- Do not commit `implementation/` files: leaf artifacts stay uncommitted in the worktree; B copies them to the authoritative checkout. Exception: none.
- Do not re-review subroutines: the review tables are the source of truth for declared keys. Exception: a row whose declared keys fail resolution is a defect — report it, do not patch the table to match.
- Return a mismatch with evidence to B instead of changing scope; the exception is a revised brief from B.

Reasons restated: tests prove the declared contract resolves; the report is the review evidence. Patching tables to match failures hides defects.

## 6. Ordered steps

1. Build the touched-subroutine list from the two review tables (rows with declared keys).
2. Write the union test and the table-driven single-entry test; run the file red-then-green where applicable.
3. Write `implementation/report.md`: summary, per-skill declared-key counts, the replacement-semantics repair note, verification output.
4. Run the commands below.

Advisory size: 2 files, under 25 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Tests green with pasted output, report.md written, test_changed green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
