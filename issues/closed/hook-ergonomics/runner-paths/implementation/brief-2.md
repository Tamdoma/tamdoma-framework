# Sub-brief 2: shared artifact-root resolution + rooted fixture + checksums

## 1. Goal

Plan decisions D1, D4, D6: `validateWorkspaceArtifactRoot` delegates path resolution to `resolveRepoPathField`; `repo-paths` verify-fixtures proves the rooted `/website/dist/` case; `checksums.json` regenerated.

## 2. Acceptance criteria

1. `validateWorkspaceArtifactRoot` (`validate-handoff-schema.ts:741-754`) keeps its signature and all three diagnostics byte-identical, but resolves the candidate through `resolveRepoPathField` and `repoRelativePath` instead of `isActiveNamedWorkspaceArtifactPath`:

```ts
const normalizedWorkspace = normalizeRepoRelativePath(workspace);
const resolved = repoRelativePath(resolveRepoPathField(value));
return resolved === normalizedWorkspace || resolved.startsWith(`${normalizedWorkspace}/`)
  ? []
  : [`Invalid workspace artifact root for input ${input.key}: expected ${normalizedWorkspace}/ from ${sentinel}, got: ${value}`];
```

`repoRelativePath` is added to the `../infrastructure/paths` import; `isActiveNamedWorkspaceArtifactPath` is removed from the `../infrastructure/path-security` import (it stays in path-security for `validatePathSecurity`/`validateOutputPathPolicy`).

2. `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts` passes with zero edits to that file — every verdict and message at lines 3986-4022 is preserved, including `/website/future-project` accepted while `website/` does not exist on disk.

3. `repo-paths/scripts/verify-fixtures.ts` gains a block after the existing platform matrix: `mkdtempSync` a sandbox, `mkdirSync` `website/` inside it, set `process.env.CLAUDE_PROJECT_DIR` to the sandbox, assert `resolveRepoPathField('/website/dist/')` equals `path.join(sandbox, 'website', 'dist')`, assert `resolveRepoPathField('/other/dist/')` equals `path.resolve('/other/dist/')` (negative control for the filesystem-aware branch), restore the env var and remove the sandbox in `finally`. `resolveRepoPathField` is added to the existing `..` import.

4. `bun run validators:verify-repo-paths-fixtures` prints `repo-path fixtures passed`.

5. `bun .claude/hooks/scripts/generate-checksums.ts` run after the validator edit; `checksums.json` diff touches `validation/validate-handoff-schema.ts` (and `_generated`).

## 3. Read-first

- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`, `repoRelativePath`, `REPO_ROOT_MARKERS`
- `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts` — file to extend
- `.claude/hooks/validation/validate-handoff-schema.ts:13-53, 735-780` — imports and the function
- `.claude/hooks/infrastructure/path-security.ts` — `normalizeRepoRelativePath`, `isActiveNamedWorkspaceArtifactPath` (unchanged)
- `.claude/hooks/tests/validate-handoff-schema.test.ts:3986-4022` — verdicts/messages to preserve
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- `.claude/hooks/validation/validate-handoff-schema.ts` — D1 rewrite + import swap.
- `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts` — D4 fixture.
- `.claude/hooks/checksums.json` — regenerated output.
- Needed: `resolveRepoPathField(inputPath: string): string`, `repoRelativePath(inputPath: string): string` (both already exported through `../infrastructure/paths`), `normalizeRepoRelativePath(value: string): string` from `../infrastructure/path-security`.

## 5. Do-not

- Do not edit `.claude/hooks/tests/validate-handoff-schema.test.ts` or any file under `.claude/hooks/tests/`. Reason: the closed `remaining-module-tests` leaf owns that folder; D1 is verdict-preserving so no test change is needed. If a test fails, that is a mismatch — return it with evidence.
- Do not change `isActiveNamedWorkspaceArtifactPath`, `validatePathSecurity`, or `validateOutputPathPolicy`. Reason: the predicate still backs path-security allowlisting; only the validator's artifact-root check delegates.
- Do not wrap `resolveRepoPathField` in try/catch inside `validateWorkspaceArtifactRoot`. Reason: `validatePathSecurity` has already rejected traversal/UNC/drive inputs before this function runs; a repo-root detection failure is an environment error that should propagate, as it does at every other `resolveRepoPathField` call site.
- Do not commit anything under `issues/`.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Rewrite `validateWorkspaceArtifactRoot` per criterion 1 and swap the imports. Run `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts` — must be green with no test edits (criterion 2).
2. Add the rooted `/website/dist/` block to `repo-paths/scripts/verify-fixtures.ts` (criterion 3). Run `bun run validators:verify-repo-paths-fixtures` (criterion 4).
3. Run `bun .claude/hooks/scripts/generate-checksums.ts` (criterion 5).
4. Run the section-7 command.

Advisory size: about 3 files, under 15 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7634a42a8c45bf871eda062458c8e9d7a42a298e`

## 8. Done-when, evidence and report

Criteria 1–5 verified with pasted command output; the handoff-schema test file is untouched and green; the fixture output shows `repo-path fixtures passed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
