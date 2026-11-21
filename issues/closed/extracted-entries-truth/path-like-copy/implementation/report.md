# Implementation report: path-like-copy

Serial-solo run (plan D7): one unit, A implemented directly, no workers.

## Changed files

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `looksLikeRef` takes `/^(\/|\.\.?\/|#)/.test(text)` in place of the three `startsWith` prefixes (D1, Buffalo hunk verbatim).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — asset-branch `pathLike` takes `/^\.?\.?\//` (D2, no `#`, K1); non-copy route branch takes `/^(\/|\.\.?\/|#)/` (D3).
- `.claude/skills/design-create-compositions/test/path-like-copy.test.ts` — planned in plan.synthesis; unchanged this pass.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/path-like-copy/` — planned fixture; unchanged this pass.

## Refresh

`git fetch origin && git rebase origin/main` ran before the unit and again after commits: branch already on tip both times, no moves. Base `008cc39638`, head `17609a90ff`.

## Commits

- `72055de527` test(path-like-copy): ellipsis prose literals pass both classifiers (red-first, `Test-Change:` trailers per path)
- `17609a90ff` fix(path-like-copy): ellipsis prose is a literal in both classifiers

## Proofs

| Proof | Command | Commit | Result |
|---|---|---|---|
| cee-fixture (pre-change red) | `akrogon run-check --name cee-fixture -- bun run test:check-extracted-entries` | `72055de527` | red — `[FAIL] path-like-copy`: `unresolved-ref images[0].slot=...a porch beam we rebuilt`, `unresolved-ref cards[0].quote=...the porch beam took three days`; `#gallery` emitted nothing (implementation/check-cee-fixture-1795246161825-1337389.log) |
| cb-test (pre-change red) | `akrogon run-check --name cb-test -- bun test --isolate ./.claude/skills/design-create-compositions/test/` | `72055de527` | red — `(fail) literal starting with "..." is not a reference` received `unresolved-ref quote=...`; bad-relative case passed (implementation/check-cb-test-1795246174977-1351245.log) |
| cee-fixture (criterion proof) | same command | `17609a90ff` | green — `[PASS] path-like-copy`, suite verified; covers `...` on both branches, `./` still failing each branch, `#` slot unchecked (implementation/check-cee-fixture-1795246245467-1364474.log) |
| cb-test (criterion proof) | same command | `17609a90ff` | green — 20 pass, 0 fail (implementation/check-cb-test-1795246246198-1365775.log) |
| `akrogon verify` | leaf worktree, committed head | `17609a90ff` | green — `verify leaf 17609a90ff...: green`, receipt `c0be416d-41dd-4fa7-b067-4588de7637b5` (`~/.akrogon/verify-passes/c0be416d-41dd-4fa7-b067-4588de7637b5/record.yaml`, tree `f640688e7971edddd7073b20815775ac7e8c94bb`) |

## Kept command output

- `check cee-fixture: 1` implementation/check-cee-fixture-1795246161825-1337389.log (planned red)
- `check cb-test: 1` implementation/check-cb-test-1795246163849-1342343.log (env failure, see below)
- `check cb-test: 1` implementation/check-cb-test-1795246174977-1351245.log (planned red)
- `check cee-fixture: 0` implementation/check-cee-fixture-1795246228787-1362679.log (green on uncommitted diff)
- `check cb-test: 0` implementation/check-cb-test-1795246230854-1363644.log (green on uncommitted diff)
- `check cee-fixture: 0` implementation/check-cee-fixture-1795246245467-1364474.log (green on head)
- `check cb-test: 0` implementation/check-cb-test-1795246246198-1365775.log (green on head)

## Notes

- First cb-test run failed on missing `node_modules` in the fresh worktree (`Cannot find package 'js-yaml'`); resolved with the configured setup `bun install --frozen-lockfile --backend=copyfile`, not a leaf cause. No retry judgment needed — failure was environmental pre-test, and the rerun reached the tests.
- Done-criterion 1 proven end to end: `...` literal passes `checkBinding` and both `checkLeafTargets` branches; `./` targets still fail through all three surfaces; `#` on an asset leaf keeps its no-finding verdict.
- No docs affected (plan: none name the regex shape). No grants used; no slow runs; no known limitations or unverified criteria.
