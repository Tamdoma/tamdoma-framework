# Implementation brief: run-trace-and-advance

## 1. Goal

Implement plan.md D1–D8: a required `Route:` line in every skill execution log enforced by a new write-time validator; a `subroutines_read` + `handoff` analytics successor script; a DONE-log escape in the phase-sequence validator so the next phase in sequence is accepted once a DONE log exists for the current phase; and one status line per completed batch emitted when a background fork's task notification arrives.

## 2. Acceptance criteria

1. A Write/Edit to a `.spec/**/logs/` path without a `Route:` line is blocked with `log-route-missing`; a `Route:` naming a route absent from the skill's `routes:` map is blocked with `log-route-unknown`; a `local-plan` entry or route-resolved subroutine id with no file is blocked with `log-route-file-missing`. `Route: whole-skill` is accepted for skills without subroutines. Tests cover present, missing and unknown-file cases.
2. `.claude/workflow/scripts/collect-analytics.sh` emits `subroutines_read` and `handoff` columns in `agent-runs.tsv`; `handoff` falls back to a transcript-wide grep so no row shows `(no handoff)` when a handoff existed.
3. `validatePhaseSequence` allows the immediate next slot when a DONE log (non-empty, `status: success|partial`) exists at a current-phase handoff's `outputs.log_path`; without that log the transition stays blocked. Fixture test proves both directions. No PostToolUse dependency.
4. `userprompt-controls.ts` emits one `Batch <label> complete — log: <path>` line per completed batch when a `<task-notification>` arrives; `parallel.md` carries the one-line-per-completed-batch rule (added only if absent).
5. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0 on the leaf branch.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/batch-model/run-trace-and-advance/plan.md` — decisions D1–D8
- `.claude/hooks/validation/validate-log-size.ts` — `isLogPath` to reuse
- `.claude/hooks/index.ts` — `validateWarnings` wiring point
- `.claude/hooks/infrastructure/validation-profile.ts` — profile registration
- `.claude/hooks/infrastructure/subroutine-registry.ts`, `skill-registry.ts` — `resolveSubroutinePath`, `getSkillByName`, routes map
- `.claude/skills/_shared/scripts/inject-context.ts` — canonical subroutine file resolution (flat then nested `SKILL.md`)
- `.claude/hooks/validation/validate-phase-sequence.ts` — `validateResolvedTarget`, `blueprintNamesEquivalent`
- `.claude/hooks/userprompt/userprompt-controls.ts` — dispatch table
- `.claude/hooks/posttool/posttool-agent.ts` — LOG_PATH_PATTERNS
- `.claude/hooks/tests/test-parallel-with-phase-flow.ts` — fixture pattern (`TAMDOMA_STATE_PATH`, `createTempProjectRoot`)
- `issues/history/learnings-2026-09-08/analytics/collect-analytics.sh` — collector to succeed
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

Delegated as four sequential sub-briefs (brief-1..brief-4); B then appends the three test files to `hooks:selftest` in `package.json` and regenerates `.claude/hooks/checksums.json`.

Interfaces: `isLogPath`, `extractFrontmatter`/`isFrontmatterError`, `resolveInRepo`/`specPath`/`normalizeRepoRelative`, `emit`/`writeHookSpecificOutput`/`exitAllow`, `isEnabled`/`shouldBlock`/`getProfile`, `getSkillByName`, `parseHandoffFile`/`extractHandoffPathFromText`.

## 5. Do-not

- Do not change the phase-sequence hook to write state — it stays read-only; orchestrator owns `state.md` advancement.
- Do not touch `issues/history/learnings-2026-09-08/analytics/collect-analytics.sh` — it is a dated history artifact; write the successor under `.claude/workflow/scripts/`.
- Do not add a `Turns` line to the log contract — that belongs to batch-skills.
- Do not duplicate the `parallel.md` status-line rule if already present.
- Do not commit anything under `issues/` — artifacts live in the registered checkout only.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B.

## 6. Ordered steps

brief-1: Route validator + contract docs + test (criteria 1).
brief-2: DONE-log escape in validate-phase-sequence + fixture test (criterion 3).
brief-3: task-notification handler + parallel.md line + test (criterion 4).
brief-4: analytics successor script (criterion 2).
B: package.json selftest wiring, checksums regen, full suite, report, commit.

## 7. Commands

`test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc`. Each worker also runs its own new test file directly.

## 8. Done-when

All five acceptance criteria verified, full suite green, code committed on `run-trace-and-advance` branch, report filled below.

Changed files and reasons:
- `.claude/hooks/validation/validate-log-route.ts` (new) — Route-line validator, four named errors, inject-context file resolution (D1)
- `.claude/hooks/index.ts`, `.claude/hooks/infrastructure/validation-profile.ts` — wiring + `log-route` safety/BLOCK registration
- `.claude/hooks/validation/validate-phase-sequence.ts` — `currentPhaseDoneLogPath` + +1-slot escape (D2/D3)
- `.claude/hooks/userprompt/userprompt-controls.ts` — `batchCompletionLine` + `handleTaskNotification` dispatch branch (D4)
- `.claude/workflow/scripts/collect-analytics.sh` (new) — successor collector with `subroutines_read` + `handoff` columns (D5)
- `.claude/workflow/orchestrator/parallel.md` — one status line per completed batch rule (D6)
- `.claude/workflow/skill-shape-contract.md`, `templates/skill-log-template.md`, `_shared/subroutines/logging/execution-log.md`, `_shared/common-boilerplate.md` — Route-line contract docs (D7)
- `.claude/hooks/tests/test-log-route.ts`, `test-phase-sequence-done-log.ts`, `test-task-notification.ts` (new) — 21 tests total
- `package.json` — three tests appended to `hooks:selftest`; `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` — sanctioned additions list; `.claude/hooks/checksums.json` — regenerated

Tests run:
- `bun .claude/hooks/tests/test-log-route.ts` — 9/9 pass
- `bun .claude/hooks/tests/test-phase-sequence-done-log.ts` — 7/7 pass
- `bun .claude/hooks/tests/test-task-notification.ts` — 5/5 pass
- `bash .claude/workflow/scripts/collect-analytics.sh` on a fixture transcript — `subroutines_read=1`, `handoff=foo` (fallback `handoff=bar` verified)
- `AKROGON_BASE=89113b053 bun run hooks:selftest` — exit 0
- `AKROGON_BASE=89113b053 bun run hooks:parity` — 34/34 pass, exit 0
- `bun run contracts:verify` — `contracts: ok`, exit 0 (pre-existing warnings only)
- `bun run hooks:typecheck` — one pre-existing error in `issues/.scripts/lifecycle/run-status-boundaries.ts:204`, identical on the base commit (verified via stash); not a leaf check

Known limitations:
- DONE-log check is existential (one qualifying handoff suffices), not queue-drain proof — recorded in plan.md
- `validateLogRoute` skips empty content (unreconstructable Edit); empty logs are caught by deliverable verification
- `Route: whole-skill` acceptance with a `subroutines/` dir checks `routes['whole-skill']`/`routes['default']` for an empty list

Unverified criteria: none
