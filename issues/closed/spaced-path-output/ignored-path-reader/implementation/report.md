# Implementation report: ignored-path-reader

Serial-solo run (every plan wave holds one unit); no workers, no sub-briefs.

## Refresh

- Prior base `fe67110e`, new base `aa152acfc` (origin/main). Prior head `c4995ab15` rebased to `598c52f5d`; product commit `40a11c7c4` on top. No conflicts.

## Changed files and reasons

- `.claude/hooks/scripts/checkout-guard-shared.ts` — added `parsePorcelainZ(stdout)` returning `{ xy, relPath }` rows, consuming a rename/copy row's NUL-separated source field (D1); added `gitOrThrow` naming the git args, cwd, exit code and stderr or spawn error, never stdout (D3); `snapshotIgnoredEntries` now runs `git status --porcelain=v1 -z --ignored` through `parsePorcelainZ`, keeping `!!` rows, slash strip, scratch exclusions and `walkIgnoredDir`, and throws on `status`/`rev-parse` failure (D2, D3).
- `.claude/hooks/scripts/run-with-checkout-guard.ts` — `readPorcelain` row loop replaced by `parsePorcelainZ`; args, hashing and throw unchanged (D4).
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — `--check-scratch` `ignoredBefore` failure prints `[root-state-guard] <message>` and exits 1 before the child; `ignoredAfter` failure joins `violations` (D5).
- `.claude/hooks/tests/run-with-checkout-guard.test.ts`, `.claude/hooks/tests/run-with-root-state-guard.test.ts` — planned criterion tests, committed red-first as `598c52f5d` (see plan.md Recorded red runs).

## Proofs (head `40a11c7c4`, base `aa152acfc`)

- C1 `akrogon run-check --name c1-spaced-clean -- bun test -t 'spaced repo with spaced ignored entries passes a clean child' <two guard test files>` → `check c1-spaced-clean: 0 implementation/check-c1-spaced-clean-1792605021934-141818.log` (was red on base: `check c1-spaced-clean: 1 implementation/check-c1-spaced-clean-1792604877014-104101.log`, ENOENT on `lstat '<root>/"a b.tmp"'`).
- C2 `akrogon run-check --name c2-spaced-plant -- bun test -t 'named with a space' <two guard test files>` → `check c2-spaced-plant: 0 implementation/check-c2-spaced-plant-1792605023462-142067.log` (was red: `check c2-spaced-plant: 1 implementation/check-c2-spaced-plant-1792604885785-107994.log`).
- C3 `akrogon run-check --name c3-rename-bang -- bun test -t 'staged rename' <two guard test files>` → `check c3-rename-bang: 0 implementation/check-c3-rename-bang-1792605025252-142275.log`. Deliberate-break red recorded at plan.md (`check c3-break-nonconsuming: 1`); base green `check c3-rename-bang: 0`.
- C4 `akrogon run-check --name c4-git-failure -- bun test -t 'fails before the child runs' ./.claude/hooks/tests/run-with-root-state-guard.test.ts` → `check c4-git-failure: 0 implementation/check-c4-git-failure-1792605025389-142404.log` (was red: `check c4-git-failure: 1 implementation/check-c4-git-failure-1792604899296-119051.log`).
- Regression: `bun test <two guard test files>` → `check guard-files: 0 implementation/check-guard-files-1792605029770-142820.log`, 53 pass 0 fail.
- `bun run hooks:typecheck` → exit 0.
- `akrogon verify` on head `40a11c7c4` → `verify cheap: 0 implementation/check-cheap-1792605077331-144101.log`, `verify leaf 40a11c7c4: green`. Wall time: minutes (full checks run on a fresh checkout).

## Proof-command corrections (review F1)

The commands plan.md printed for C1–C3 carried un-runable filters and a whole-directory scope; corrected under the plan.synthesis proof-command rule. Equivalence guard evidence: each corrected command runs exactly the same test cases the criterion's red/green logs already recorded — C1 red-on-base `check-c1-spaced-clean-1792604877014-104101.log` / green `check-c1-spaced-clean-1792605021934-141818.log`; C2 red `check-c2-spaced-plant-1792604885785-107994.log` / green `check-c2-spaced-plant-1792605023462-142067.log`; C3 green `check-c3-rename-bang-1792605025252-142275.log` plus deliberate-break red `check-c3-break-nonconsuming-1792604916315-128153.log` — and the corrected commands select the identical two cases per file, so a deliberate break of the product still fails them (the C3 break log demonstrates the identical test names going red).

- C1 — old: `bun test -t 'spaced repo passes a clean child' ./.claude/hooks/tests`; new: `bun test -t 'spaced repo with spaced ignored entries passes a clean child' ./.claude/hooks/tests/run-with-checkout-guard.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`. Reason: the filter never matched the actual test names and the directory scope loaded unrelated suites that fail outside the isolated runner (`check review-planned-c1: 1`, retry `check review-planned-c1-retry: 1`).
- C2 — old: `bun test -t 'spaced ignored file' ./.claude/hooks/tests`; new: `bun test -t 'named with a space' ./.claude/hooks/tests/run-with-checkout-guard.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`. Reason: same wrong filter/scope (`check review-planned-c2: 1`, retry `check review-planned-c2-retry: 1`).
- C3 — old: `bun test -t 'staged rename' ./.claude/hooks/tests`; new: `bun test -t 'staged rename' ./.claude/hooks/tests/run-with-checkout-guard.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`. Reason: scope only — filter already correct; same directory-scan hazard.

## Docs

None affected: `AREA.md` only names the guard as the verify wrapper; the `[root-state-guard]` message prefix is unchanged.

## Known limitations

Paths containing newline or non-UTF8 bytes are still not decoded (utf8 decode known limit, design "off route"); `git-ops.ts` and `step-baseline.ts` unquoters intentionally unchanged (D7).

## Unverified criteria

None.
