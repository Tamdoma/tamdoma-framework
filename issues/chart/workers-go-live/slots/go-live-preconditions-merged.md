# Merged notes: go-live-preconditions

Sources: A (door), [B](go-live-preconditions-B.md), [C](go-live-preconditions-C.md). Main bdf91be0b, 2026-10-21.

## Q1. Dry run or unconfirmed plan with missing or mismatched smoke

- 1a halt `CONFIG_SYNC_SMOKE_REQUIRED` in every mode: drop the `dryRun` return and the `if (confirmed)` guard (A,B,C). Reason: a dry run must predict the confirmed run; a halted dry run mutates nothing and reruns freely. Cost: no plan preview before a bring-up has recorded smoke; dry-run tests that never seeded smoke change (B,C).
- 1b pass with a blocker in evidence: rejected, a passing file was read as clean for two weeks in #351, and every evidence consumer must learn a new field (A,B,C).
- 1c collect all blockers, halt once: rejected, a new collector and error shape for little gain once dry runs halt faithfully (A,B,C).
- "Stale" means mismatched `durability_model` or `workers_dev_post_go_live` as today; no age bound is invented (B,C).
- Pitfall: join-mode go-live (`runJoinGoLive`) returns before the smoke check in every option; record join mode as out of scope (C).

## Q2. Expected CSP for a remotely built site

- 2a per runtime: EmDash reads `header` from `src/emdash/csp-policy.json`, the file its Worker imports and sets as `Content-Security-Policy`; static keeps `.build-published.json` (A,B,C). Cost: one runtime branch in a file already branched on runtime (C).
- Read the EmDash file from git at the commit Workers Builds builds, not from the working tree, so dirty or newer bytes cannot match a different deployment (B,C). Select the source by `worker.runtime`, never by which file exists (B).
- 2b one source, `public/_headers`: rejected, it is pre-build source for static (the no-fallback lock) and not the Worker's header path for EmDash (A,B,C).
- 2c `.build-published.json` from the remote build: rejected, Workers Builds has no path back to the checkout; it would add a commit-back token and race (B,C).
- 2d skip the compare: rejected, removes the only served-CSP check for the shape that failed (A,B,C).
- Evidence: csp-owner Taken requires an explicit Worker header path (operator 2026-10-06); `pattern-emdash-worker.ts` imports the JSON and sets the header except on `/_emdash` paths with an upstream CSP; `write-profile.ts` copies the policy byte-equal (B,C).
- Pitfall: a missing `src/emdash/csp-policy.json` on a new EmDash project halts `GO_LIVE_CSP_IDENTITY_MISSING` with the EmDash path, raised in preflight (C).
- Pitfall: `/_emdash` paths may keep an upstream CSP; checked routes stay `liveness_routes` (B,C).

## Q3. Reads before the first external mutation, and records after attach

- 3a (A, C, part of B): the expected-CSP read runs in preflight for every mode before `turnReviewModeOff`.
- Extend to every halt that needs only local inputs and today fires after the first mutation: EmDash `production_trigger_uuid` presence, static Wrangler version (B). A had only the CSP read; B's list is the same problem class.
- Record the real deployed commit: `attachEmdashGoLiveConfig` creates the go-live commit and returns only the site URL, so `live_commit_sha` falls back to `reviewOff.commitSha ?? config.live_commit_sha` even on success (B,C). Return the commit and persist `live_commit_sha` once `assertReadyCustomDomain` passes, before the CSP, upload and media checks; `completed_at` only on full success (B,C).
- 3c workers.dev served-CSP compare before attach: B picks it after review-off and before DNS deletion, to catch a Report-Only site before cutover. C rejects: with review on, workers.dev serves the Lens overlay; for EmDash, workers.dev before attach serves the previous build, so a changed policy falsely halts the go-live that would fix it. A sides with C on cost and false halts.
- Do not widen DNS restore to post-attach CSP halts: recreating old records against an attached Worker is not a rollback (B). C asks the question; neither picks a change.

## Live proof

- C, A: none needed; no new external operation, the ordering, git read and persistence are local, and the Worker wrapper is covered by `dev-build-astro/test/emdash-kit/worker-response.test.ts`.
- B: a disposable remote-built EmDash Worker and zone should prove the committed policy reaches public responses enforced, and a forced post-attach failure records the deployed SHA.

## Where slots differ

1. Q3 workers.dev compare before attach: B yes, A and C no.
2. Live proof before handoff: B yes, A and C no.
3. B: whether committed policy plus verified build commit satisfies the completed-build identity carry is a decision to record explicitly.

## Open

- Report-Only origin in #352: no framework code writes it; the enforced-header check stays (B,C).
