# Implementation brief: deliverable-spec-root

## 1. Goal

`.spec`-rooted deliverable paths in `deliverable-verification.ts` resolve against `TAMDOMA_TEST_SPEC_ROOT` via `resolveRepoPathField`; every other input resolves byte-for-byte as on base. Plan decisions D1–D5.

## 2. Acceptance criteria

1. A test sets a spec-root sandbox, declares a `.spec/...` deliverable that exists only in the sandbox via the log's `## Deliverables Created` list, and asserts `runDeliverableVerification` passes; it fails on the pre-change module.
2. Table test on the exported `resolveRepoRelativePath`: `.spec/x`, `/.spec/x`, `\\.spec\\x` resolve to `path.join(testSpecRoot, 'x')`; `.specification/x`, `/home/x`, `"quoted"`, ` padded `, `//x` resolve to `resolveInRepo(input.replace(/^[/\\]+/, ''))` — the base formula verbatim.
3. `hook-runtime-overhead.test.ts` passes.
4. `bun run hooks:parity` and `bun run contracts:verify` pass (the section 7 command).
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit; `checksums.json` matches the committed bytes of both touched files. B owns this step and the commit.

## 3. Read-first

- `.claude/hooks/infrastructure/deliverable-verification.ts` — `resolveRepoRelativePath` near the top; called by `readDeliverablesCreatedPaths` and `collectDeliverablePaths`.
- `.claude/hooks/tests/deliverable-verification.test.ts` — existing `TEMP_ROOT`/`writeTempFile`/`repoStylePath` helpers and `afterAll` cleanup.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` (line 120) and `resolveRepoPathWithOps` (line 99): `normalizePath` trims/unquotes/converts backslashes; first segment `.spec` joins `specBaseDir()` which honors `TAMDOMA_TEST_SPEC_ROOT`.
- `.claude/hooks/infrastructure/paths.ts` — re-exports `resolveRepoPathField`, `setTestSpecRoot`, `resetTestSpecRoot`, `resolveInRepo`.
- `.claude/hooks/tests/git-executor.test.ts` (lines ~49–83) — save/restore `process.env.TAMDOMA_TEST_SPEC_ROOT` pattern.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `deliverable-verification.ts`: add `resolveRepoPathField` to the existing `from './paths'` import; rewrite `resolveRepoRelativePath` to:

```ts
export function resolveRepoRelativePath(inputPath: string): string {
  const normalized = inputPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized.split('/')[0] === '.spec') {
    return resolveRepoPathField(normalized);
  }
  return resolveInRepo(inputPath.replace(/^[/\\]+/, ''));
}
```

The non-`.spec` branch keeps the original `inputPath` and the exact base expression — do not pass `normalized` there (an interior backslash like `foo\bar` must not become `foo/bar` on POSIX).

- `deliverable-verification.test.ts`: import `resolveRepoRelativePath` from the module and `resolveInRepo`, `setTestSpecRoot`, `resetTestSpecRoot` from `../infrastructure/paths`. Save `process.env.TAMDOMA_TEST_SPEC_ROOT` at module scope; in `afterAll` restore it via `setTestSpecRoot(orig)` when defined else `resetTestSpecRoot()`, alongside the existing `TEMP_ROOT` cleanup. Never `return` inside `finally`.
- Sandbox test (criterion 1): `const specRoot = path.join(TEMP_ROOT, 'spec-root')`; `setTestSpecRoot(specRoot)`; write `<specRoot>/deliverables/spec-root-probe.md`; write a log under `TEMP_ROOT` containing `## Deliverables Created` then `- .spec/deliverables/spec-root-probe.md`; assert `runDeliverableVerification(repoStylePath(logPath), {}).passed` is true. Do not pass the `.spec` path through `handoff.outputs` — check 3 resolves `outputs.*` via `resolveInRepo` and would fail it by design.
- Table test (criterion 2): same `setTestSpecRoot(specRoot)`; assert the eight inputs above against `path.join(specRoot, 'x')` and `resolveInRepo(input.replace(/^[/\\]+/, ''))` respectively.

Interfaces: `resolveRepoPathField(inputPath: string): string`; `setTestSpecRoot(specRoot: string): void`; `resetTestSpecRoot(): void`; `resolveInRepo(...segments: string[]): string`; `runDeliverableVerification(logPath: string | null, handoff?: Record<string, unknown> | null)`.

## 5. Do-not, reasons and exceptions

- Do not touch `paths.ts` or `repo-paths/index.ts`: the resolver already honors the env root; wholesale adoption is foreclosed by the locked design. No exception.
- Do not normalize the non-`.spec` branch input: criterion 2 requires byte-for-byte parity with base. No exception.
- Do not trim or unquote before the `.spec` check: `"quoted"` and ` padded ` must keep base resolution. No exception.
- Do not change `check 3` (`outputs.*` via `resolveInRepo`) or any other check: locked scope routes only `resolveRepoRelativePath` callers. No exception.
- Do not write under `issues/` in this worktree and do not commit: `akrogon phase` refuses `issues/` paths and B owns checksums plus the commit. No exception.
- Do not add tests beyond criteria 1–2 or change existing assertions. No exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: every exclusion above stands for the reason given; the only exception is a revised brief from B.

## 6. Ordered steps

1. Red evidence: write the two new tests first; run `bun test ./.claude/hooks/tests/deliverable-verification.test.ts` and confirm criterion-1's test fails (`.spec` path resolves to `<repo>/.spec/...`, absent) and the three spec rows of the table fail.
2. Apply the section 4 module edit.
3. Rerun the same file green (criteria 1–2).
4. Run `bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts` green (criterion 3).
5. Run the section 7 changed-test command (criterion 4).

Advisory size: 2 files, under 12 turns.

## 7. Commands

Changed-test command (run with the env var set, from the worktree root):

```text
AKROGON_BASE=1fa86f5f900f36bd397d1558cf7dfac536dab419 bun run hooks:parity && bun run contracts:verify
```

Per-file verification (criteria 1–3), each from the worktree root — the `./` prefix is required, a bare path is a name filter that runs zero tests green:

```text
bun test ./.claude/hooks/tests/deliverable-verification.test.ts
bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts
```

Do not run `bun run hooks:selftest`; B runs the full suite after the last unit. Do not run `generate-checksums.ts`; B owns it.

## 8. Done-when, evidence and report

Criteria 1–4 hold: red evidence captured for the new tests, both test files green, changed-test command exit 0, with pasted command results.

Changed files and reasons: `.claude/hooks/infrastructure/deliverable-verification.ts` (export `resolveRepoRelativePath`, route first-segment `.spec` via `resolveRepoPathField`, non-`.spec` branch byte-identical to base); `.claude/hooks/tests/deliverable-verification.test.ts` (sandbox test + 8-row table test, `TAMDOMA_TEST_SPEC_ROOT` save/restore in `afterAll`); `.claude/hooks/checksums.json` (regenerated last by B). Committed as b87f80f58 on the leaf branch.
Tests run: red evidence — tests-only run failed on missing export; export-only run failed the sandbox test (`Deliverable not found: <repo>/.spec/deliverables/spec-root-probe.md`) and all three spec table rows (resolved to `<repo>/.spec/x`). Green: `bun test ./.claude/hooks/tests/deliverable-verification.test.ts` 5 pass 0 fail; `bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts` 6 pass 0 fail; `AKROGON_BASE=1fa86f5f900f36bd397d1558cf7dfac536dab419 bun run hooks:parity && bun run contracts:verify` exit 0 (13 parity pass, contracts ok with pre-existing warnings). B ran `bun run hooks:selftest` once after the unit: 1375 pass 0 fail across 94 files.
Known limitations: `logPath`, top-level `deliverable_dir`, and `outputs.*` path values still resolve via `resolveInRepo` and ignore the test spec root; only log-listed deliverables and `outputs.deliverable_dir` scans route. Locked scope per design.
Unverified criteria: none
