# Implementation report: bring-up-source-proof

Base: 6badb4648 (refreshed from 7190ac4b6; pre-rebase test commit c87d3b742 became 116775da8). Committed head: f8e6131ef.

## Changed files and reasons

- `test/deploy-core.test.ts` (116775da8, plan.synthesis): new `describe("bring-up source proof")` — nine criterion tests; lifted `commitFixtureProject`, `installUploadSpawnStub`, `installUploadBringUpStubs`, `lifecycleRuleText` to file scope; added `bareRemoteFor`/`bringUpRemoteDeps`; migrated all non-dry `runBringUp` tests to committed fixture repo + git-passing spawn + transport seam. Test-Change trailer cites the Q1 binding.
- `scripts/deploy-core.ts` (b04b25d68, U1): `assertSourceTreeCommitted` (porcelain `status` + `cat-file -t HEAD:./`, `SOURCE_COMMIT_FAILED` with `reason`/`project_root`/`repo_subdirectory`/`dirty_paths`), `proveBringUpSource` (HEAD capture → transport → push → verify inside `!dryRun`, before `createWranglerRunner`), evidence spreads the proof fields.
- `scripts/libraries/contracts.ts`: optional `commit_sha`, `remote_commit_verified` on `BringUpEvidence`.
- `data/deploy-log.schema.json`: optional `commit_sha`/`remote_commit_verified` (const true) on the `bring_up` branch.
- `scripts/libraries/repo-provision.ts`: halt message now "expected commit".
- SKILL.md, `subroutines/connectors/builds-wiring.md`, `subroutines/prep/{emit-deploy-config,resolve-deploy-target}.md`, `subroutines/validation/preflight.md`, `blueprints/local-business-website.md` (f8e6131ef, U2): all operator-push-before-bring-up instructions removed; prep gate = approval to publish the prepared outputs to the production branch; `repo.id` note corrected to dev-cf-workers-setup.

## Worker returns

- U1 `3964c6cad` → picked b04b25d68. All ACs met; deliberate break (cat-file commented) turned `missing_tree` red, then restored. Incident: worker used `git stash` for the break comparison; stash is shared across worktrees, briefly absorbed a foreign stash — worker reverted it, final commit verified clean by stat and diff review. `refs/stash` entry dropped by A.
- U2 `cfaeef82d` → picked f8e6131ef. Gate phrase landed verbatim in the Phase 6-prep purpose line and hard gate.

## Proof (all on head f8e6131ef, base 6badb4648)

- `check pick-u1-tests` → exit 1, only the docs test red (U2 scope, expected pre-pick).
- `check pick-u2-source-proof` (log `check-pick-u2-source-proof-1792132963046-1201139.log`) → 10/10 source-proof tests green.
- `check merged-bring-up` (`check-merged-bring-up-1792133002157-1218293.log`) → 52 pass / 0 fail across all `bring_up` tests.
- `akrogon verify` → `verify leaf f8e6131ef: green` (receipt `check-cheap-1792133034503-1224453.log`).

Criterion → evidence: C1 order/proof and uploads ordering — `pushes and proves` ×2; C2 divergence + neutral mismatch wording — `diverged`, `mismatch`; C3 dirty/untracked/missing-tree/outside — `SOURCE_COMMIT_FAILED` ×2 + `outside`; deliberate break recorded (u1 log `check-u1-deliberate-break-missing-tree-1792132786009-1035488.log`); C4 rerun no-push + dry-run no-git — `rerun`, `dry run runs no git`; C5 docs — `docs stop`.

## Known limitations

- Pre-existing (red at base, unrelated): `join bring_up of a plain offer leaves the hub's committed upload wrangler.jsonc fields` exceeds bun's 5s default timeout; passes with `--timeout 30000`. Verified red at base by U1 (`check-u1-base-bring-up-default-timeout` log).
- Token transport path of `transportRemoteArgument` unexercised; P1 live probe covered `origin` transport.

## Unverified criteria

None.

## check.fix — 2026-10-16 (replies to review-B F1–F3, handed to A)

- F1: `pushes and proves` tests now seed remote `main` at the first commit and advance local HEAD with a source commit — the #178 behind-remote state, fast-forward branch. Red evidence on reverted product code (temp worktree, `git revert --no-commit b04b25d68`): `check fix-f1-base-red` (`check-fix-f1-base-red-1792133404275-1630147.log`) — remote tip stays the ancestor, no `git push` spawned. Green on head: `check fix-f1-head-green` (`check-fix-f1-head-green-1792133347141-1571822.log`).
- F2: deliberate breaks recorded — criterion 2 (mismatch `if` disabled): `check break-c2-mismatch` red (`check-break-c2-mismatch-1792133363624-1604471.log`), restored; criterion 4 (dry-run guard disabled so the dry run runs the source block): `check break-c4-dry-guard` red (`check-break-c4-dry-guard-1792133373400-1610691.log`), restored.
- F3: prose-wording docs test removed; criterion 5 stands on B's recorded semantic review plus the verbatim gate text in the blueprint. Commit `754ee3187` carries the `Test-Change` trailer citing review-B F1/F3.
- Criterion 5 semantic review (A): SKILL.md, builds-wiring.md, the three subroutine docs and the blueprint contain no operator-push-before-bring-up instruction; the Phase 6-prep gate authorizes publishing prepared outputs; builds-wiring still denies repository creation.
- Final head `754ee3187`: `check fix-final-source-proof` 9/9 green (`check-fix-final-source-proof-1792133413138-1634819.log`), `check fix-final-bring-up` 52/52 green (`check-fix-final-bring-up-1792133424893-1638814.log`), `akrogon verify` green (`check-cheap-1792133452284-1646149.log`). Reviewed base/head handed off: base `6badb4648`, prior head `f8e6131ef`, new head `754ee3187`.
