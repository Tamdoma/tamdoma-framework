# Review A: ignored-path-reader

Base `aa152acf`, reviewed head `40a11c7c4` (test commit `598c52f5d` + fix commit).

## Diff vs plan and design

- D1 `parsePorcelainZ` in `checkout-guard-shared.ts`: matches — `{ xy, relPath }` rows, `R`/`C` consumes the next NUL field. Verified.
- D2 `snapshotIgnoredEntries` on `-z --ignored` via the parser, `!!` rows only, slash strip, `isScratchExcluded`, `walkIgnoredDir` kept. Verified.
- D3 `gitOrThrow` throws naming args, cwd, exit code, stderr or `error.message`; never stdout. Both `status` and `rev-parse` covered; cwd fallback removed. Verified.
- D4 `readPorcelain` args/throw/hash unchanged; loop only replaced. Verified.
- D5 root-state guard: `ignoredBefore` throw → `[root-state-guard]` + exit 1 before child; `ignoredAfter` throw → pushed to `violations`. Verified.
- D6 false non-git-empty test deleted, replaced by criterion-4 cases. Verified.
- D7 `git-ops.ts`, `step-baseline.ts` untouched. Verified.

Callers of the new throw: only `snapshotCheckout` (try/catch in place, plus `after` in the violations path) and the two wrapped `--check-scratch` calls. No uncaught path exists.

## Evidence

- `check c1-spaced-clean: 0` (`check-c1-spaced-clean-1792605021934-141818.log`), red on base `check-c1-spaced-clean-1792604877014-104101.log` (ENOENT on `lstat '<root>/"a b.tmp"'`).
- `check c2-spaced-plant: 0` (`check-c2-spaced-plant-1792605023462-142067.log`), red on base `check-c2-spaced-plant-1792604885785-107994.log`.
- `check c3-rename-bang: 0` (`check-c3-rename-bang-1792605025252-142275.log`), green on base, red under the recorded non-consuming-reader break `check-c3-break-nonconsuming-1792604916315-128153.log`.
- `check c4-git-failure: 0` (`check-c4-git-failure-1792605025389-142404.log`), red on base `check-c4-git-failure-1792604899296-119051.log`.
- `check guard-files: 0`, 53/53 tests; `bun run hooks:typecheck` exit 0; `akrogon verify` green `verify leaf 40a11c7c4`.

## Docs

No documented behavior changed; `AREA.md` names the guard only as the verify wrapper and the `[root-state-guard]` prefix is unchanged.

## Nits

- N1 `gitOrThrow` and `readPorcelain`'s private throw format the same git-failure message; `readPorcelain` keeps its own per design scope D4 ("keeps its throw"). Deferred: deduplicating widens the diff beyond the locked pick; promotion evidence would be a third callsite needing the format.
- N2 C4b test asserts the exact literal string `git rev-parse --show-toplevel`; wording-coupled to D3's required fields. Deferred: the criterion demands the command name, and the arg list is a fixed reference; a defect only appears if the arg format changes.

## Fixes

None.

## Verdict

ready
