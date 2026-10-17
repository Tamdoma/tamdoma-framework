# Brief: pinned-builds

## What
Every place that pushes a commit and then starts a Workers Build asks Cloudflare to build exactly that commit, and checks the build record before recording anything live:
- `triggerBuild` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` takes the commit as a required third argument and sends `{branch, commit_hash}`.
- After the build succeeds, one read of the same build checks `build_trigger_metadata.commit_hash`. Empty or different halts with a new typed code `BUILD_COMMIT_MISMATCH` (build id, expected commit, recorded commit) before `persistLiveCommit` and before any success evidence.
- The six callers pass the commit they already pushed and verified: review deploy, static bring-up (the HEAD captured by leaf bring-up-source-proof), EmDash bring-up, review-off at go-live, EmDash go-live, and the EmDash upgrade in `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts`.
- Static bring-up records that commit as `live_commit_sha` and no longer reads HEAD again after the build.
- Dry run sends no commit pin, makes no record read and claims no proof.

## Why
Tamdoma/tamdoma-framework#178 asks that bring-up know its source is on the remote before it records the site live. Probe P1 showed that a build started by branch name records an empty `commit_hash`, so nothing proved which commit was built, and a push that lands between our push and the build changes what is built on all six paths. Probe P1b showed that a build started with `commit_hash` builds that commit even when the branch tip is newer, and records it.

## Done-criteria
1. Each of the six paths sends its build request with the commit it pushed and verified in the request body. Shown failing on the base revision first.
2. When the build record after a successful build has an empty or different commit, each path in deploy-core halts `BUILD_COMMIT_MISMATCH` naming the build id, the expected commit and the recorded commit, writes the typed error file, and records nothing live and no success evidence. The EmDash upgrade records its build step as not ok with that code and the same values. One deliberate break (skipping the comparison) turns its case red.
3. Static bring-up records as `live_commit_sha` the commit its build was pinned to, even when a new local commit appears while the build runs. Shown failing on the base revision first.
4. A dry run sends no commit pin and makes no build record read, and its evidence claims no commit proof.
5. `BUILD_COMMIT_MISMATCH` is in the halt code list and the deploy error schema, and the build-poll and builds-wiring docs say the build is pinned to the pushed commit and checked before anything is recorded live.
