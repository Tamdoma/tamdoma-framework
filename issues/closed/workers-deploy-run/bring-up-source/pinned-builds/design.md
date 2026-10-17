# Design: pinned-builds

## Binding decisions, verbatim
Source chart: issues/chart/workers-deploy-run (CHART.md, INTAKE.md source #178). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 3bbc65b06; `deploy-core.ts` has since moved (upload-deploy-record and upload-deploy-config landed, main 7190ac4b6), so the plan locates each place by function name. Line references outside the verbatim text are from 7190ac4b6. (A,B)

Exclusions for this leaf: Q1 (static bring-up pushes and proves the source before any Cloudflare change) belongs to leaf bring-up-source-proof, which this leaf is blocked by and whose captured HEAD it consumes. The original Q2 2a binding was replaced by the reopened Q2 1a and is not copied here. The probe both Q2 bindings required is P1b, which passed 2026-10-16 (readiness `proofs`).

### Fork: remote-source-proof (issues/chart/workers-deploy-run/forks/remote-source-proof.md)

#### Taken, reopened Q2 and its approval
Operator 2026-10-16, Q2 reopened round: "1a | 2a |"

Q2 (reopened), 1a: every push-then-build site asks Cloudflare for the exact commit it just pushed and verified, then reads the build record back before anything is recorded live. Reason: removes branch movement from source selection instead of detecting it afterwards; P1 showed a branch-only manual build records `commit_hash: ""`. This replaces the 2a binding above. Binding:
- `triggerBuild(triggerUuid, branch, commitHash)` in `cf-rest.ts`: the commit is a required third argument, appended, and the request body is `{branch, commit_hash}`.
- After `pollBuild` succeeds, one GET of the same build: `build_trigger_metadata.commit_hash` must equal the requested commit; empty or unequal halts with a new typed code (working name `BUILD_COMMIT_MISMATCH`, context build_uuid, expected, recorded) before `persistLiveCommit` and before any success evidence. Dry run sends no pin, skips the read and records no proof.
- Sites, each passing the commit it already holds: `deploy-core.ts` review deploy (`commitSha`), EmDash bring-up (config commit), static bring-up (the captured HEAD from Q1; the late HEAD read before `persistLiveCommit` goes), review-off (`source.commitSha`), EmDash go-live (config commit), and `dev-build-emdash/scripts/run-upgrade.ts` (`opts.expectedCommit`).
- `live_commit_sha` keeps its current meaning (join's live baseline); the limit that a later push-triggered build can supersede the pinned one is recorded in the leaf, not redefined (B R1).
- A wrong build on EmDash go-live or an upgrade can reach custom domains, so probe P1b gates rollout (B R2). Any P1b failure, including a pinned build that still records an empty commit, returns to the operator; no automatic fallback (B R3).
- Foreclosed: 1b static bring-up only; re-checking the branch tip after the build; waiting for a push-event build; parsing build logs; stamping the commit into the served site as a silent fallback.

Q2 approval, 2a: run probe P1b now (throwaway repo and Worker as in P1, commits A then B, a build pinned to A, one nonexistent hash, checked cleanup). P1b passed 2026-10-16 (Findings), so the 1a binding stands.

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 4 only
4. 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it. Binding: values created inside the route are checked only once they exist; diagnostic and note writes are not real changes. Foreclosed: 4b check all at step 1.

Here the build record is a value created inside the route, so it is checked once it exists, after the build succeeds and before `persistLiveCommit` consumes it.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call during the leaf. Probes P1 and P1b (readiness `proofs`) already showed both Cloudflare calls with the leaf's identity: a branch-only build records an empty commit, and a pinned build builds and records the requested commit.
- Proofs use the existing fakes. deploy-core paths run in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` with `installLiveBringUpStubs` (records every request body) or an injected `CfRestClient`. The EmDash upgrade runs in `.claude/skills/dev-build-emdash/test/upgrade.test.ts` with its fake client. The fake build record shape follows the P1b log (`build_trigger_metadata.commit_hash`). Criterion 3 runs under the git-passing spawn stub leaf bring-up-source-proof puts to use (`installUploadSpawnStub`, `deploy-core.test.ts:8631`), because under the plain `installLiveBringUpStubs` spawn both HEAD reads return the same `"{}"` and prove nothing. The run starts on a committed temporary repository (sha1). The stub fetch handler for the build GET (`/builds/builds/build-1`, `deploy-core.test.ts:674`), or the injected client's build-status call, adds a second commit (sha2) with `gitInProject` on its first call, then reports success with `commit_hash` = sha1. The case asserts `live_commit_sha` in deploy.yaml equals sha1 while `rev-parse HEAD` returns sha2. On the base revision the late HEAD read records sha2, so the case is red first. `materializeJoinRepo` is not used. No new machinery. (A,B,C)
- Criteria 1 and 3 are shown failing on the base revision first (the base sends `{branch}` only and reads HEAD after the build). Criterion 2 is new behaviour with one deliberate break.
- `CfRestClient` gains a method, so every typed fake client must add it. `access-gate.test.ts` and `emdash-profile.test.ts` list `triggerBuild` and `buildStatus` as `unexpectedCall`. Adding the new method there as `unexpectedCall`, and changing existing fakes' `triggerBuild` signatures, is a type-only change with a `Test-Change:` trailer citing the reopened Q2 binding "the commit is a required third argument".

## Leaf architecture
Owned surfaces:
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`:
  - `triggerBuild(triggerUuid, branch, commitHash)` with body `{branch, commit_hash}`.
  - One read of a build's recorded commit (for example `buildCommit(buildUuid)`), reading `build_trigger_metadata.commit_hash` from the same GET endpoint `buildStatus` uses. A missing field reads as empty.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: one shared step used by every deploy-core path after a successful poll, comparing the recorded commit with the requested one and halting `BUILD_COMMIT_MISMATCH` (context `build_uuid`, `expected`, `recorded`). The five deploy-core paths are review deploy, static bring-up, EmDash bring-up, review-off at go-live and EmDash go-live; each passes the commit it already holds from its own commit, push and verify steps. Static bring-up passes the HEAD captured by bring-up-source-proof to the build request and to `persistLiveCommit`, and its late HEAD read before `persistLiveCommit` is removed. In dry run the request client already returns stub results, so the step skips the read and no evidence claims a commit proof.
  - Open for the plan: the halt phase name for the new code (the build-poll phase the other build halts use is the default choice).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and `data/deploy-error.schema.json`: add `BUILD_COMMIT_MISMATCH`, following the `UPLOAD_KIT_MISMATCH` precedent (both lists, no `_schema_version` change), plus its `kit/quickref.md` entry.
- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts`: the build step passes `opts.expectedCommit` to `triggerBuild` and, after a success status, runs the same comparison. A mismatch becomes the step result `ok: false` with code `BUILD_COMMIT_MISMATCH` and the same values, through that file's existing `recordStep` error capture. `upgrade-record.schema.json` takes any nonblank code string, so it needs no change.
  - Open for the plan: whether run-upgrade imports the deploy-core step or repeats the comparison through the shared client method. Prefer importing; run-upgrade already imports from the deploy skill.
- Docs: `subroutines/validation/build-poll.md` and `subroutines/connectors/builds-wiring.md` say the build request names the pushed commit and the recorded commit is checked before anything is recorded live.

Consumers of the changed state:
- `persistLiveCommit` and everything that reads `live_commit_sha` (join's live baseline). The value keeps its meaning. Unchanged.
- Bring-up, review, go-live and upgrade evidence files. They gain nothing unless the plan adds a commit field, which would be a schema change in this leaf (`deploy-log.schema.json` branches use `additionalProperties: false`).
- A bad pin (a commit Cloudflare cannot fetch) is accepted by the API and ends as a failed build (P1b), so it already halts through the existing poll codes. No extra handling.

## Limits the implementation report records
- A later push-triggered build can still replace the pinned build after this check. `live_commit_sha` says which commit our build compiled, not that nothing replaced it (reopened Q2 binding, B R1).
- P1b: a site read 11 seconds after the pinned build showed a newer commit with no third build in the history. The build record proves what was built, not what the edge serves at the moment of a later read.
