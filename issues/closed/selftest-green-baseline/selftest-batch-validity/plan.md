# Plan: selftest-batch-validity

Debate off (`debate: "no"`); synthesized directly from brief and design. Verdict already established by reproduction: both named cases pass at framework HEAD (10/10 file run) and fail in the consumer repo `north-fork-radiance` at `d500d823` with `handoff-blueprint-mismatch: handoff declares test-blueprint but active workspace resolves local-business-website`.

## Root cause

`bunfig.toml` preloads `spec-sandbox-preload.ts`, which calls `setTestSpecRoot()` — a runtime `process.env[TAMDOMA_TEST_SPEC_ROOT]` write. `Bun.spawnSync` without an explicit `env` option does NOT inherit runtime env mutations (verified: spawned `printenv` sees the var unset while the parent has it). So `run()`'s spawned `bun validate-handoff.ts` reads the LIVE repo `.spec`, not the sandbox. Framework HEAD has no `.spec` → `unavailable` → VALID. The consumer has an active `website` workspace on `local-business-website` → `handoff-blueprint-mismatch`, deterministically, on every environment. WSL2 was incidental.

## Decisions

- D1: Verdict is environment-dependent for both cases (`:143` batch handoff, `:221` repair handoff). The generated handoffs are schema-valid; the spawned validator resolves ambient `.spec/orchestrator/state.md` workspace state. No product defect, no stale fixture. Re-verify before editing: clean file run → 10 pass; plant a foreign `.spec` in the worktree → both cases fail with the mismatch error.
- D2: Fix in the test's `run()` helper (`batch-scripts.test.ts:33-36`): add `env: { ...process.env }` to the `Bun.spawnSync` options. One line; every spawned script then honors the preload's sandbox spec root, matching the preload's documented contract ("Hooks spawned by tests inherit this spec root"). Covers both named cases and all other spawns in the file.
- D3: Add one hermetic regression pin at file end: set `process.env.TAMDOMA_TEST_SPEC_ROOT` to a fixture foreign-spec dir (written via `writeFixture` under `fixtureRoot/foreign-spec`: root `orchestrator/state.md` with `workspace: website`, plus `workspaces/website/orchestrator/state.md` with `mode: blueprint`, `blueprint: local-business-website`), call `validateHandoff` on the already-emitted `testpfx-r1-b1.json`, assert exit 1 and `handoff-blueprint-mismatch` in output; restore the env var in `finally`. Red before D2 (child never sees the var → VALID), green after. This is the environment-verdict analog of criterion 3's negative test: it pins the fixed mechanism. Use the literal `'TAMDOMA_TEST_SPEC_ROOT'` string, matching sibling tests (`deliverable-verification.test.ts:22`).
- D4: No changes to `validate-handoff-schema.ts`, `validate-handoff.ts`, or the batch scripts. Ambient-state resolution is intended validator behavior in production; the defect is the test's spawn not propagating the sandbox. Schema untouched per design exclusion.
- D5: Report at `implementation/report.md` in the registered checkout's issues tree, not the worktree (leaf artifacts in the worktree get force-committed then rejected by requireCodeOnly). It states the verdict per case, the observed validator error text, the spawnSync env-inheritance mechanism, and red/green evidence.

## Read-first

- `.claude/hooks/tests/batch-scripts.test.ts` — `run()` :33-36, `writeFixture` :38-43, `validateHandoff` :108-110, named cases :143 and :221, `fixtureRoot` :28
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — the sandbox contract the spawn must honor
- `.claude/hooks/infrastructure/paths.ts` — `setTestSpecRoot` :313, `specPath` :67, `workspaceSpecDir` :203
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `TEST_SPEC_ROOT_ENV` :5, `specBaseDir` :88-91
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveHandoffPhaseContext` :155-180 (mismatch error site)
- `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhaseSnapshot` :414, `parseEffectivePhases` :433
- `issues/seeds/8-hooks-selftest-has-6-failing-tests-on-a.md` — baseline report
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — artifact location rule

## Interfaces

- `Bun.spawnSync(cmd, { cwd, stdout, stderr, env })` — explicit `env` replaces default inheritance; `{ ...process.env }` propagates runtime mutations.
- `validate-handoff.ts <skill> <handoff-path>` → `validateHandoffSchema` → `readEffectivePhases` → `specPath('orchestrator','state.md')` → `rootSpecDir()` honors `TAMDOMA_TEST_SPEC_ROOT`.
- `writeFixture(rel, content)` — existing helper; reuse for the pin's foreign-state files.
- Foreign-spec fixture shape (verified live): root `orchestrator/state.md` frontmatter `workspace: website`; `workspaces/website/orchestrator/state.md` frontmatter `mode: blueprint`, `blueprint: local-business-website`, `phase: information-architecture`.

## Ordered checklist

1. Baseline evidence: `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` → record 10 pass.
2. Red evidence: plant `.spec/orchestrator/state.md` (`workspace: website`) and `.spec/workspaces/website/orchestrator/state.md` (blueprint `local-business-website`) in the worktree root, re-run the file → record both named cases failing `handoff-blueprint-mismatch`. Remove `.spec` after recording.
3. Apply D2 (`env` in `run()`) and D3 (pin test).
4. Re-plant `.spec`, re-run → all tests pass including the pin. Remove `.spec`.
5. Clean re-run → all pass.
6. Write `implementation/report.md` in the registered checkout per D5.
7. `bun run hooks:selftest`, then `bun run hooks:parity && bun run contracts:verify`.

## Acceptance criteria

1. `implementation/report.md` states the verdict per case with the validator error observed at HEAD (`handoff-blueprint-mismatch` under consumer-equivalent `.spec` state; `VALID` clean).
2. Both cases pass in `bun run hooks:selftest` on the leaf worktree.
3. Criterion 3's product-defect negative test is N/A (environment verdict); the D3 pin covers the fixed mechanism instead.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.

## Verification

```text
bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts   # clean and with planted .spec
bun run hooks:selftest
bun run hooks:parity && bun run contracts:verify
```

## Open limitation

The consumer repo stays red until it takes a framework update containing this fix; the leaf repairs the framework test, not the consumer checkout. The D3 pin depends on `local-business-website` remaining resolvable under `.claude/workspaces/website/blueprints/`; if it is renamed the pin fails loudly and is updated.

## Dependencies

None. `fixture-isolation` is merged at base `1f6f247`; the suite is safe to run.

## Implementation notes

- The same spawnSync env-inheritance mechanism may explain the sibling leaf's three Skill-return lifecycle failures if those cases spawn hooks that read `.spec` state; the report should carry this observation for `selftest-skill-return`.
