# Implementation brief: selftest-green-and-blocking

## 1. Goal

Make `bun run hooks:selftest` exit 0 by aligning fixtures with resolved facts, per plan decisions D1-D3 and D5. Six failures across four test files; no hook behaviour changes. D4 (`issues/config.yaml`) is B-owned in the registered checkout and is out of worker scope.

## 2. Acceptance criteria

1. `.claude/workspaces/website/blueprints/local-business-website.md` phase `info-gathering` declares `actor: user`. The `subroutines: [batch/batch-writer]` entry on `content-writing-execution` stays. No other byte changes.
2. `test-phase-actor.ts` and `test-user-phase-gate.ts` pass with existing assertions unchanged.
3. In `test-parallel-execution-mandate.ts`, the test "five shipped blueprints preserve their authored no-evidence unit-skill phase shapes" skips the `validateParallelExecution` dispatch assertion for phases whose declared `subroutines` include a `batch/*` entry, with a one-line comment naming the reason (batch inputs are prep outputs and cannot exist at declaration time). The `affectedPhases` name assertion is unchanged; every other phase is still dispatched and asserted.
4. `test-input-manifest-vocabulary.ts` `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` includes `'dev-build-astro/phases/font-setup.inputs.required.project_path'` in sorted position; no other entry added or removed.
5. All four named test files pass individually under the preload.

## 3. Read-first

- `.claude/workspaces/website/blueprints/local-business-website.md` (lines 14-18, 42-48)
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` (lines 34-76, 593-625)
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (lines 79-107, 414-428)
- `.claude/hooks/infrastructure/phase-actor.ts` (`ParsedPhase.subroutines`, lines 256-276)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `local-business-website.md` line 18: `actor: system` → `actor: user` on `info-gathering` only.
- `test-parallel-execution-mandate.ts` ~line 593: inside the dispatch loop, skip phases where `phase.subroutines?.some((s) => s.startsWith('batch/'))`. `parseBlueprintPhases` already returns `subroutines?: string[]`; no new helper module, no import changes.
- `test-input-manifest-vocabulary.ts` ~line 91: insert `'dev-build-astro/phases/font-setup.inputs.required.project_path',` between the `environment-check` and `plugin-dependency-setup` entries.

## 5. Do-not, reasons and exceptions

- Do not touch any file under `issues/` in this worktree: `akrogon phase` refuses `issues/` paths on the leaf branch and a dirty worktree. `issues/config.yaml` is edited by B in the registered checkout. No exception.
- Do not change hook source (`validate-parallel-execution.ts`, `validate-handoff-schema.ts`, `phase-actor.ts`, `user-phase-gate.ts`, anything under `.claude/hooks/` outside `tests/`): the suite goes green by fixture alignment, not behaviour changes. No exception.
- Do not remove `batch/batch-writer` from the blueprint or change `WEBSITE_UNIT_EXECUTION_PHASE_NAMES`: the declaration stays until the Skill-lane rebuild, and the name assertion must still cover `content-writing-execution`. No exception.
- Do not change any test assertion text or add tests: criteria are the existing files going green. No exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Red evidence: run the four files (commands in section 7), confirm the six failures: 2 in test-phase-actor, 2 in test-user-phase-gate, 1 in test-parallel-execution-mandate, 1 in test-input-manifest-vocabulary.
2. Blueprint edit (criterion 1), then rerun test-phase-actor and test-user-phase-gate green (criterion 2).
3. Mandate test skip (criterion 3), rerun that file green.
4. Vocabulary entry (criterion 4), rerun that file green.
5. Run the section 7 changed-test command.

Advisory size: 3 files, under 15 turns.

## 7. Commands

Changed-test command (run with the env var set):

```text
AKROGON_BASE=1041e492db3b95d29946aa0674f2809d9f2160a3 bun run hooks:parity && bun run contracts:verify
```

Per-file verification (criteria 2-5), each run from the worktree root:

```text
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-phase-actor.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-user-phase-gate.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts
```

Do not run the full `hooks:selftest` chain; B runs it after the last unit.

## 8. Done-when, evidence and report

All five criteria hold, the four files pass, and the changed-test command exits 0, with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
