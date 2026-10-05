# Sub-brief U9: validator fit-check tests (`handoff-fit.test.ts`)

## 1. Goal

Prove the dispatch-time refusal end to end at the validator boundary — done-criterion 3's before-dispatch half. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/paged-injection-u9`.

Lane HEAD already has the fit step inside `validateHandoffSchema`, `createHandoffValidationContext(undefined, {handoffPath})`, and the U5 gates (`buildSeesProjectDir`, `skillBuildable`, `resolveHandoffPath` exports).

## 2. Acceptance criteria

1. New file `.claude/hooks/tests/handoff-fit.test.ts`, runnable by `bun test --isolate ./.claude/hooks/tests/handoff-fit.test.ts`.
2. Oversize handoff: a valid-envelope handoff whose file content exceeds 280,000 chars produces `valid: false` and at least one error containing `reason=handoff-over-limit`.
3. Slot render path: `invokedSkill` of `meta-batch-slot-1` with a handoff naming a batch worker routes through `buildSlotRender` — prove it by a case where the render fails and the error is the render reason verbatim (e.g., a worker missing page lines if constructible, or a malformed-for-render handoff), and by a passing case. A temp skill under `.claude/skills/` (created and deleted in the test, `slot-render.test.ts` pattern) is allowed.
4. Small valid handoff: `valid` unchanged by the fit step (no new errors) for a real skill (`dev-build-astro` or `write-batch`) with a real-enough synthetic handoff.
5. Skips: no `handoffPath` in context → no fit errors even on oversize content; an `errors`-already-nonempty handoff → fit step skipped (assert the handoff's own error is the only error). `CLAUDE_PROJECT_DIR` pointing at a foreign `.claude` → fit step skipped (U5 gate).
6. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` — the fit block at the end of `validateHandoffSchema`, the context options arg.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — how tests construct handoffs, contexts, and call `validateHandoffSchema`.
- `.claude/hooks/tests/slot-render.test.ts` — `writeTempSkill` pattern for temp skills; `writeHandoff` for batch workers.
- `.claude/hooks/tests/inject-context.test.ts` — spec-root env handling.
- `.claude/skills/_shared/scripts/context-build.ts` — `resolveHandoffPath`, `skillBuildable`, `buildSeesProjectDir` gates.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/handoff-fit.test.ts` (new). Nothing else.

Call `validateHandoffSchema(handoff, invokedSkill, createHandoffValidationContext(undefined, {handoffPath}))` directly. Handoff files go under `$TMPDIR`; `handoffPath` may need the `/` repo-relative form `resolveRepoPathWithOps` accepts — check the two shapes and use the one the builder resolves. Temp skills under `.claude/skills/_test-*` are created and removed inside the test.

## 5. Do-not / reasons / exceptions

- Do not edit the validator, the builder, fixtures, or other tests — a red case here is a mismatch returned with evidence.
- Do not test the CLI or `checkFit` unit behavior — `context-pages.test.ts` owns those.
- Do not weaken a gate (skillBuildable/buildSeesProjectDir) to make a case pass — if a gate blocks a legitimate case, return a mismatch naming it.
- The exception is a revised brief from A.

## 6. Ordered steps

1. Read the listed files; write the test set (criteria 2–5).
2. Run the file; all green.
3. Deliberate break: assert a small handoff produces a fit error, see it fail, revert.
4. Run the changed-test command; commit once. New file, no `Test-Change:` trailer.

Advisory size: 1 file, under 18 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5`, plus `bun test --isolate ./.claude/hooks/tests/handoff-fit.test.ts`.

## 8. Done-when, evidence, report

Criteria green, checks pass, one commit on the worktree HEAD. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
