# Implementation brief-fix-1: repair F1 — execution_plan_path on wrong handoff

## 1. Goal

Remove the misattributed `execution_plan_path` required input from `test-verify/verify/remediation-coverage` and its test-table row. Review-B F1.

## 2. Acceptance criteria

1. `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` frontmatter `inputs.required` contains only `phase_handoff_path`; `execution_plan_path` is gone from `required` (and not re-added under `optional` or `variants` — it is read from `phase_handoff.inputs`, the producer handoff, never from the test-verify handoff).
2. `LEAF_DECLARED_INPUTS` row for `test-verify/verify/remediation-coverage` in `validate-handoff-schema.test.ts` reads `required: ['phase_handoff_path']`.
3. `implementation/review-tests.md` row for `verify/remediation-coverage` updated to match (declared keys: `phase_handoff_path` required; rationale notes `execution_plan_path` is read from the producer handoff's inputs, not declared).
4. `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 0 failures.
5. `bun run skills:scan` — exit 0.

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/review-B.md` (authoritative checkout) — F1
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — frontmatter + doc line 40 (`execution_plan_path` from `phase_handoff.inputs`)
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` :95,:106,:141 — `execution_plan_path` lives on the apply-phase handoff
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `LEAF_DECLARED_INPUTS` ~:4367
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `remediation-coverage.md`: delete the `execution_plan_path` entry from `inputs.required`.
- `validate-handoff-schema.test.ts`: edit the one table row.
- `implementation/review-tests.md`: edit the one table row.
- No interface changes; no validator changes.

## 5. Do-not, reasons and exceptions

- Do not declare `execution_plan_path` anywhere else in the block: it is not a test-verify handoff input at all. Exception: none.
- Do not touch other subroutine files or tests: F1 is the only defect in scope. Exception: none.
- Do not commit `implementation/` files: leaf artifacts are copied to the authoritative checkout by B. Exception: none.
- Return a mismatch with evidence to B instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Edit `remediation-coverage.md` (criterion 1).
2. Edit the `LEAF_DECLARED_INPUTS` row (criterion 2).
3. Edit `implementation/review-tests.md` (criterion 3).
4. Run the commands below; paste output.

Advisory size: 3 files, under 10 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `bun run skills:scan`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Three edits landed, test file green, `skills:scan` exit 0, test_changed green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
