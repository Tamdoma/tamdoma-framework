# Sub-brief 2 — DONE-log collision, template, docs (D4, D5, D6 partial)

## 1. Goal

`pretool-skill` rejects a handoff whose `log_path` already holds a DONE log; the log template frontmatter carries the `result` block; docs match. Plan decisions D4, D5.

## 2. Acceptance criteria

1. `pretool-skill.ts`: after `validateResumeDispatch`, before declared-output dir creation — resolve `invocation.handoff.outputs.log_path` via `resolveRepoPathField`; if the file exists and its frontmatter `result` ∈ {DONE, PARTIAL} (case-insensitive) or `status` ∈ {success, partial} → `emit('BLOCK', 'log-collision', ...)` + `exitBlock()` with a message naming the path. Missing file, missing frontmatter, `status: failed`, or `result: FAILED` → proceed.
2. `skill-log-template.md` frontmatter gains flat keys `result: DONE | PARTIAL | FAILED`, `written: <n>`, `failed: <n>`, `warnings: <n>`; `status` stays (consumed by `validate-phase-sequence.ts` `DONE_LOG_STATUSES`, sibling-owned). The frontmatter must parse as a YAML object — the current `[prefix]-[skill-name]` bracket placeholders are invalid YAML (a `[...]` scalar parses as a flow sequence). Quote or reword placeholders so `extractFrontmatter` returns a clean object; the unit-1 test `posttool-read.test.ts` asserts this and is currently red.
3. `.claude/skills/_shared/common-boilerplate.md` log-format block mirrors the new frontmatter keys; `.claude/workflow/orchestrator/invoke-contract.md` `posttool-skill` line updated (pending-log set on completion/async receipt, killed runs clear entry + window).
4. `pretool-skill.test.ts` extended: DONE-log collision blocks with exit 2 and creates no output dirs; non-DONE existing log (status: failed) does not block. Red-then-green.

## 3. Read-first list

- `issues/open/hook-ergonomics/pending-log-semantics/plan.md` D4, D5
- `.claude/hooks/pretool/pretool-skill.ts` (insertion point after `validateResumeDispatch`, before the `invocation.handoff` dir-creation block)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `isFrontmatterError`), `infrastructure/paths.ts` (`resolveRepoPathField`), `infrastructure/hook-logger.ts` (`emit`, `exitBlock`)
- `.claude/hooks/validation/validate-phase-sequence.ts` lines ~320–370 (`DONE_LOG_STATUSES`, `extractSharedFrontmatter` usage)
- `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/common-boilerplate.md` (~line 155–190 log-format block), `.claude/workflow/orchestrator/invoke-contract.md` (~line 130 `posttool-skill` line)
- `.claude/hooks/tests/pretool-skill.test.ts` (fixture + spawn pattern to copy)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- `pretool-skill.ts`: new imports `extractFrontmatter`, `isFrontmatterError` from `../infrastructure/frontmatter-utils`; `resolveRepoPathField` already imported via `../infrastructure/paths` (check existing import line). Local `const DONE_LOG_RESULTS = new Set(['done', 'partial'])` and `const DONE_LOG_STATUSES = new Set(['success', 'partial'])` — do not import from validate-phase-sequence (sibling-owned). Check runs only when `invocation.handoff?.outputs?.log_path` is a string.
- `skill-log-template.md`: frontmatter block gains `result`, `written`, `failed`, `warnings` under `status`; keep `status` line.
- `common-boilerplate.md`: update the "Log Format" yaml block and required-fields list to include the new keys.
- `invoke-contract.md`: one-line update to the `posttool-skill` description.
- `pretool-skill.test.ts`: new describe or tests in the existing file reusing `runSkill`/fixture helpers; write a DONE log at the handoff's `log_path` before dispatch.

## 5. Do-not, reasons and exceptions

- Do not remove `status` from the template — `validate-phase-sequence.ts` consumes it and is sibling-owned.
- Do not add a new rule file — `rule-pipeline-order.test.ts` pins the rule list; the check is inline in `pretool-skill.ts`.
- Do not modify `validate-phase-sequence.ts` — sibling leaf owns it.
- No `Task` word in test files — scope tripwire.
- Mismatch → return evidence to B; exception is a revised brief from B.

Restated: `status` stays, the check is inline not a rule, sibling files untouched, conflicts return as mismatch.

## 6. Ordered steps

1. Extend `pretool-skill.test.ts` with collision tests (red).
2. `pretool-skill.ts` collision check (green).
3. `skill-log-template.md` + `common-boilerplate.md` + `invoke-contract.md` edits.
4. Run the unit-1 template assertion in `posttool-read.test.ts` — should now pass.

Advisory size: ~5 files, under 30 turns.

## 7. Commands

`AKROGON_BASE=98560a552554c4b1e9525dedce96a326aa27b787 bun run hooks:parity && bun run contracts:verify`
Plus targeted: `bun test --isolate .claude/hooks/tests/pretool-skill.test.ts .claude/hooks/tests/posttool-read.test.ts`

## 8. Done-when, evidence and report

Criteria 1–4 verified with pasted test output; red-then-green evidence for the collision block.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
