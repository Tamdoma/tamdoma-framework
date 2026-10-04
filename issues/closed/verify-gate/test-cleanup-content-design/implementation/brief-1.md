# Brief W1-U1: design-create-mockup test judgment

## 1. Goal

Judge every tracked test file in `.claude/skills/design-create-mockup/**` and repair or migrate its checks under plan decisions D4–D7 (leaf `test-cleanup-content-design`, plan.md §Decisions). Owned scripts: `test:mockup-refine` (`scripts/verify-refine-fixtures.ts`), `test:variant-plan` (`scripts/verify-variant-plan.ts --self-test`).

## 2. Numbered acceptance criteria

1. One verdict row per assertion or scenario in every owned test file, written to `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-content-design/implementation/verdicts-mockup.md` in the D4 schema (`id | file | verdict | guarantee | evidence | survivor | seeded-break | notes`). Verdicts: keep, merge-or-replace, advisory, delete, open.
2. For every `merge-or-replace`/`advisory`/`delete` row, an I4 seeded-break record in the same file: a kept or added test fails on a seeded break of the guarded behavior (`red-cmd`/`red-output`) and passes without it (`green-cmd`/`green-output`). The proof lands and passes before the old check is removed.
3. If `verify-refine-fixtures.ts` or `verify-variant-plan.ts` stops at its own first failure, convert it to the I2 contract (collect all case results, print each `FAIL <case> <reason>`, exit 1 if any) and add a test that seeds two failing cases and asserts both are named and exit is non-zero. If both already collect-all, record that and skip the test.
4. `bun run test:mockup-refine` and `bun run test:variant-plan` exit 0 after your changes.
5. Exact-output checks keep blocking only with a named contract or consumer in the row; otherwise assert parsed meaning or mark advisory (D6).

## 3. Read-first list

- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`, `scripts/verify-variant-plan.ts`, and everything under `.claude/skills/design-create-mockup/test/` and `scripts/verify-*`.
- Pattern to copy: `.claude/skills/cast-draft-changelog/test/run-fixtures.ts` — collect-all runner shape.
- `package.json` lines `test:mockup-refine`, `test:variant-plan`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- You own `.claude/skills/design-create-mockup/**` plus the two named `package.json` script lines only.
- Scratch: `.temp/test-cleanup-mockup/` (gitignored); never commit `.temp` or anything under `issues/`.
- Other package.json changes (chain edits, renames, removals, new scripts) are proposals: append exact `add|remove|edit <name>` lines to `.../implementation/pkg-proposals-mockup.md`.
- Chunk landing order: this unit is wave 1, no prerequisites.

## 5. Do-not, reasons and exceptions

- Do not touch `framework:verify:core`/`framework:verify` chain lines — owned by the wiring unit; emit I3 proposals instead.
- Do not edit files outside `design-create-mockup/` and your two script lines — other units own other folders.
- Do not invent evidence: a row with missing evidence takes verdict `open` and keeps running unchanged.
- Do not use slow/old/red/snapshot as a verdict reason — banned by D4.
- Do not derive expected answers from the code under test; fixture inputs may derive from the source of truth (D5).
- Scope or interface conflict → return a mismatch naming the requirement, evidence, and smallest correction; exception: a revised brief from A.

## 6. Ordered steps

1. `bun install` if `node_modules` absent. Baseline: run both owned scripts and `bun test ./.claude/skills/design-create-mockup/` (with `./` prefix); paste results into the verdict file as baseline evidence (AC evidence, D12).
2. Inventory every assertion/scenario; write the verdict table (AC1).
3. Check both runners for first-failure behavior; convert if needed (AC3) — test first (seed two failures, red), then convert, then green.
4. Apply keep-repairs/replacements/deletions per verdicts; each removal needs its seeded-break proof red-then-green first (AC2, D5).
5. Re-run owned scripts until exit 0 (AC4); update your two `package.json` lines only if the command itself changed.
6. Commit only `.claude/skills/design-create-mockup/**` and your two script lines. Return the commit ID.

Advisory size: ~160 files mostly fixtures; the assertion-bearing runners are a handful. Under ~40 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Also run your owned scripts (`bun run test:mockup-refine`, `bun run test:variant-plan`) as AC4 proof — they are your acceptance, not part of `test_changed`.

## 8. Done-when, evidence and report

All ACs met; commit ID returned; verdict file and proposals written at the absolute leaf paths above; pasted command results for owned scripts and the Commands section.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
