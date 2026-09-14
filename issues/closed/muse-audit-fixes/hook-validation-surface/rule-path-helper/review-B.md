# Review B: rule-path-helper

Base: f6fdcf4caac77d7f4ca98c836d15a5ebafd7567a
Reviewed head: 53dca959d (`rule-path-helper: share resolveRulePath across enforcement rules`, 6 files +94/-51)
Debate: no — no position artifacts expected.

## Findings

None.

## Verification evidence

- Diff inspected in full. `resolveRulePath` in `enforcement/rule-path.ts` is the verbatim shared policy: `.spec` detection on the normalized path, leading-slash and `isAbsolute` checks on the raw input, `.spec` branch passes the original input to `resolveRepoPathField`. Matches both deleted call-site implementations exactly.
- Helper correctly placed outside `rules/` — `engine.ts` `loadRules` requires every `.ts` there and throws on unregistered ids; `bun run hooks:parity` (13 pass) proves the loader still accepts the directory.
- `context-embed.ts`: `path` and `repoRoot`/`resolveRepoPathField` imports removed; grep confirms no remaining uses. `fs` retained and used.
- `manifest-enforcement.ts`: `resolveRepoRelativePath` deleted (was module-local, no external callers); boundary check `canonicalizeSpecBoundary`/`isUnderSpec` untouched; `rootSpecDir`/`workspaceSpecDir`/`path`/`fs` still used there.
- `pending-log-read.ts`: ternary → literal `'skills'`; `appliesTo.tools` is `['Skill']`, so the removed branch was unreachable. Message text otherwise unchanged.
- New test `rule-path.test.ts`: five cases, exact expected outputs via `rootSpecDir()`/`repoRoot()` under `createTempProjectRoot`. The absolute-path case correctly asserts POSIX join behavior — the passthrough branch is Windows-only under the verbatim policy, which the test documents. No mocks of the unit under test.
- `bun test --isolate ./.claude/hooks/tests/` — 1379 pass, 0 fail, 95 files.
- `bun run hooks:parity` — 13 pass, 0 fail. `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- Checksums: sha256 recomputed for all five touched files; all match `checksums.json` entries. Both new files present.
- `.claude/hooks/AREA.md` check: names `rules/` (still one file per rule), `paths.ts`, `engine.ts` — all exist; helper files are not enumerated there (`normalize.ts`, `index.ts` precedent), so no index update owed.
- No files under `issues/` on the branch; worktree clean at commit.

## Verdict

ready
