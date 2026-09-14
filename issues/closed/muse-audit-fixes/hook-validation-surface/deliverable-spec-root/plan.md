# Plan: deliverable-spec-root

Debate off (`debate: "no"`); direct synthesis from brief + locked design.

## Decisions

- D1: Rewrite `resolveRepoRelativePath` in `.claude/hooks/infrastructure/deliverable-verification.ts` as: normalize `inputPath` via `.replace(/\\/g, '/').replace(/^\/+/, '')`; if `normalized.split('/')[0] === '.spec'` return `resolveRepoPathField(normalized)`; otherwise return `resolveInRepo(inputPath.replace(/^[/\\]+/, ''))` — the base expression verbatim. The slash conversion feeds only the `.spec` check and the string handed to `resolveRepoPathField`; the non-`.spec` branch keeps the original input so every non-`.spec` input resolves byte-for-byte as on base (an interior backslash like `foo\bar` must not become `foo/bar` on POSIX).
- D2: Add `resolveRepoPathField` to the existing `from './paths'` import. `paths.ts` is untouched; it already re-exports the symbol from `skills/_shared/libraries/repo-paths`.
- D3: Export `resolveRepoRelativePath` so the table test asserts resolved paths directly. Precedent: `setTestSpecRoot`/`resetTestSpecRoot` test-helper exports in `paths.ts`. No other surface change.
- D4: The sandbox test declares the `.spec/...` deliverable through the log's `## Deliverables Created` list, never through `handoff.outputs` — check 3 resolves `outputs.*` via `resolveInRepo` and would fail a `.spec` path under the sandbox by design. That surface stays on `resolveInRepo`; it is the locked scope, not a defect.
- D5: Table test asserts spec-routing inputs equal `path.join(testSpecRoot, 'x')` and non-spec inputs equal the base formula `resolveInRepo(input.replace(/^[/\\]+/, ''))` — literal byte-for-byte comparison against the base expression instead of hardcoded absolutes.
- D6: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after any rebase (lesson 2026-09-12/13: checksums after rebase and after post-generation edits; never hand-edit).

## Brief vs live code note (for review)

The brief describes "current normalization (backslashes to slashes, all leading separators stripped)" — the live function only strips leading separators; no backslash conversion exists today. Read with done-criterion 2, the intent is unambiguous: conversion applies to `.spec` detection and the `resolveRepoPathField` argument only; the non-`.spec` branch stays byte-for-byte. D1 implements that reading.

## Read-first

- `.claude/hooks/infrastructure/deliverable-verification.ts` — target; `resolveRepoRelativePath` at top, called by `readDeliverablesCreatedPaths` and `collectDeliverablePaths`.
- `.claude/hooks/tests/deliverable-verification.test.ts` — test home; `TEMP_ROOT`/`writeTempFile`/`repoStylePath` helpers already exist.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` (line 120), `resolveRepoPathWithOps` (line 99): `normalizePath` trims/unquotes/converts backslashes, first segment `.spec` joins `specBaseDir()` which honors `TAMDOMA_TEST_SPEC_ROOT`.
- `.claude/hooks/infrastructure/paths.ts` — re-export surface; `setTestSpecRoot`/`resetTestSpecRoot` at bottom.
- `.claude/hooks/tests/content-path-matching.test.ts` — `setTestSpecRoot` usage pattern.
- `.claude/hooks/tests/hook-runtime-overhead.test.ts` — must stay green; asserts module content via `readRepoFile`.

## Interfaces

- `resolveRepoPathField(inputPath: string): string` — from `./paths` (module under test).
- `setTestSpecRoot(specRoot: string): void`, `resetTestSpecRoot(): void` — from `../infrastructure/paths` (test).
- `resolveInRepo(...segments: string[]): string` — already imported in module; imported in test for the base-formula assertion.
- `runDeliverableVerification(logPath, handoff)` — public entry for the sandbox test.

## Ordered checklist

1. `.claude/hooks/infrastructure/deliverable-verification.ts` — apply D1–D3 (import, rewrite, export). No other edits.
2. `.claude/hooks/tests/deliverable-verification.test.ts` — add two tests:
   a. Sandbox routing (criterion 1): `setTestSpecRoot(path.join(TEMP_ROOT, 'spec-root'))`; write `<sandbox>/deliverables/spec-root-probe.md`; log lists `- .spec/deliverables/spec-root-probe.md` under `## Deliverables Created`; `runDeliverableVerification(repoStylePath(logPath), {})` passes. Fails on pre-change code (resolves to `<repo>/.spec/...`, absent).
   b. Table (criterion 2): `.spec/x`, `/.spec/x`, `\\.spec\\x` → `path.join(testSpecRoot, 'x')`; `.specification/x`, `/home/x`, `"quoted"`, ` padded `, `//x` → `resolveInRepo(input.replace(/^[/\\]+/, ''))`.
   c. `resetTestSpecRoot()` in `afterAll` alongside the existing `TEMP_ROOT` cleanup; no `return` inside `finally` (lesson 2026-09-14).
3. `bun test ./.claude/hooks/tests/deliverable-verification.test.ts` — green (`./` prefix required; bare path is a name filter, lesson 2026-09-13).
4. Confirm criterion-1 test is red on the pre-change module: stash only the module edit, rerun, restore.
5. `bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts` — green.
6. `bun run hooks:parity` and `bun run contracts:verify` — green.
7. `bun .claude/hooks/scripts/generate-checksums.ts` — last write; rerun after rebase; `.claude/hooks/checksums.json` matches committed bytes of both touched files.

## Acceptance criteria

1. New sandbox test passes on the change and fails on the pre-change module.
2. Table test: three `.spec` forms route to `TAMDOMA_TEST_SPEC_ROOT`; five non-spec forms resolve identically to base.
3. `hook-runtime-overhead.test.ts` passes.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `checksums.json` regenerated last and matches committed bytes.

## Open limitation

`logPath`, top-level `deliverable_dir`, and `outputs.*` path values still resolve via `resolveInRepo` and ignore the test spec root; only log-listed deliverables and `outputs.deliverable_dir` scans route. Locked scope — wholesale resolver adoption is foreclosed by the design.
