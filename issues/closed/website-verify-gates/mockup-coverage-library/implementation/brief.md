# Implementation brief: mockup-coverage-library

## 1. Goal

Implement plan.md D1–D10: sentence-granularity coverage with `pages` filter, comment/table/blockquote/markdown handling, stdout summary + report under deliverable dir, in-skill gate invocation from the two page subroutines, and `bun:test` fixture harness.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` passes all fixtures (20 existing + 5 new `defects/*`).
2. The 5 new defect fixtures fail on the pre-fix library (evidence captured before lib changes).
3. `run-coverage.ts --handoff <path> [--pages csv]` accepts producer or test-verify handoff, prints one line `COVERAGE <status> matched=N missing=N invented=N`, writes `<deliverable_dir>/_coverage-report.json`, never writes `log_path`.
4. `build/page-builder.md` and `finalize/page-assembler.md` invoke the runner on their own output; failed gate = FAIL finding.
5. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Delegation

- brief-1: defect fixtures + harness `producer_inputs` passthrough + pre-fix evidence.
- brief-2: library changes (D1–D8) + harness conversion to `verify-fixtures.test.ts` + package.json repoint (D10).
- brief-3: INDEX.md contract rewrite + subroutine gate steps (D9).

## 4. Commands

Changed-tests (workers): `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=dc6688cb7813a1607919f172d3d9706f75a6a743`.
Full suite (B): `bun run hooks:parity && bun run contracts:verify` plus the fixture `bun test` and one real CLI run.
