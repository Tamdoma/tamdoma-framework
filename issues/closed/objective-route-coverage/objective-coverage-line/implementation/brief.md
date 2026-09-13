# Implementation brief: objective-coverage-line

## 1. Goal

Make a routed skill run's coverage of `handoff.objective` explicit and machine-readable: one `Coverage:` line ending the `## Summary` region of every execution log and the returned summary; residue marks the run PARTIAL and blocks phase advancement. Plan decisions D1-D9 in `plan.md` (same directory).

## 2. Acceptance criteria

1. `skill-shape-contract.md` and `invoke-contract.md` state the objective's status with route entries, the Coverage line shape, and the PARTIAL representation; `bun run contracts:verify` and `bun run skills:scan` exit 0.
2. `validate-log-route.ts` requires exactly one non-empty `Coverage:` line as the last non-empty line of the `## Summary` region of every log carrying a `Route:` line; shape `complete` or `residue: <non-empty>`; tests prove block/allow cases.
3. A `status: partial` + `result: PARTIAL` log with `Coverage: residue: <obligation>` is not DONE evidence in `validate-phase-sequence.ts` and skips completion processing in `posttool-skill.ts` exactly as HALT; `Coverage: complete` + `status: success` advances as today. Integration-tested.
4. `skill-log-template.md`, `_shared/subroutines/logging/execution-log.md`, `_shared/common-boilerplate.md`, `_template/SKILL.md` carry the Coverage line; `fixtures/inject-context/write-batch-sample-log.md` passes the new guard.
5. Report pairs two real returned summaries with their logs (complete/success and residue/partial), reviewed for coherence.
6. Exact-route-execution wording at `skill-shape-contract.md:90` unchanged.
7. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.

## 3. Read-first list

- `plan.md` (same directory) — D1-D9, interfaces, checklist.
- `.claude/hooks/validation/validate-log-route.ts` — Route check and Summary split.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `removeFrontmatter`.
- `.claude/hooks/tests/validate-log-route.test.ts` — fixture pattern to copy.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Two delegated units, sequential in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/objective-coverage-line`:

- `brief-1.md` — code, tests, fixture, checksums: new `infrastructure/log-coverage.ts`; edits to `validation/validate-log-route.ts`, `validation/validate-phase-sequence.ts`, `posttool/posttool-skill.ts`; three test files; `write-batch-sample-log.md`; regenerate `checksums.json`.
- `brief-2.md` — contract docs and templates: `skill-shape-contract.md`, `orchestrator/invoke-contract.md`, `templates/skill-log-template.md`, `_shared/subroutines/logging/execution-log.md`, `_shared/common-boilerplate.md`, `_template/SKILL.md`.

Interfaces (fixed by plan): `logSummaryRegion(content: string): string | null`, `logHasResidueCoverage(content: string): boolean`; block codes `log-coverage-missing`, `log-coverage-shape`, `log-coverage-not-last`; return format `<DONE|PARTIAL>\nLog: <path>\nCoverage: <value>`.

## 5. Do-not, reasons and exceptions

- Do not change route resolution, `inject-context.ts`, or the exact-route-execution wording at `skill-shape-contract.md:90` — locked scope; exception: none.
- Do not add a validator heuristic on objective length or content — foreclosed by the operator decision; exception: none.
- Do not touch `pretool-skill.ts` log-collision or `test-verify/SKILL.md:120` — owned by strip-removed-field / out of scope; exception: none.
- Do not weaken the `status: partial` DONE treatment for `Coverage: complete` logs — existing behavior preserved; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: locked scope, foreclosed heuristics, sibling-leaf ownership, preserved DONE semantics; the only exception is a revised brief from B.

## 6. Ordered steps

Per plan checklist: unit 1 (code+tests) then unit 2 (docs). Advisory size: unit 1 ~9 files under 40 turns; unit 2 ~6 files under 25 turns.

## 7. Commands

Workers run `test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec`, plus the targeted tests named in each sub-brief. B runs `bun run hooks:selftest`, `bun run hooks:typecheck`, `bun run skills:scan` after the last unit.

## 8. Done-when, evidence and report

All criteria verified with pasted command output; report at `implementation/report.md` in the registered checkout leaf dir including the two summary/log pairs; code committed on the leaf branch; worktree clean of `issues/` artifacts.
