# Review A: release-workflow-strip

- Base: `e5c0d452d` (`origin/main` merge-base)
- Reviewed head: `bc711652d2b860805a6b6d19d4aac45c168ae55d`
- Diff: 7 files, +368/−83. 6 commits, `Test-Change:` trailers present and correct on all three commits touching test-matched files (`3a96de09d` ×3, `d2e23e97e`, `bc711652d`).

## What was checked

- `release-build.ts` against the locked publish semantics: drop list is `RELEASE_DROPS` (`issues`, `.github/workflows/release-branch.yml`) defined once; `read-tree → git rm --ignore-unmatch → write-tree → prev-tree no-op → commit-tree` with parents `[prev?, ref]`; bot identity and the `release already matches main without issues/` line byte-identical with the deleted step body; node builtins only.
- Live exit-code probe: `git rev-parse -q --verify` on a missing ref exits 1 in a fresh repo, so `refOrNull`'s `status === 1` → null is correct for the first publish.
- Workflow diff: only the publish step changed; trigger/permissions/concurrency/checkout/bun-setup/lockfile step byte-identical; the step's `run` is exactly the builder invocation.
- `release-publisher.ts` delegation keeps signature, `prev` no-op return, and local `update-ref`; `replay-consumer.ts` keeps fetch refspec, `Release` shape, `statusBefore/statusAfter` guard, and `releaseEnv` for `buildSyntheticRef`.
- `planUpdate` (untouched): `n` absent + `i` present → remove op with no local edit when `h === i`, no op when `h` absent — criterion-3 semantics already in the runner, verified by the fixture's green sections.
- `reservedPaths`/`isProtected` in `run-factory-update.ts`: protected/reserved covers `.spec`, `issues`, marker only; `.github/workflows/release-branch.yml` collides with none.
- Doc surfaces (`.claude/docs/*.md`, `SKILL.md`, `README.md`, `docs/`): no document describes release-tree contents or publish internals, so no documented behavior changed; the only stale wording is the commit message kept verbatim by design lock.
- Proof runs cited in report.md: `check post-u4-strip: 0` (4/4 sections), `check factory-update: 0` (48/48 fixture files), `check cheap: 0`, `akrogon verify` green receipt on `bc711652d`. Proof commands match `plan.md`; green runs are on the latest head and postdate the last test/helper change.

## Findings

### Fix

None.

### Nit

- N1: `release-strip.fixtures.ts` imports `MARKER`, `snapshotInventory` and `writeFileSync` unused (lines 18, 24, 33). Reproduced by reading the file; `biome lint` (the repo check) does not flag them. Deferred: zero consequence today, and removing them is a two-line tidy in any later edit. Would promote to Fix if repo lint starts flagging unused imports.

## Verdict

`ready`
