# Plan: pinned-builds

Debate is off (`debate: "no"`); this synthesis plans directly from `brief.md`, `design.md` and the live checkout (base 577868e12, which already carries leaf bring-up-source-proof's captured-HEAD `proveBringUpSource`).

## Decisions

- D1 — `CfRestClient.triggerBuild(triggerUuid, branch, commitHash)` takes a required third argument (reopened Q2 1a binding, verbatim). The real client sends `{branch, commit_hash}`; the transport's existing `dryRun` short-circuit means a dry run's body is constructed but never sent — criterion 4's "sends no commit pin" is proven at the transport plus route level.
- D2 — `CfRestClient` gains `buildCommit(buildUuid): Promise<string>` reading `build_trigger_metadata.commit_hash` off the same GET `/builds/builds/{uuid}` endpoint `buildStatus` uses; `BuildGetResponse` gains the optional `build_trigger_metadata` field and a missing field reads as `""` (P1 showed empty is the un-pinned shape).
- D3 — deploy-core exports `assertBuildCommit(client, buildUuid, expected, dryRun)`: `dryRun` returns immediately (the request client is stubbed and no record exists to read); otherwise one `client.buildCommit` call, and `""` or any unequal value halts `BUILD_COMMIT_MISMATCH` with context `{build_uuid, expected, recorded}`. This answers the design's open question: the halt phase is `validation/build-poll`, the phase the other build halts at the same step use.
- D4 — The six sites and their expected commits:
  - review deploy `deploy-core.ts:2477`: `commitSha` from `expectedReviewCommit` (dry run passes the same `"dry-run"` value `commitExactFiles` returns).
  - EmDash bring-up `deploy-core.ts:2836`: `configCommitSha` (the `wrangler.jsonc` commit it pushed and verified).
  - static bring-up `deploy-core.ts:2999`: `sourceProof.commit_sha` (the captured HEAD from bring-up-source-proof); the late `localHeadSha` read before `persistLiveCommit` at line 3004 is removed and `persistLiveCommit` records `sourceProof.commit_sha`.
  - review-off `deploy-core.ts:3175`: `source.commitSha` (from `persistReviewOffSource`).
  - EmDash go-live `deploy-core.ts:3329`: `commitSha` (the canonical `wrangler.jsonc` commit).
  - EmDash upgrade `run-upgrade.ts` `pushPath` build step: `opts.expectedCommit`; after a success status it runs `assertBuildCommit` (imported from deploy-core, answering the design's second open question — import, not a re-implementation).
- D5 — In dry run every call site passes the value it already holds (`"dry-run"` from `commitExactFiles`, `sourceProof?.commit_sha ?? "dry-run"` for static bring-up); `assertBuildCommit` skips the read, so no record read happens and no evidence claims a commit proof. go-live paths (review-off, EmDash go-live) never run under dry run — `runGoLive` returns before them — so no gating is needed there.
- D6 — `run-upgrade`'s `recordStep` spreads `DeployHalt.context` into the recorded step entry for `DeployHalt` errors only (`{ok:false, code, error, build_uuid, expected, recorded}`), so the build step records the code with the same values; `CodedError` behaviour is unchanged. `upgrade-record.schema.json` needs no change (step entries are untyped objects).
- D7 — `BUILD_COMMIT_MISMATCH` is added to `halt-codes.ts`, `deploy-error.schema.json`'s code enum, and `kit/quickref.md`, following the `UPLOAD_KIT_MISMATCH` precedent (both lists, no `_schema_version` bump).
- D8 — Docs: `subroutines/validation/build-poll.md` and `subroutines/connectors/builds-wiring.md` state the build request names the pushed commit and the recorded commit is checked before anything is recorded live.
- D9 — Test-stub mechanics: `installLiveBringUpStubs`'s fake trigger POST captures `commit_hash` from the request body and its build GET echoes it as `build_trigger_metadata.commit_hash`, so existing bring-up tests keep passing under the new check; a `{recordedCommit?, onFirstBuildGet?}` option lets cases inject a different/empty recorded commit and run a callback (the late local commit) on the first build GET. Injected `CfRestClient` test literals take `buildCommit` via a `Partial<CfRestClient>` helper override (type-compatible with the current type, so the tests commit compiles on the base); the shared fake stubs (`createRollbackClient`, `emdashBringUpClient`, `reviewBuildClient`, `emdashGoLiveClient`, `seededUploadGoLiveClient`, `access-gate.test.ts`, `emdash-profile.test.ts`, `upgrade.test.ts`'s `gateClient`) gain `buildCommit` in the implementation commit that adds it to the type.
- D10 — Limits recorded per design, unchanged by this leaf: a later push-triggered build can still supersede the pinned one (`live_commit_sha` says which commit our build compiled); P1b's site-read-11s-later limit stands.

## Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `CfRestClient` type (line 8-40), `triggerBuild`/`buildStatus` impl (441-462), `BuildGetResponse` (76), `request` dry-run plumbing (145-170)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `pollBuild` (942), `proveBringUpSource`/`BringUpSourceProof` (1674-1730), `persistLiveCommit` (1743), the five `triggerBuild` call sites (2477, 2836, 2999, 3175, 3329), `runGoLive` dry-run early return (3539)
- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` — `pushPath` build step (1007-1022), `recordStep` (926-933), `codedEntry` (379)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`, `kit/quickref.md` — code lists
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `installLiveBringUpStubs` build GET stub (~674), `installUploadSpawnStub` (6147), `gitInProject` (6115), `commitFixtureProject`, `bareRemoteFor`, `bringUpRemoteDeps`, `nonDryBringUpHandoff`, `emdashBringUpDeps` (5701), `emdashGoLiveGitFakes` (5968), source-proof describe (~9857), REST dry-run test (4356)
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` — `gateClient` (175-225), `newRunHarness` (300+), `latestRecord`
- `design.md` binding text and `issues/chart/workers-deploy-run/forks/remote-source-proof.md` (P1/P1b evidence)

## Interfaces

- `CfRestClient.triggerBuild(triggerUuid: string, branch: string, commitHash: string): Promise<string>` — body `{branch, commit_hash}`
- `CfRestClient.buildCommit(buildUuid: string): Promise<string>` — `""` when `build_trigger_metadata.commit_hash` is absent/empty; dry-run stub `""`
- `export const assertBuildCommit(client: CfRestClient, buildUuid: string, expected: string, dryRun: boolean): Promise<void>` in deploy-core.ts — halts `BUILD_COMMIT_MISMATCH`, phase `validation/build-poll`, context `{build_uuid, expected, recorded}`

## Acceptance criteria → tests (test commit lands before product code; red shown on base)

- C1 (criterion 1): every push-then-build request body carries the commit that path pushed and verified; red on base because the base sends `{branch}` only / fakes get no third arg.
  - `bring_up pins its build to the proven source commit` — static path, request-body assertion via `installLiveBringUpStubs`; also covers C3.
  - `review_deploy pins its build to the committed review sha` — captured third arg `"review-commit-1"` and `buildCommit` echo.
  - `review-off pins its build to the committed review-off sha` — third arg `"review-off-commit"`.
  - `emdash bring_up / go_live pin their builds to the committed config sha` — third args `"commit-sha-1"` / `"commit-sha-9"`.
  - `run-upgrade build step pins the build to the expected commit` — `gateClient.triggerBuild` captures the arg, asserts `calls.head`.
- C2 (criterion 2): empty or different recorded commit halts `BUILD_COMMIT_MISMATCH` naming build id, expected, recorded; typed error file written; upgrade records the step not-ok with code and values. Deliberate break = skipping the comparison.
  - `bring_up halts BUILD_COMMIT_MISMATCH when the build record carries a different commit` — recorded `"allzeros…"` while sha1 pinned; assert `DeployHalt.code`, context `{build_uuid:"build-1", expected, recorded}`, `workers-deploy-error.json` error_code + schema validity, and `live_commit_sha` absent from deploy.yaml.
  - `bring_up halts BUILD_COMMIT_MISMATCH when the build record carries no commit` — `recordedCommit: ""`.
  - `review-off halts BUILD_COMMIT_MISMATCH on a different recorded commit` — injected client `buildCommit` returns `"other"`; no live writes (no evidence JSON).
  - `emdash bring_up and go_live halt BUILD_COMMIT_MISMATCH on a different recorded commit` — via helper options.
  - `run-upgrade records the build step BUILD_COMMIT_MISMATCH with the same values` — fake `buildCommit` returns `"other"`; `record.push.build` = `{ok:false, code:"BUILD_COMMIT_MISMATCH", build_uuid, expected, recorded}`.
- C3 (criterion 3): static bring-up records `live_commit_sha` = the pinned commit while a second local commit lands during the build. Same test as C1's static case: `onFirstBuildGet` adds commit sha2 via `gitInProject`; assert deploy.yaml `live_commit_sha === sha1` and `git rev-parse HEAD === sha2`. Red on base (late `localHeadSha` records sha2).
- C4 (criterion 4): `REST dry run sends no commit pin and reads no build record` — dry-run client `triggerBuild` + `buildCommit` under a counting fetch spy; assert `fetches === 0`. Route-level "claims no proof" is already covered by `bring_up dry run … claims no proof` (commit_sha absent); no new machinery.
- C5 (criterion 5): `BUILD_COMMIT_MISMATCH` in `halt-codes.ts`, `deploy-error.schema.json` enum, `kit/quickref.md`; `build-poll.md` and `builds-wiring.md` state the pin + pre-record check. Proof: `bun run framework:verify:cheap` exercises schema/halt-list consumers (the deploy-error validation assertions in the new C2 cases already prove the schema entry at the real boundary).

## Waves

Every unit below needs the `triggerBuild` signature or the code list from an earlier unit, so the run is serial-solo: A implements the plan itself, no workers.

1. U1 — cf-rest: `triggerBuild` required `commitHash` + body; `BuildGetResponse.build_trigger_metadata`; `buildCommit` impl + `CfRestClient` member.
   - Owns: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
2. U2 — codes + docs: `BUILD_COMMIT_MISMATCH` in `halt-codes.ts`, `deploy-error.schema.json`, `kit/quickref.md`; `build-poll.md`, `builds-wiring.md` wording.
   - Owns: halt-codes.ts, deploy-error.schema.json, kit/quickref.md, the two subroutines md. Requires: none in wave 1, but kept after U1 to keep serial order simple and land the type first.
3. U3 — deploy-core + its test stubs: `assertBuildCommit`, the five call sites, remove the late `localHeadSha` read, `persistLiveCommit(sourceProof.commit_sha)`; `installLiveBringUpStubs` echo/options; `buildCommit` on every `CfRestClient` literal in deploy-core.test.ts, `access-gate.test.ts` (`unexpectedCall`), `emdash-profile.test.ts` (`unexpectedCall`).
   - Owns: deploy-core.ts, deploy-core.test.ts, access-gate.test.ts, emdash-profile.test.ts. Requires U1, U2.
4. U4 — run-upgrade: `pushPath` build step pins `opts.expectedCommit`, `assertBuildCommit` after success, `recordStep` spreads `DeployHalt.context`; `gateClient` gains `buildCommit`/`triggerBuild` third arg.
   - Owns: run-upgrade.ts, upgrade.test.ts. Requires U1, U3 (imports `assertBuildCommit`).

## Docs affected

- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/build-poll.md` — pin + recorded-commit check sentence
- `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md` — pin sentence
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — `BUILD_COMMIT_MISMATCH` bullet
- No agent or human doc outside those is affected; SKILL.md's `validation/build-poll` line already routes readers to the subroutine doc.

## Red evidence on base (18a28322d tests against 577868e12 product)

- `check c1-pins`: 5 fail — static bring-up POST body lacks `commit_hash`; review-deploy/review-off/EmDash pins capture `undefined`; go-live completes without a check (`check-c1-pins-1792135527616-772722.log`).
- `check c2-mismatch`: 6 fail — no BUILD_COMMIT_MISMATCH exists; every path proceeds past the build (`check-c2-mismatch-1792135535751-776532.log`).
- `check c1-upgrade-pin`: 1 fail — `buildPins` = `[undefined, undefined]`; the push build sends no pin (`check-c1-upgrade-pin-1792135561521-788713.log`).
- `check c4-dry-run`: 1 fail — `client.buildCommit is not a function` on the base client (`check-c4-dry-run-1792135541108-779100.log`).
- `check regression-bring-up`: all 52 pre-existing `-t bring_up` tests pass; the one unrelated join test that timed out also times out on the stashed base (environment flake, not this diff).

## Verification mapping

| Criterion | Proof (boundary, before→after, failure caught) | Command | Size | Rerun trigger |
|---|---|---|---|---|
| C1 | Route → client arg/request body at the real `triggerBuild` boundary; before: `{branch}` only, after: `commit_hash` = pushed commit; catches a push-then-build that lets the branch drift (issue #178) | `akrogon run-check --name c1-pins -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` + `-- bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` | minutes | any change to deploy-core.ts, cf-rest.ts, run-upgrade.ts |
| C2 | Build GET → halt/record boundary; before: proceeds to live writes, after: halts/records `{ok:false,code,…}`; catches recording live on a build of the wrong commit | same two test commands | minutes | same |
| C3 | `live_commit_sha` in deploy.yaml vs `rev-parse HEAD`; before: sha2, after: sha1; catches recording a commit the build never compiled | `akrogon run-check --name c3-live-commit -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "pins its build to the proven source commit"` | seconds–minutes | static bring-up path changes |
| C4 | Dry-run transport: counting fetch spy; before/after: 0 fetches and no record read | `akrogon run-check --name c4-dry-run -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "sends no commit pin"` | seconds | cf-rest.ts dry-run plumbing |
| C5 | `cheap` check (schema consumers, halt-code list, docs gate) | `akrogon run-check --name cheap -- <configured cheap command>` | minutes | schema/halt/doc changes |

## Implementation notes

- 2026-10-16 (check.fix): C1/C2 full-suite proof runs `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, reconciling the table's direct invocation with `package.json` `test:cf-workers-deploy` (`bun test --timeout=30000`). The pre-existing join fixture test legitimately takes ~5.4s against Bun's 5s default, so direct runs without the flag time out on it.
