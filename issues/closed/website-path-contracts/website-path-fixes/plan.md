# Plan: website-path-fixes

Direct synthesis (`debate: no`). Brief and design agree; no conflict to record.
Design names no credentials, so no env presence check applies.

## Read-first

- `.claude/hooks/validation/validate-spec-path.ts` (pattern list, `decideSpecPath`)
- `.claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts` (bug site)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathField` impl)
- `.claude/hooks/infrastructure/paths.ts` (re-export; import source)
- `.claude/hooks/infrastructure/handoff.ts:34-35` (leading-slash rule precedent)
- `.claude/hooks/tests/validate-spec-path.test.ts` + `tests/harness/temp-project-root.ts`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`
- `.claude/skills/_shared/scripts/check-batch-reads.ts:6` (skills-import-hooks precedent)

## Needed interfaces

- `decideSpecPath(normalized: string, workspace: string | null): SpecPathResult`
- `validateSpecPath(filePath: string): SpecPathResult`
- `resolveRepoPathField(inputPath: string): string`
- `allocateRunDir(deliverableDir: string, phase: string): AllocateRunDirResult`
- `createTempProjectRoot(prefix: string): TempProjectRoot` (sets `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`)
- `Bun.spawnSync(cmd, { env })` for allocator tests with temp-root env

## Decisions

- D1: Add one `infrastructure/deploy.yaml` entry to the workspace pattern list in `buildWorkspaceOutputPatterns` (validate-spec-path.ts:156-226), matched via `buildValidSpecPatterns` before any advisory.
- D2: Add `SpecPatternFamily` member `infrastructure`, non-framework-owned. Do not touch `FRAMEWORK_OWNED_FAMILIES` or `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT`.
- D3: In `allocateRunDir`, route only `.spec`/`/.spec` forms through `resolveRepoPathField` imported from `../../../hooks/infrastructure/paths`; detection regex `/^\/?\.spec(?:\/|$)/` copied from handoff.ts:40. All other paths keep `resolve()`.
- D4: Validator tests go in `.claude/hooks/tests/validate-spec-path.test.ts` using `createTempProjectRoot` and the real `validateSpecPath`. Allocator tests go in `run-fixtures.ts` as new case functions spawning the real script with `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` pointed at a temp root.
- D5: No containment check in the allocator; `resolve()` of a non-`.spec` path is byte-identical to today, so existing run-fixtures cases pass unchanged.
- D6: Verification is `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run test:audit-design-impeccable`.

## Acceptance criteria

- C1: Writing `.spec/workspaces/<ws>/infrastructure/deploy.yaml` produces no advisory; test drives the real validator.
- C2: Unknown workspace lane still advises, traversal is still rejected, protected shared infrastructure paths still protected; tests cover each.
- C3: `allocateRunDir('/.spec/workspaces/<ws>/<deliverable>', phase)` creates the run dir under the repo root; test uses a temp repo as resolver root and asserts nothing is created at the filesystem root.
- C4: `.spec/...` without leading slash resolves to the same directory as its leading-slash form.
- C5: A real absolute non-`.spec` path keeps today's behavior; existing allocator tests pass unchanged.
- C6: `bun run hooks:typecheck`, `bun run hooks:verify`, and the test-audit-design-impeccable tests pass.

## Checklist

1. `validate-spec-path.ts`: add `infrastructure` to `SpecPatternFamily` + one `infrastructure/deploy\.yaml` workspace entry → C1.
2. `validate-spec-path.test.ts`: valid deploy.yaml case (no advisory), unknown-lane advisory case, traversal rejection case, shared-infrastructure protection case → C1, C2.
3. `allocate-run-dir.ts`: `.spec`-form branch via `resolveRepoPathField`, else `resolve()` → C3, C4, C5.
4. `run-fixtures.ts`: leading-slash case (temp root, assert absent at filesystem root), slashless-equivalence case, absolute-path-unchanged case → C3, C4, C5.
5. Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run test:audit-design-impeccable` → C6.

No agent or human doc is affected; the five producer docs stay untouched per the design exclusion.

## Open limitation

The allocator still `mkdir -p`s any resolved parent with no containment check; the shared resolver does not provide one and the design excludes adding it.

## Dependencies

None.
