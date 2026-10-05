# Sub-brief U5: dispatch-time fit check in handoff validation

## 1. Goal

Refuse an unbuildable context at handoff validation, before dispatch, through the same builder and pager the page lines use. Plan decision D6. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/paged-injection-u5`.

Lane HEAD already has `context-build.ts` (exports `buildContext({skillName, handoffPath, routeArg})` and `buildSlotRender(slotName, handoffArg)`, both returning `BuildResult` = `{status:'ok', text, routeName, batchName, handoffText}` | `{status:'fail', reason}`) and `context-pages.ts` (`checkFit(check: FitCheck): FitFailure[]`, `formatRefusal(failure): string`, `FitCheck = {skill, route?, batch?, handoffText, text}`).

## 2. Acceptance criteria

1. `validateHandoffSchema` runs a fit step after all existing checks, only when `errors.length === 0` at that point and only when `context.handoffPath` was supplied.
2. For an invoked skill matching `/^meta-batch-slot-\d+$/` the fit target is `buildSlotRender(invokedSkill, handoffPath)`; for anything else it is `buildContext({skillName: invokedSkill ?? h.skill ?? '', handoffPath})`. A `BuildResult` `fail` pushes its `reason` into `errors` verbatim (the build's own loud failure is the refusal). Each `checkFit` failure pushes `formatRefusal(failure)` into `errors`.
3. `handoff-schema.ts` (enforcement rule) passes `invocation.handoffPath` into `createHandoffValidationContext()`; `createHandoffValidationContext` accepts `{handoffPath?}` (keep its existing `resolveEffectivePhases` parameter working — either as second field of an options object or by accepting the function as today and widening, your call, smallest diff that keeps every current caller compiling).
4. A valid small handoff is unaffected (no new errors); a handoff whose raw file exceeds 280,000 chars fails validation with an error containing `reason=handoff-over-limit`. Verified manually via `bun -e` calling `validateHandoffSchema` with a `handoffPath`-bearing context (your step 5 proof).
5. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` — tail: `validateHandoffSchema`, `createHandoffValidationContext`, `HandoffValidationContext`.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — where the context is built; `invocation.handoffPath` and `resolveDispatchIdentity` are already there.
- `.claude/skills/_shared/scripts/context-build.ts`, `context-pages.ts` — your imports (`../../skills/_shared/scripts/context-build` from validation/, matching `paths.ts`'s skills import).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — calling conventions; you edit none of it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`.

Importing `hook-state-tracking` for `isSlotSkillName` risks a cycle — use a local `const SLOT_NAME = /^meta-batch-slot-\d+$/` (one line; the regex is the contract `SLOT_SKILL_PATTERN` carries).

The fit step reads the handoff file at `context.handoffPath` itself only through `buildContext`/`buildSlotRender` (they resolve and read it; do not re-read for `handoffText` — `BuildResult.ok.handoffText` supplies it).

## 5. Do-not / reasons / exceptions

- Do not change any existing validator check, message, or ordering — the fit step is additive at the end.
- Do not run the fit step when `errors.length > 0` — a malformed handoff gets schema errors, not a build attempt (avoids noisy secondary failures).
- Do not skip `errors.length === 0` or validate when `handoffPath` is absent — the `validate-handoff.ts` script and registry-less callers must keep working unchanged.
- Do not catch `fs.readFileSync` failures on `handoffPath` — `buildContext` already returns `handoff file missing` as `fail`.
- Do not add slot/worker resolution beyond `SLOT_NAME` — `resolveDispatchIdentity` already ran in the rule; the validator sees `invokedSkill`.
- These exclusions keep the diff additive and cycle-free; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the two owned files' tails and the two context modules; add the `handoffPath` field to `HandoffValidationContext` and thread it through `createHandoffValidationContext` (criterion 3).
2. Add the fit step at the end of `validateHandoffSchema` (criteria 1–2).
3. Update the enforcement rule to pass `invocation.handoffPath` (criterion 3).
4. Manual proof (criterion 4): `bun -e` script writing a >280,000-char handoff file and a small one, calling `validateHandoffSchema` both ways, printing `valid` and error lines; keep the script in `$TMPDIR`.
5. Run the changed-test command; commit once. No `Test-Change:` trailer: no existing test file changes.

Advisory size: 2 files, under 15 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5`, plus `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/validate-handoff-schema-at-most-one.test.ts ./.claude/hooks/tests/validate-handoff-schema-landing.test.ts`.

## 8. Done-when, evidence, report

Criteria green, checks pass, one commit on the worktree HEAD. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
