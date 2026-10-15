# Build commit, merged notes (remote-source-proof Q2 reopened)

Sources: [brief](build-commit-brief.md), [B](build-commit-B.md), [C](build-commit-C.md), A's own view. Code at main 3bbc65b06, docs read 2026-10-16.

## Options
- Pin, then read back (A,B,C). `triggerBuild` takes the expected commit as a required argument and sends `{branch, commit_hash}`; after `pollBuild` succeeds, one GET of that build must show `build_trigger_metadata.commit_hash` equal to the expected sha, else a typed halt (working name `BUILD_COMMIT_MISMATCH`, context build_uuid, expected, recorded) before `persistLiveCommit` or any success evidence. Empty counts as a mismatch outside dry run. Dry run pins and proves nothing. Reason: removes branch movement from source selection instead of detecting it later. Cost: one client signature, one build read per build, one halt code, fixtures that assert call arguments, one new live probe.
- Scope: every push-then-build site, because the race is identical at each and the required argument makes a missed caller a type error (A,B,C). Sites: `deploy-core.ts:2181` review deploy (`commitSha`), `:2539` EmDash bring-up (config commit), `:2677` static bring-up (captured HEAD from Q1; the late HEAD read at `:2682` goes), `:2823` review-off (`source.commitSha`; worst case, go-live proceeds to DNS on its proof) (B,C), `:2970` EmDash go-live (config commit) (B,C), and `dev-build-emdash/scripts/run-upgrade.ts:1013`, which verifies `opts.expectedCommit` just before its branch-only trigger (A).
- Static bring-up only (A). Smaller diff; leaves the same race on five paths, including review-off before DNS.
- Rejected (A,B,C): re-check the tip after the build (2b with bookends, foreclosed); wait for the push-event build (first bring-up pushes before any trigger exists; no-op pushes fire nothing; correlation by scan) (B,C); parse build logs (not a contract) (C).
- Fallback only if the probe fails (B,C): stamp `WORKERS_CI_COMMIT_SHA` into the served artifact and read it back from the site. Spans the build kit, every project build script and a fetch contract (C).

## Evidence
- probe · `slots/probe-p1-log.jsonl` 2026-10-16 · `{branch}`-only manual build: `commit_hash: ""`, served the pushed commit (A,B,C).
- better-than-training · https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/ (updated 2026-09-22) and https://developers.cloudflare.com/api/resources/workers_builds/subresources/triggers/methods/create_build/ · body takes `branch`, `commit_hash` or both; both "pins the build to that exact commit on that branch" (A,B,C).
- better-than-training · https://developers.cloudflare.com/workers/ci-cd/builds/configuration/ · `WORKERS_CI_COMMIT_SHA` injected into builds (A,C).
- code · `cf-rest.ts:31,441-462` sends only `{branch}`; `normalizeBuildStatus` (`:129-135`) drops metadata; `pollBuild` (`deploy-core.ts:760-774`) returns status only (A,B,C).

## Pitfalls and what removes each
- The API ignores or only echoes the pin (A,B,C): required probe P1b before handoff. Throwaway repo and Worker as in P1; push commit A (marker A), then commit B (marker B, branch tip); trigger `{branch, commit_hash: A}`; pass = build succeeds, site serves marker A, record `commit_hash` = A. Plus one nonexistent hash, recording the failure shape for the halt text (C). Cleanup and absence read-back as in P1. Pending operator approval: the approved sheet allowed one build.
- Pin honored but record still empty (C Q3): the readback halt would fire on every real run. Not designed around now: if P1b shows it, the door returns to the operator before handoff.
- A caller left branch-only (B): required argument plus each caller's request asserted in its existing tests.
- A mismatch is found after the wrong build already deployed to workers.dev (C): bounded; no custom domain points there at bring-up or review-off, and the halt stops before anything records the commit live or go-live proceeds.
- A later push-event build deploys after ours (B,C): predates this fork, pinning neither causes nor cures it. Binding text: `live_commit_sha` means "the commit the build bring-up started compiled", stated in the docs, not "the version serving at read time".
- Dry-run synthetic results posing as proof (B,C): dry run skips the readback and records no proof.
- Test doubles (C): parameter appended `(triggerUuid, branch, commitHash)`; typecheck lists the rest.

## Open questions
- Should anything confirm the deployed version after the build (B Q5, C Q1)? A: no, out of this destination; the docs line above fixes the meaning.
- Preview builds carry no recorded commit (C Q2). A: latent, nothing gates on them; not this chart.

## Where slots differ
- Sixth caller `run-upgrade.ts:1013` (A only); B and C listed the five in deploy-core.
