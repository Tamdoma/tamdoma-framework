# Implementation report — pinned-builds

Base: `35ac65ec9` (leaf branch rebased onto origin/main at implement start; plan.md's recorded `577868e12` was the pre-rebase base). Committed head: `1f2201dea`.

Commits on the leaf branch:

- `1eecdd9ed` — test commit: pin/mismatch/dry-run cases for all six paths; `installLiveBringUpStubs` echoes the request's `commit_hash` as `build_trigger_metadata.commit_hash` with `recordedCommit`/`onFirstBuildGet` options; `upgrade.test.ts` captures build pins and adds the mismatch case. No existing expectation changed.
- `1f2201dea` — product commit: `triggerBuild(triggerUuid, branch, commitHash)` sends `{branch, commit_hash}`; `buildCommit` reads `build_trigger_metadata.commit_hash`; exported `assertBuildCommit` halts `BUILD_COMMIT_MISMATCH` (phase `validation/build-poll`, context `{build_uuid, expected, recorded}`) before any live recording, skipped in dry run; five deploy-core call sites wired (review deploy `commitSha`, EmDash bring-up `configCommitSha`, static bring-up `sourceProof.commit_sha`, review-off `source.commitSha`, EmDash go-live `commitSha`), static bring-up's late `localHeadSha` read removed; run-upgrade `pushPath` pins `opts.expectedCommit` and records the build step not-ok with the same values; `BUILD_COMMIT_MISMATCH` added to `halt-codes.ts`, `deploy-error.schema.json`, `kit/quickref.md`; `build-poll.md`/`builds-wiring.md` updated; test fakes gained `buildCommit` (`Test-Change:` trailers citing reopened Q2 1a).

## Changed files and reasons

| File | Reason |
|---|---|
| `cf-rest.ts` | required third arg, request body `commit_hash`, `buildCommit`, `BuildGetResponse.build_trigger_metadata` |
| `deploy-core.ts` | `assertBuildCommit`; five call sites pin and verify; persist `sourceProof.commit_sha` |
| `run-upgrade.ts` | push-path pin + verify; `recordStep` spreads `DeployHalt.context` |
| `halt-codes.ts`, `deploy-error.schema.json`, `kit/quickref.md` | `BUILD_COMMIT_MISMATCH` in all three code lists |
| `subroutines/validation/build-poll.md`, `subroutines/connectors/builds-wiring.md` | doc statements of the pin and pre-record check |
| `deploy-core.test.ts`, `upgrade.test.ts`, `access-gate.test.ts`, `emdash-profile.test.ts` | planned tests; fake-client `buildCommit`/third-arg adaptations under `Test-Change:` |

## Proof results (commands via `akrogon run-check`; all runs on head `1f2201dea` unless noted)

| Criterion | Command / case | Result | Log |
|---|---|---|---|
| C1 | `bun test deploy-core.test.ts -t "pins its build"` | 5/5 pass | `check-c1-pins-1792136067835-1023275.log` |
| C1 | `bun test upgrade.test.ts -t "pins its build"` | 1/1 pass (bump + rollback pins) | `check-c1-upgrade-pin-1792136243748-1101537.log` |
| C2 | `bun test --timeout=30000 deploy-core.test.ts -t "BUILD_COMMIT_MISMATCH"` | 6/6 pass | `check-c2-mismatch-1792136221753-1091636.log` |
| C2 deliberate break | same command on head with the comparison skipped (`if (false && …)`), uncommitted | 6/6 red, restored, 6/6 green | `check-c2-deliberate-break-1792137247770-1584305.log`, `check-c2-restored-1792137254145-1587376.log` |
| C3 | `-t "records it even when HEAD moves"` on head | pass; `live_commit_sha` = sha1 while HEAD = sha2 | `check-c3-head-green-1792137301265-1609077.log` |
| C3 on base | same test on base `35ac65ec9` product files patched only to still send the pin (uncommitted experiment) | red at the persistence assertion: build pinned sha1, `live_commit_sha` = sha2 | `check-c3-base-late-head-1792137295901-1606442.log` |
| C4 | `-t "sends no commit pin"` | pass, `fetches === 0`, `buildCommit` dry-run returns `""` | `check-c4-dry-run-1792136073424-1025938.log` |
| C5 | `akrogon verify` cheap gate on `1f2201dea` | green, 0 failures | `check-cheap-1792136549077-1235377.log` |
| Full suite | `bun test --timeout=30000 deploy-core.test.ts` | 346/346 pass | `check-full-deploy-core-timed-1792137239472-1541476.log` |
| Full suite | `bun test upgrade.test.ts` | 26/26 pass | `check-full-upgrade-1792136499762-1224347.log` |
| Full suite | `bun test access-gate.test.ts emdash-profile.test.ts` | 81/81 pass | `check-gate-profile-1792136499712-1224349.log` |

Red evidence on base for C1/C2 (recorded in plan.md): `check-c1-pins-1792135527616-772722.log`, `check-c2-mismatch-1792135535751-776532.log`, `check-c1-upgrade-pin-1792135561521-788713.log`, `check-c4-dry-run-1792135541108-779100.log` against `577868e12` product.

Full-suite wall time: `deploy-core.test.ts` ~79s per run (346 tests); `upgrade.test.ts` ~0.16s; `access-gate`+`emdash-profile` ~0.11s; `akrogon verify` cheap run several minutes.

## Known limitations

- A later push-triggered build can still supersede the pinned build: `live_commit_sha` records which commit our build compiled, not what a later edge read serves (design limit, B R1).
- Probe P1b's limit stands: the site read ~11s after build success may serve a different revision if the branch moved meanwhile; the pin guarantees what was built, not perpetual tip equality.
- One pre-existing test, `join bring_up of a plain offer leaves the hub's committed upload wrangler.jsonc fields`, takes ~5.4s and exceeds Bun's 5s default timeout; it passes under the repository's `test:cf-workers-deploy` command (`bun test --timeout=30000`, package.json:49) and inside `akrogon verify`. Plan corrected in plan.md implementation notes; no product or test defect.
- Review-A Nit N1 stands: `recordStep` spreads `DeployHalt.context` after `ok`/`code`/`error`; no current context key collides, so no consequence today.

## Unverified criteria

None. All five done-criteria have green proof on `1f2201dea`; C2's deliberate break and C3's base persistence failure are recorded red.
