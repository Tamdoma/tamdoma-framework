# Report: release-workflow-strip

## Base and head

- Base: `origin/main` at implement start (branch already current; refresh rebases were no-ops — no moved base to record).
- Committed head: `bc711652d2b860805a6b6d19d4aac45c168ae55d`.

## Changed files and reasons

- `.claude/skills/admin-factory-update/scripts/release-build.ts` (new): the single release-tree builder — `RELEASE_DROPS = ["issues", ".github/workflows/release-branch.yml"]`, `buildReleaseCommit({ repoDir, ref, previousRef, drops? })`, and the `GITHUB_SHA` CLI that resolves `origin/release`, no-ops on `release already matches main without issues/`, and pushes `<commit>:refs/heads/release` (D1, D2). Commit `6cbe47f1f`.
- `.github/workflows/release-branch.yml`: publish step is now one line, `bun .claude/skills/admin-factory-update/scripts/release-build.ts`; step renamed `Publish main without issues/ and the release workflow as release`; env block and inline git plumbing deleted; every other key byte-identical (D3). Commit `da93f9c69`.
- `.claude/skills/admin-factory-update/test/release-publisher.ts`: delegates to `buildReleaseCommit({ repoDir, ref: "main", previousRef: "refs/heads/release", drops })` + local `update-ref`; signature unchanged (D4). Commit `d2e23e97e`, `Test-Change:` trailer.
- `.claude/skills/admin-factory-update/test/replay-consumer.ts`: `buildRelease` delegates to `buildReleaseCommit({ repoDir: <bare>, ref: mainSha, previousRef: null })` + `update-ref`; fetch refspec, `Release` shape, mutation guard and `buildSyntheticRef`/`releaseEnv` unchanged (D4). Commit `bc711652d`, `Test-Change:` trailer.
- `package.json`: `release-build.ts` added to the explicit `skills:typecheck` file list so `cheap` typechecks the new script (worker-1 finding; the list enumerates files). Commit `dfe833d31`.
- Test-side support from planning (commit `3a96de09d`): `test/release-strip.fixtures.ts` (new, four sections), `fixture-harness.ts` (`oldReleaseDrops`), `release-publisher.ts` (`opts.drops`, now carried by the delegation).

## Commands run and results

- `check release-strip-red: 1` — all four sections red on the planning head (planned, expected; log `check-release-strip-red-1792261379996-1655814.log`).
- `check post-u1-strip: 1`, `check post-u2-strip: 1` — expected intermediate reds while sibling units were unlanded.
- `check post-u3-strip: 0`, `check post-u4-strip: 0` — all four sections (`release-strip`, `workflow-step`, `installed-copy-removed`, `hand-deleted-copy`) green on the landed head.
- `check cheap: 0` — `framework:verify:cheap` (install + guard + cheap suite) green on `bc711652d`.
- `check factory-update: 0` — `bun run test:factory-update`, all 48 fixture files passed on `bc711652d`.
- `akrogon verify` — green receipt: `verify leaf bc711652d2b860805a6b6d19d4aac45c168ae55d: green` (`verify cheap: 0`, log `check-cheap-1792261815002-1844936.log`).

## Proof per done-criterion

1. Release strips `release-branch.yml` + `issues/`, keeps another workflow, source unchanged → `release-strip` section green in `check post-u4-strip: 0`; suite re-proved by `check factory-update: 0`.
2. Publish step runs the shared builder with bun built-ins only → `workflow-step` section green: the step's own `run` line extracted from the live YAML and executed in a package-free disposable repo + bare origin; release commit pushed, parents `[GITHUB_SHA]`, bot identity, second run no-ops; `skills:typecheck` now covers the script.
3. Installed-copy removal / hand-deleted no-edit → `installed-copy-removed` and `hand-deleted-copy` sections green in `check post-u4-strip: 0` and the suite run.

## Worker summary

- W1U1 (`sa-1`, `75ad4e3b9` → `6cbe47f1f`): builder script; smoke-tested push, no-op, missing-env, bare-repo, `drops` override, `[prev, ref]` parent order.
- W2U1 (`sa-2`, `557ca3f8d` → `da93f9c69`): workflow step one-liner; `workflow-step` green.
- W2U2 (`sa-4`, `c2e4ebe91` → `d2e23e97e`): publisher delegation; three sections + `untouched.fixtures.ts` green.
- W2U3 (`sa-3`, `4037390df` → `bc711652d`): replay-consumer delegation; single-file strict tsc green. All worker worktrees removed.

## Known limitations

- The GitHub Actions run itself is unexercised — first real run happens on merge; readiness.yaml proofs cover the multi-path `git rm` on the real tree and the package-free job environment.
- `replay-consumer.ts` end-to-end replay (~10 min live run) not executed; it is not part of `test:factory-update`. Its delegation is typechecked and shares the builder the fixture suite proves.
- `drops: []` ships the whole tree (documented worker-1 note; no caller uses it).

## Unverified criteria

None — all three done-criteria proved green by the leaf's own fixture at the committed head.
