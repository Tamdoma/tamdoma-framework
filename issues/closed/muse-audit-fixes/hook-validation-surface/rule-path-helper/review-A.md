# Review A: rule-path-helper

Base: f6fdcf4caac77d7f4ca98c836d15a5ebafd7567a
Reviewed head: 53dca959d rule-path-helper: share resolveRulePath across enforcement rules
Debate: no — no positions/rebuttal artifacts expected or present.

## Diff scope

Six files, +94/-51:

- `.claude/hooks/infrastructure/enforcement/rule-path.ts` (new): `resolveRulePath` is a verbatim copy of the deleted `resolveRepoRelativePath` policy — `.spec` detection on the normalized path, leading-slash and absolute checks on the raw input. Outside `rules/` per D1, so `loadRules` never sees it. Comment preserved, adapted.
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`: `readUnitSpec` block replaced by `resolveRulePath(specPath)`; `path` and `repoRoot`/`resolveRepoPathField` imports dropped. Grep confirms zero remaining uses.
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts`: `resolveRepoRelativePath` deleted; call site uses `resolveRulePath(manifestPath)`; imports now `{rootSpecDir, workspaceSpecDir}` + helper. `canonicalizeSpecBoundary`/`isUnderSpec` untouched.
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`: ternary → literal `'skills'`. `appliesTo.tools` is `['Skill']`, so the `'Tasks'` branch was unreachable.
- `.claude/hooks/tests/rule-path.test.ts` (new): five cases, exact expected outputs, `createTempProjectRoot` before first cached call, `afterAll` cleanup, no `return` in `finally`.
- `.claude/hooks/checksums.json`: regenerated; both new files present.

No AREA.md files in the diff; area check not applicable.

## Verification evidence

Run from worktree root against head 53dca959d:

- `bun test ./.claude/hooks/tests/rule-path.test.ts`: 5 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/context-embed.test.ts ./.claude/hooks/tests/manifest-enforcement.test.ts ./.claude/hooks/tests/pending-log-read.test.ts`: 14 pass, 0 fail, unedited.
- `AKROGON_BASE=f6fdcf4… bun run hooks:parity`: 13 pass, 0 fail (loader still accepts rules/).
- `AKROGON_BASE=f6fdcf4… bun run contracts:verify`: `contracts: ok`, pre-existing warnings only.
- `grep -rn "resolveRepoRelativePath\|normalizeRepoRelative" .claude/hooks/infrastructure/enforcement/`: zero matches.
- sha256 of all five touched source files matches `checksums.json` entries byte-for-byte.

## Acceptance criteria

1. Three existing test files pass unedited — holds (14/14).
2. New test covers the four branches with exact outputs — holds. The absolute-path case asserts the verbatim policy per platform (POSIX routes through the leading-slash branch; passthrough is Windows-only). This deviates from the brief's literal `=== abs` bullet but is the only correct assertion of the preserved policy on POSIX; documented in the report's known limitations.
3. `resolveRepoRelativePath` gone; no `normalizeRepoRelative` in enforcement — holds.
4. `hooks:parity` and `contracts:verify` pass — holds.
5. Checksums regenerated last, entries for both new files — holds.

## Findings

None.

## Verdict

ready

## Merge attempt (A)

Rebase onto `origin/main` b8ccfae995fabea39c7e610a48a37bf0cbe17762 conflicts in one file:

- `.claude/hooks/checksums.json` (UU): upstream added entries for `infrastructure/override-validator.ts`, `infrastructure/pack-manifest-shared.ts`, `infrastructure/recipe-validator.ts`, `infrastructure/run-manifest-validator.ts`, `infrastructure/handoff-resolver.ts`, `infrastructure/git-messages.ts`, `tests/hook-syntax.test.ts`, `tests/handoff-resolver.test.ts`, `tests/git-messages.test.ts`; our side adds `infrastructure/enforcement/rule-path.ts` and `tests/rule-path.test.ts`. Resolution: accept upstream, then rerun `bun .claude/hooks/scripts/generate-checksums.ts` as the last write so both sides' entries are regenerated from committed bytes.

All other files applied cleanly. Rebase aborted after recording so `akrogon phase` sees a clean worktree; B re-runs `git rebase origin/main` and resolves checksums.json by regenerating it.

## Re-check after check.fix (round 1)

Rebase baseline: `b0160b6b9` (browser-policy-scan head; upstream landed past the recorded `b8ccfae99` during repair). New reviewed head: `37a30ddff`.

Repair delta vs prior head `53dca959d`: code identical — `diff` of the two leaf deltas excluding `checksums.json` is empty. `checksums.json` regenerated on the rebased tree: carries both upstream entries (git-messages, handoff-resolver, override-validator, etc.) and this leaf's `infrastructure/enforcement/rule-path.ts` + `tests/rule-path.test.ts`; sha256 of all five touched files matches recorded entries.

Earlier findings: none to confirm (initial verdict was ready).

Checks on rebased head `37a30ddff`:

- `bun test ./.claude/hooks/tests/rule-path.test.ts`: 5 pass, 0 fail.
- `bun test --isolate` on the three existing test files: 14 pass, 0 fail, unedited.
- `AKROGON_BASE=b0160b6b9 bun run hooks:parity`: 13 pass, 0 fail.
- `AKROGON_BASE=b0160b6b9 bun run contracts:verify`: `contracts: ok`, pre-existing warnings only.

No defects introduced by the repair. Verdict: ready.
