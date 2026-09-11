# Plan: selftest-green-and-blocking

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: six failures across the four named files, matching the brief exactly.

## Decisions

- D1: `.claude/workspaces/website/blueprints/local-business-website.md` line 18 — `actor: system` becomes `actor: user` on `info-gathering`. `subroutines: [batch/batch-writer]` on `content-writing-execution` (lines 46-48) stays. No other byte in the file changes.
- D2: `.claude/hooks/tests/test-parallel-execution-mandate.ts`, test at line 593 — skip the `validateParallelExecution` dispatch assertion for batch-route phases, where batch-route means any entry of `phase.subroutines` starts with `batch/`. One-line comment names the reason: batch inputs are prep outputs and cannot exist at declaration time. The `affectedPhases` name assertion is unchanged, so `content-writing-execution` still appears in `WEBSITE_UNIT_EXECUTION_PHASE_NAMES` and the advertising `mockups` subroutine assertion still runs. No new helper module; use the parsed `subroutines` field already returned by `parseBlueprintPhases`.
- D3: `.claude/hooks/tests/test-input-manifest-vocabulary.ts` — add `'dev-build-astro/phases/font-setup.inputs.required.project_path'` to `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` in sorted position (between `.../environment-check.inputs.required.output_path` and `.../plugin-dependency-setup.inputs.required.output_path`). No other entry added or removed.
- D4: `issues/config.yaml` — move `bun run hooks:selftest` from `advisory` to `checks.selftest`; remove the `advisory` key since it becomes empty. `test` and `test_changed` stay byte-identical.
- D5: No hook source changes. `validate-parallel-execution.ts`, `validate-handoff-schema.ts`, `phase-actor.ts`, `user-phase-gate.ts` and all other hook code are untouched; the suite goes green by aligning fixtures with resolved facts.

## Read-first

- `.claude/workspaces/website/blueprints/local-business-website.md` (lines 14-18, 42-48)
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` (lines 34-76, 593-625)
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (lines 79-107, 414-428)
- `.claude/hooks/infrastructure/phase-actor.ts` (`ParsedPhase.subroutines`, lines 256-276)
- `issues/config.yaml`
- `package.json` (`hooks:selftest` chain)

## Interfaces

- `parseBlueprintPhases(blueprint)` returns `ParsedPhase[]`; `ParsedPhase.subroutines?: string[]` holds the declared entries.
- `validateParallelExecution({ taskContent, fullSkillPath, skillName, handoffSubroutines, handoffInputs, blueprint, phase })` — call shape already in the test, unchanged.

## Ordered checklist

1. Blueprint: `actor: user` on `info-gathering` → `test-phase-actor.ts` and `test-user-phase-gate.ts` pass with existing assertions.
2. Mandate test: batch-route skip on the dispatch assertion only → `test-parallel-execution-mandate.ts` passes.
3. Vocabulary test: one added binding string → `test-input-manifest-vocabulary.ts` passes.
4. `issues/config.yaml`: `selftest` under `checks`, `advisory` removed.
5. Full verification below.

## Acceptance criteria

1. `local-business-website.md` `info-gathering` declares `actor: user`; `subroutines: [batch/batch-writer]` on `content-writing-execution` stays.
2. `test-phase-actor.ts` and `test-user-phase-gate.ts` pass, assertions unchanged.
3. Mandate test skips dispatch for phases whose declared subroutines include a `batch/*` entry, with the one-line reason comment; every other phase still dispatched and asserted.
4. Reviewed list includes `dev-build-astro/phases/font-setup.inputs.required.project_path` and no other delta.
5. `bun run hooks:selftest` exits 0; `bun run hooks:parity` and `bun run contracts:verify` exit 0.
6. `issues/config.yaml` has `selftest: bun run hooks:selftest` under `checks`, no `advisory` entry for it; `test`/`test_changed` byte-identical.

## Verification

Run each file alone, then the full chain:

```text
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-phase-actor.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-user-phase-gate.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts
bun run hooks:selftest
bun run hooks:parity && bun run contracts:verify
```

The selftest chain is a single `&&` list, so a pass proves every file. The pre-existing `docs:check-merge-recipe-coverage` failure is out of scope.

## Open limitation

The "sometimes the system" delegation case for `info-gathering` has no mechanism; tracked in the chart's Not Yet Specified. The batch exemption and the blueprint `batch/batch-writer` declaration are deleted together by the Skill-lane rebuild when `batch/*` subroutines go.

## Dependencies

None.
