# Plan: run-trace-and-advance

Debate off (`debate: 'no'`); synthesized directly from brief and design. Base commit `89113b053` already contains handoff-contract-slim, so `outputs.log_path` is the only output field the DONE check needs.

## Decisions

- **D1 — Route line shape and validator.** Every skill execution log carries one `Route:` line in the body (directly under the frontmatter, before `## Summary`): either `Route: <route-name>` (a key in the skill's `routes:` frontmatter map) or `Route: local-plan: <partition>/<name>[, ...]`. New validator `.claude/hooks/validation/validate-log-route.ts`, wired into `index.ts` beside `validateLogSize` and registered in `validation-profile.ts` as `safety`/`BLOCK` in all three profiles. It fires only on `isLogPath` writes. Errors: `log-route-missing` (no Route line), `log-route-unknown` (route name not in `routes:`, listing declared names), `log-route-file-missing` (a resolved or listed subroutine id has no file). Subroutine file resolution mirrors `inject-context.ts:subroutineFile` exactly: flat `subroutines/<id>.md`, then nested `subroutines/<id>/SKILL.md`, under the skill named by the `logs/<skill-name>/` path segment. Skill name unresolvable from the path → `log-route-skill-unknown`.
- **D2 — DONE-log definition.** A handoff for the current phase is DONE when its `outputs.log_path` resolves (via `resolveInRepo`), exists, is non-empty, and its frontmatter `status:` is `success` or `partial` (`failed` does not count). Handoffs are scanned from `specPath('orchestrator', 'handoffs')` matching `phase === state.phase` and `blueprintNamesEquivalent` against the active blueprint. The check is existential: one DONE log suffices.
- **D3 — Phase-sequence escape.** In `validateResolvedTarget` (`validate-phase-sequence.ts`), when `requestedSlotIndex === expectedSlotIndex + 1` (the immediate next slot, currently blocked as "Skipped 1 phase(s)"), allow the transition iff a DONE log per D2 exists for the current phase. Larger skips stay blocked; same-slot and backward moves are unchanged. The hook stays read-only — it does not advance state; the orchestrator still owns `state.md` advancement.
- **D4 — Notification handler in `userprompt-controls.ts`.** Background task completions arrive as `<task-notification>` user-role messages, which fire `UserPromptSubmit`; there is no PostToolUse on completion (L1). New exported pure function `batchCompletionLine(prompt): string | null` detects a task-notification block, extracts the log path with the `posttool-agent.ts` LOG_PATH_PATTERNS shape, derives the batch label from the log filename stem (e.g. `2026-01-27-batch-3`), and returns one line `Batch <label> complete — log: <path>` (label falls back to the notification's task id when no log path is present). `dispatchPrompt` calls it before the control-token handlers and emits the line via `writeHookSpecificOutput` additionalContext plus `emit('INFO', 'batch-complete', ...)`.
- **D5 — Analytics successor.** New `.claude/workflow/scripts/collect-analytics.sh` copied from `issues/history/learnings-2026-09-08/analytics/collect-analytics.sh` with `PROJ_SLUG` overridable via `TAMDOMA_ANALYTICS_PROJECT` (default: cwd-derived slug) and two new `agent-runs.tsv` columns: `subroutines_read` (count of Read tool_use entries whose `file_path` contains `/subroutines/`) and `handoff` (handoff id from the first user message, falling back to a transcript-wide `handoffs/...json` grep before `(no handoff)`). The history original stays untouched.
- **D6 — `parallel.md` amendment.** Add the one-line rule "post one status line per completed batch while a queue drains" only if absent at implementation time — orchestrator-docs-skill-lane criterion 3 specifies the same line, so whichever leaf lands second must not duplicate it.
- **D7 — Contract surfaces.** `skill-shape-contract.md` gains a short `Execution Log Route Line` section naming the D1 requirement and its validator. `templates/skill-log-template.md`, `_shared/subroutines/logging/execution-log.md`, and `_shared/common-boilerplate.md#log-requirements` are updated to show the required `Route:` line.
- **D8 — Test wiring and checksums.** Three new test files are appended to the `hooks:selftest` chain in `package.json`. `checksums.json` is regenerated with `bun .claude/hooks/scripts/generate-checksums.ts` after all hook edits and after any rebase (lesson 2026-09-12).

## Read-first

- `.claude/hooks/validation/validate-phase-sequence.ts` — `validateResolvedTarget`, `blueprintNamesEquivalent`, `findStateFile`
- `.claude/hooks/validation/validate-log-size.ts` — `isLogPath` pattern to reuse
- `.claude/hooks/index.ts` — validator wiring point (`validateWarnings`)
- `.claude/hooks/infrastructure/validation-profile.ts` — profile registration
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveSubroutinePath`, `subroutineFileExists`
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName`, `routes:` map
- `.claude/skills/_shared/scripts/inject-context.ts` — canonical route/subroutine resolution to mirror
- `.claude/hooks/userprompt/userprompt-controls.ts` — dispatch table for the notification handler
- `.claude/hooks/posttool/posttool-agent.ts` — LOG_PATH_PATTERNS, async-launch context
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile`, `extractHandoffPathFromText`
- `.claude/hooks/tests/test-parallel-with-phase-flow.ts` — fixture pattern for phase-sequence tests (`TAMDOMA_STATE_PATH`, temp project root)
- `issues/history/learnings-2026-09-08/analytics/collect-analytics.sh` — collector to succeed
- `issues/history/learnings-2026-09-08/2026-09-08-session-learnings.md` — L1 async model evidence
- `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md`, `.claude/skills/_shared/common-boilerplate.md` — log format surfaces

## Interfaces

- `isLogPath(filePath)` from `validate-log-size.ts`; `extractFrontmatter`/`isFrontmatterError` from `frontmatter-utils.ts`; `resolveInRepo`, `specPath`, `normalizeRepoRelative` from `paths.ts`; `emit`, `writeHookSpecificOutput`, `exitAllow` from `hook-logger.ts`; `isEnabled`, `shouldBlock`, `getProfile` from `validation-profile.ts`; `getSkillByName` from `skill-registry.ts`; `parseHandoffFile`, `extractHandoffPathFromText` from `handoff.ts`.

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/hooks/validation/validate-log-route.ts` | New validator per D1 | 1 |
| 2 | `.claude/hooks/infrastructure/validation-profile.ts` | Register `log-route`: safety, BLOCK ×3 | 1 |
| 3 | `.claude/hooks/index.ts` | Wire validator into `validateWarnings` | 1 |
| 4 | `.claude/workflow/skill-shape-contract.md`, `templates/skill-log-template.md`, `_shared/subroutines/logging/execution-log.md`, `_shared/common-boilerplate.md` | Document required `Route:` line | 1 |
| 5 | `.claude/hooks/tests/test-log-route.ts` | Present / missing / unknown-file cases | 1 |
| 6 | `.claude/hooks/validation/validate-phase-sequence.ts` | DONE-log escape per D2/D3 | 3 |
| 7 | `.claude/hooks/tests/test-phase-sequence-done-log.ts` | Fixture: DONE log allows next-phase transition; absent log blocks | 3 |
| 8 | `.claude/hooks/userprompt/userprompt-controls.ts` | `batchCompletionLine` + dispatch wiring per D4 | 4 |
| 9 | `.claude/hooks/tests/test-task-notification.ts` | Handler test: line emitted, no notification → null, malformed → no throw | 4 |
| 10 | `.claude/workflow/orchestrator/parallel.md` | One-line-per-completed-batch rule (D6, only if absent) | 4 |
| 11 | `.claude/workflow/scripts/collect-analytics.sh` | Successor collector per D5 | 2 |
| 12 | `package.json` | Append the three tests to `hooks:selftest` | 5 |
| 13 | `.claude/hooks/checksums.json` | Regenerate after all hook edits | 5 |

## Verification

- `bun .claude/hooks/tests/test-log-route.ts`, `test-phase-sequence-done-log.ts`, `test-task-notification.ts` each exit 0.
- `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify` exit 0 on the leaf branch.
- `bun run hooks:typecheck` exit 0.
- Concrete scenario for D3: fixture workspace state at phase N, one handoff JSON for phase N whose `log_path` holds a log with `status: success`; `validatePhaseSequence` for phase N+1 returns `allowed: true`. Delete the log → same call returns `allowed: false`.

## Open limitation

The D2 check is existential: it proves the current phase produced at least one DONE log, not that a batch queue fully drained. Queue-drain detection stays with the orchestrator, which advances only after all batch notifications arrive. A premature next-phase spawn after batch 1 of N would pass the hook; recorded here for review rather than solved in this leaf.

## Notes

- `parallel.md` is co-owned with orchestrator-docs-skill-lane (D6); merge order determines who writes the doc line. The notification handler code is exclusively this leaf's.
- No brief/design conflicts found; the design's "log_path is the only output field the DONE check needs" matches the merged slim contract.
