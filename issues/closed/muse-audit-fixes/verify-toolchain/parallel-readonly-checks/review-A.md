# Review A: parallel-readonly-checks

Base: `3d2c2b9870c77b5b578c4bad92d54f17c8487d53` (AKROGON_BASE)
Reviewed head: `51c9ebfa7` (`parallel-readonly-checks: run read-only typecheck/lint steps concurrently in framework:verify:core`)
Debate: off (`debate: "no"`); no positions-A/rebuttal-A expected or present.

## Diff scope

3 files: `package.json` (`framework:verify:core` rewritten), `.claude/hooks/tests/run-with-root-state-guard.test.ts` (runGuard `cwd` param, one fixture test, two structural tests), `.claude/hooks/checksums.json` (regenerated). No AREA.md files in the diff.

## Criteria check

1. Same script set, three read-only steps in one parallel step after `hooks:verify:core`: verified. Report's verbatim before/after strings match `git show` base and head exactly (byte-compared). 58 sequential steps became 56; the three moved checks survive inside `bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint`. Every other step unchanged.
2. Fixture test: `parallel --no-exit-on-error waits for slow child and preserves failing exit code` writes a disposable package.json in the tmp root, runs `bun run --parallel --no-exit-on-error fail-fast slow-ok` through `runGuard` with `cwd=root`, asserts status 7, `slow-done.txt` exists, no `preservation violation`. Policy stated in test name. Matches D4/brief §4.
3. `hooks:verify:core` still contains `bun run hooks:typecheck &&` (line 95); `framework:verify:core` has zero standalone `bun run hooks:typecheck`. Both asserted by the new structural tests.
4. `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts`: 23 pass, 0 fail, rerun by me. Fixture calls the guard script directly; no nested guard.
5. `AKROGON_BASE=3d2c2b98... bun run hooks:parity` rerun: 13 pass, 0 fail. `bun run contracts:verify` rerun: `contracts: ok` (pre-existing backlink warnings only).

## Live surface

- `runGuard` gained optional `cwd` defaulting to `sourceRoot`; all existing call sites unchanged. `guardScript` is an absolute path, so `cwd=root` resolves the fixture's own `package.json` correctly.
- Checksums regenerated: `tests/run-with-root-state-guard.test.ts` sha256 in `checksums.json` matches the file on disk.
- Exclusions held: no `ahrefs:typecheck`, `hooks:typecheck` not lifted, `framework:verify`/`hooks:verify`/`hooks:verify:core` untouched, no devDependency, no weakened assertions.

## Findings

None. The disclosed limitation (`bun run lint` fails at base on pre-existing biome errors, verified identical with the diff stashed) is a base defect, not introduced here; the parallel mechanism was verified live and by the fixture test.

## Verdict

ready

## Merge evidence (slot A)

- Rebase: `origin/main` moved twice during merge; final rebase onto `c9f6b5673` (profile-check-helper). Both conflicts were generated `checksums.json` only, resolved by regenerating (`bun .claude/hooks/scripts/generate-checksums.ts`, 207 checksums). `package.json` and the test file applied cleanly both times. Rebased head: `7ebf7e45e`.
- AKROGON_BASE refreshed post-rebase: `c9f6b5673ea0e4d4a39875eef4b59465b01dffb9`.
- Checks on rebased head: `bun run hooks:parity` 13 pass 0 fail; `bun run contracts:verify` ok (pre-existing backlink warnings); `test_changed` (AKROGON_BASE set) green; `bun run hooks:selftest` 1400 pass 0 fail.
- B's nits: N1 (pre-existing lint failure at base) already covered by learnings/history/2026-09-12-verify-preexisting-failure-on-base.md; N2 (worktree needs `bun install`) is normal worktree behavior, not a reusable lesson. No LESSONS.md addition.
- Second non-fast-forward: `origin/main` advanced to `d592b0430` mid-merge; rebased again (same checksums-only conflict, regenerated), final head `e79298c3d`. Checks re-run green: parity 13/0, contracts ok, test_changed green, selftest 1402 pass 0 fail.
- Push: `d592b0430..e79298c3d HEAD -> main` fast-forward, confirmed.
