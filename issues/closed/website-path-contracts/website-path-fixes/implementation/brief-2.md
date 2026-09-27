# Brief 2: allocator .spec resolution + allocator tests

## 1. Goal

`allocateRunDir` resolves `.spec/...` and `/.spec/...` deliverable paths onto the repo root via the shared `resolveRepoPathField`, instead of treating `/.spec/...` as a filesystem-root path. Plan D3, D5; criteria C3, C4, C5.

Binding facts: today `allocate-run-dir.ts` calls `resolve(deliverableDir)`, so `/.spec/...` resolves to the filesystem root. The shared `resolveRepoPathField` (exported from `.claude/hooks/infrastructure/paths.ts`, implemented in `.claude/skills/_shared/libraries/repo-paths/index.ts`) joins `.spec` forms onto the repo root and resolves `.spec/...` and `/.spec/...` identically. Detection regex, copied from `.claude/hooks/infrastructure/handoff.ts:40`: `/^\/?\.spec(?:\/|$)/`. Import precedent for skills importing from hooks infrastructure: `.claude/skills/_shared/scripts/check-batch-reads.ts:6`.

## 2. Numbered acceptance criteria

1. `allocateRunDir('/.spec/workspaces/<ws>/<deliverable>', phase)` creates the run dir under the repo root; the test spawns the real script with a temp repo as resolver root and asserts nothing is created at the filesystem root.
2. `.spec/...` without a leading slash resolves to the same directory as its leading-slash form.
3. A real absolute non-`.spec` path keeps today's behavior, and all existing run-fixtures cases pass unchanged.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts` (bug site)
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (copy an existing `allocate*Case` function as the pattern)
- `.claude/hooks/infrastructure/handoff.ts:30-60` (rule precedent)
- `.claude/skills/_shared/libraries/repo-paths/index.ts:100-145` (`resolveRepoPathField` behavior)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts`: import `resolveRepoPathField` from `../../../hooks/infrastructure/paths`; in `allocateRunDir`, when `/^\/?\.spec(?:\/|$)/` matches the input (after backslash-to-slash normalization for the test only), resolve the parent with `resolveRepoPathField`, else keep `resolve()`.
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`: three new case functions following the existing `allocate*Case` shape, registered in `runHelperCases`:
  - leading-slash case: temp dir as fake repo root (create `<tmp>/.claude/workflow/orchestrator.md` marker so root detection works, or set `CLAUDE_PROJECT_DIR`); spawn with `env: { ...process.env, CLAUDE_PROJECT_DIR: <tmp>, TAMDOMA_TEST_SPEC_ROOT: <tmp>/.spec }`; assert exit 0, run dir exists under `<tmp>/.spec/...`, and the filesystem-root `/.spec` path was not created.
  - slashless-equivalence case: same setup, `.spec/...` input produces the identical run dir as `/.spec/...` input.
  - absolute-path case: a real absolute tmp path resolves exactly as today (`join(resolve(deliverable), ...)`).

Signatures: `allocateRunDir(deliverableDir: string, phase: string): { runDir: string; attempt: number }`, `resolveRepoPathField(inputPath: string): string`, `Bun.spawnSync(cmd, { env })`.

## 5. Do-not, reasons and exceptions

1. Do not add a containment check; the design excludes it because the shared resolver does not provide it. No exception.
2. Do not change `resolve()` behavior for non-`.spec` paths; criterion 3 requires byte-identical behavior. No exception.
3. Do not write a second path resolver; import the shared one. Exception: a revised brief from B.
4. Do not change scope or an interface on mismatch; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.

Reasons restated: containment is locked out of scope; non-`.spec` behavior is pinned by existing tests; a second resolver duplicates the shared rule and drifts; mismatches go back to B because only B can revise the contract.

## 6. Ordered steps

1. In `run-fixtures.ts`, add the three case functions and register them (criteria 1-3). Run the runner; criterion 1 must fail first (old code resolves to filesystem root and the spawn fails or mistargets), criterion 3 passes.
2. In `allocate-run-dir.ts`, add the import and the `.spec`-form branch (criteria 1-2).
3. Rerun the runner; all cases including the three new ones pass.
4. Run the section 7 gate.

Advisory size: 2 files, under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Gate (run from the worktree root):

```sh
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted evidence run:

```sh
bun run test:audit-design-impeccable
```

## 8. Done-when, evidence and report

Done when all three section-2 criteria hold with pasted command results. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
