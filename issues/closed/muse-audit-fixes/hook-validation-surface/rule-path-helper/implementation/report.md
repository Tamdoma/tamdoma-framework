# Implementation report: rule-path-helper

Commit: leaf branch `rule-path-helper`, single commit `rule-path-helper: share resolveRulePath across enforcement rules` (6 files, +94/-51).

## Repair (check.fix round 1)

Merge-conflict finding from review-A: rebase onto `origin/main` b0160b6b9 conflicted in `.claude/hooks/checksums.json` (upstream added entries for override-validator, pack-manifest-shared, recipe-validator, run-manifest-validator, handoff-resolver, git-messages and three test files; our side added rule-path.ts and rule-path.test.ts).

Resolution: took upstream file, reran `bun .claude/hooks/scripts/generate-checksums.ts` so all entries regenerate from the rebased tree's bytes (206 files), `git rebase --continue`. Before: 53dca959d on f6fdcf4. After: 37a30ddff on b0160b6b9.

Post-rebase verification: `bun test --isolate ./.claude/hooks/tests/` 1382 pass 0 fail; `bun run hooks:parity` 13 pass; `bun run contracts:verify` ok; sha256 of all five touched files matches checksums.json.

## Changed files and reasons

- `.claude/hooks/infrastructure/enforcement/rule-path.ts` (new): shared `resolveRulePath`, verbatim policy from both call sites. Outside `rules/` because `engine.ts` `loadRules` requires every `.ts` there and throws on unregistered rule ids.
- `.claude/hooks/tests/rule-path.test.ts` (new): five cases covering `.spec`, backslash `.spec`, leading-slash, relative, and absolute inputs with exact expected outputs.
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`: `readUnitSpec` calls `resolveRulePath`; dropped `path` and `repoRoot`/`resolveRepoPathField` imports.
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts`: deleted `resolveRepoRelativePath`; call site uses `resolveRulePath`; imports now `{rootSpecDir, workspaceSpecDir}` + helper.
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`: unreachable `'Tasks'` ternary branch → literal `'skills'`.
- `.claude/hooks/checksums.json`: regenerated last via `generate-checksums.ts`; gains both new files.

## Tests run

- `bun test --isolate ./.claude/hooks/tests/` — 1379 pass, 0 fail, 95 files at 53dca959d; 1382 pass, 0 fail at 37a30ddff after rebase (upstream added tests).
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run hooks:typecheck` — exit 0.
- Checksum verification: all five touched files match `checksums.json` entries byte-for-byte (sha256 recomputed by B).
- `grep -rn "resolveRepoRelativePath\|normalizeRepoRelative" .claude/hooks/infrastructure/enforcement/` — `resolveRepoRelativePath` gone; `normalizeRepoRelative` absent from enforcement.

## Known limitations

- On POSIX every absolute path starts with `/`, so the verbatim policy routes absolute inputs through the leading-slash branch; the final passthrough `return inputPath` is only reachable on Windows (drive-absolute). This is the pre-change behavior preserved exactly — the new test asserts the platform-correct outcome.
- The four named test files need `--isolate` when run together (context-embed caches real repoRoot at module top). Pre-existing at base f6fdcf4, not introduced by this leaf.

## Unverified criteria

None. Criterion 2's absolute-passthrough bullet was verified with the platform-aware assertion matching the verbatim policy (see limitation 1).
