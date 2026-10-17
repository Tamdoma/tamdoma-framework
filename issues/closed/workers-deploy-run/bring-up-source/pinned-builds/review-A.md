# Review A — pinned-builds

Base: `35ac65ec9` (rebased; plan recorded `577868e12`). Reviewed head: `1f2201dea` (test commit `1eecdd9ed` + implementation `1f2201dea`).

## Verdict: fix

## Fixes

### F1 — `implementation/report.md` missing

Realistic source: the implement pass ended at `akrogon phase ... check.review` without writing the required report (`implement-issue` Shared context: write `<leaf>/implementation/report.md` with changed files and reasons, commands run with results and artifact paths, each proof result recording the command, the commit it ran on and the result, the base and committed head, known limitations and unverified criteria, before handoff; the report links each done-criterion to its test or evidence).

Consequence today: the leaf's verification record is absent. No recorded base/head for a later `check.fix` pass to compute its `git range-diff`; no criterion→proof mapping a reviewer or a red-merge repair can consult; the green evidence exists only as scattered `check-*.log` files that name no commit. Material to verification.

Criterion/gap: report completeness (the artifact the lifecycle requires for handoff and re-check).

## Nits

- N1 — `run-upgrade.ts` `recordStep` spreads `DeployHalt.context` after `ok`/`code`/`error`, so a future `DeployHalt` whose context carries one of those keys would overwrite the recorded step fields. Deferred: no current `DeployHalt` context uses `ok`, `code` or `error` (checked all halt call sites reachable from `pushPath`), so no consequence today; it would promote to a Fix if a context key collides.

## Verification evidence

- `check c1-pins: 0` `implementation/check-c1-pins-1792136067835-1023275.log` — all five pin tests pass.
- `check c2-mismatch: 0` `implementation/check-c2-mismatch-1792136221753-1091636.log` — both mismatch modes (different, empty) halt `BUILD_COMMIT_MISMATCH` with `{build_uuid, expected, recorded}`.
- `check c1-upgrade-pin: 0` `implementation/check-c1-upgrade-pin-1792136243748-1101537.log` — upgrade push and rollback push pin and record the step.
- `check c4-dry-run: 0` `implementation/check-c4-dry-run-1792136073424-1025938.log` — dry run sends nothing, reads no record.
- `check full-deploy-core: 1` (345/346) — the single failure, `join bring_up … leaves the hub's committed upload wrangler.jsonc fields` timing out, was reproduced red on the origin/main fileset (no cause in the leaf diff) and retried once red (`check-regression-join-retry`); it passed inside `akrogon verify`'s clean checkout, so the diff is clean and the flake is environmental. Logs: `check-full-deploy-core-1792136452824-1163089.log`, `check-regression-join-retry-1792136493198-1219072.log`.
- `check full-upgrade: 0` (26/26), `check gate-profile: 0` (81/81).
- `akrogon verify` on `1f2201dea`: green (`check-cheap-1792136549077-1235377.log`, `verify leaf ...: green`).

## Criteria trace

- C1 (all six paths pin the pushed commit): all six `triggerBuild` call sites pass the commit each path pushed/verified — review deploy `commitSha`, EmDash bring-up `configCommitSha`, static bring-up `sourceProof.commit_sha`, review-off `source.commitSha`, EmDash go-live `commitSha`, upgrade `opts.expectedCommit` (bump and revert head). Confirmed in diff and pin tests.
- C2 (empty/different record halts before live recording): `assertBuildCommit` runs after a successful poll and before `persistLiveCommit`/evidence writes on every path; context carries the three values; upgrade `recordStep` records `{ok:false, code, …context}`.
- C3 (records the pinned commit even if HEAD moves): `persistLiveCommit` uses `sourceProof.commit_sha`; the `onFirstBuildGet` late-commit test proves `live_commit_sha` = sha1 while HEAD = sha2.
- C4 (dry run sends no pin, reads no record): `assertBuildCommit` early-returns; dry-run transport never fetches; test asserts `fetches === 0`.
- C5 (halt code everywhere): `halt-codes.ts`, `deploy-error.schema.json` enum, `kit/quickref.md` all carry `BUILD_COMMIT_MISMATCH`; `build-poll.md` and `builds-wiring.md` describe the pin and the pre-record check accurately.

## Docs and pointers

No `AREA.md` files in the diff. `build-poll.md`, `builds-wiring.md`, `quickref.md` claims match the implementation; no other doc claims about build triggers found (`grep` for triggerBuild/commit_hash across the skill's docs). No documented behavior contradicts the code.

## Scope check

Diff is 12 files, all inside the plan's change list and wave ownership. No out-of-scope refactors. `localHeadSha` is still used by `proveBringUpSource` and join-prep — only the late read was removed, as planned.
