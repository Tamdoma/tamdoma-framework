# Go-live preconditions and remote-build CSP

## Question

Q1. When `go_live` runs as a dry run (`dry_run: true`) or unconfirmed plan, and `go_live.config_sync_smoke` is missing or stale, what should it do? Options seen so far: halt `CONFIG_SYNC_SMOKE_REQUIRED` exactly as the confirmed run does (drop the `dryRun` early return in `assertConfigSyncSmokeSettled` and the `if (confirmed)` guard at its call); pass but list it as a blocker in the dry-run evidence; collect every missing precondition into one list and halt once.

Q2. For a site whose production build runs remotely in Cloudflare Workers Builds (EmDash today), where does go-live read the expected CSP it compares the served header against? Options seen so far: per runtime, EmDash reads `header` from the committed `src/emdash/csp-policy.json` (the file its Worker imports and serves) and static keeps `.build-published.json`; one source for both runtimes, the `/*` CSP line of committed `public/_headers`; a `.build-published.json` written from the remote build; skip the compare with a recorded reason when the identity is absent.

Q3. Which go-live reads must move before the first external mutation (review-mode-off, DNS deletes, attach), so a confirmed run cannot halt on them after cutover? Options seen so far: only the expected-CSP read (presence and parse), also run in dry runs; that plus a served-CSP compare on workers.dev before attach (would catch a site that serves `Content-Security-Policy-Report-Only`, which `verifyServedCsp` reads as no policy and would halt `GO_LIVE_CSP_MISMATCH` after attach); that plus recording `live_commit_sha` and evidence for every post-attach halt.

### Carries

- csp-authority csp-owner Taken (operator 2026-10-06): the go-live check reads the built and served policy of the completed-build identity; EmDash headers are included or explicitly excluded; Worker-generated responses get an explicit header path. [forks/csp-owner.md](../../csp-authority/forks/csp-owner.md)
- csp-effective-policy-check design (closed): a missing or wrong published build root is a named input or build error, with no fallback to project root, deliverable_dir or a previous phase. `issues/closed/csp-authority/csp-effective-policy-check/design.md` Binding decisions.
- dev-cf-workers-deploy SKILL.md invariants: dry run performs zero external mutation; non-dry-run `go_live` requires recorded config-sync smoke before external mutation; only non-dry-run `bring_up` records smoke.
- dev-build-emdash convert.md: conversion copies the build owner's `csp-policy.json` byte-equal to `src/emdash/csp-policy.json`; the Worker response wrapper applies that CSP as `Content-Security-Policy` on every response it generates.
- Opening map: #352 holds at main bdf91be0b (A,B,C); expected-CSP source for remote builds and no new reads after attach (A,B,C). [map-merged](../../handback-offer-withdrawn/slots/map-merged.md)

## Findings

Inspected at main bdf91be0b, 2026-10-21 (A).

- better-than-training: `deploy-core.ts` `runGoLive` calls `assertConfigSyncSmokeSettled` only `if (confirmed)`, and the function returns at once when `dryRun`; the dry or unconfirmed run returns its plan evidence before `readPublishedCspHeader` is reached.
- better-than-training: `runGoLive` order on a confirmed run: review-mode off, pre-cutover snapshot, DNS deletes, attach (EmDash: `attachEmdashGoLiveConfig` triggers the go-live Workers Build with the domain), canonical redirect, readiness, `assertReadyCustomDomain`, then `readPublishedCspHeader` (reads `<project_root>/.build-published.json`), `verifyServedCsp`, upload probe, deploy.yaml write, `writeGoLiveEvidence`.
- better-than-training: `verifyServedCsp` reads only the `content-security-policy` response header; `shouldRestoreAfter` excludes both `GO_LIVE_CSP_*` codes, so DNS stays attached on those halts.
- better-than-training: `write-policy.ts` refuses `Content-Security-Policy-Report-Only` in analytics overrides and writes an enforcing `Content-Security-Policy` line; a Report-Only header on a consumer site is outside the framework's writer.
- Fog item "disposable Worker and zone for proofs" (A): no option above needs a live mutation to prove; a local `Bun.serve` and the existing `fetchServedCsp` and `createCfRestClient` dependency seams cover the boundary.

Blind notes [B](../slots/go-live-preconditions-B.md), [C](../slots/go-live-preconditions-C.md); merged [notes](../slots/go-live-preconditions-merged.md); rebuttals [B](../slots/go-live-preconditions-rebuttal-B.md), [C](../slots/go-live-preconditions-rebuttal-C.md).

- Q1 (A,B,C): halt in every mode. "Stale" means mismatched `durability_model` or `workers_dev_post_go_live` as today, with no age bound (B,C). `runJoinGoLive` returns before the smoke check; join mode is out of scope (C).
- Q2 (A,B,C): per runtime. better-than-training: `pattern-emdash-worker.ts` imports `./emdash/csp-policy.json` and sets `Content-Security-Policy` from `header`, except `/_emdash` paths with an upstream CSP; `write-profile.ts` copies the policy byte-equal (B,C). Read from git, not the working tree (B,C). The go-live commit made inside `attachEmdashGoLiveConfig` commits only the Wrangler config, so the preflight read at HEAD is the built policy (C rebuttal).
- Q3: `attachEmdashGoLiveConfig` creates the go-live commit and returns only the site URL, so `live_commit_sha` falls back to `reviewOff.commitSha ?? config.live_commit_sha` even on success (B,C). Local-input halts that fire after the first mutation: EmDash `production_trigger_uuid`, `d1_database_id`, `session_kv_id` presence; static Wrangler version (B). A failure between attach and readiness also loses the deployed commit (B rebuttal). Widening DNS restore is not a rollback (B).
- better-than-training, GitHub `MDConsultingNY/see-beyond` HEAD tree read 2026-10-21 (A): `website/public/_headers` carries a hand-written `Content-Security-Policy-Report-Only` line and `X-Frame-Options: SAMEORIGIN` (the framework writer emits enforcing CSP and `DENY`); there is no `website/src/emdash/csp-policy.json` and no `src/worker.ts` wrapper. Under 2a that site halts `GO_LIVE_CSP_IDENTITY_MISSING` in preflight, before attach; moving it to the framework's EmDash CSP shape is consumer work.
- B withdrew the workers.dev compare (3c) in rebuttal.
- Standing dissent B: (1) whether committed policy plus a verified build commit satisfies the completed-build identity carry needs an explicit decision; (2) a live disposable remote-built EmDash Worker should prove the committed policy reaches public responses. C disagrees on (2): the wrapper is covered by `dev-build-astro/test/emdash-kit/worker-response.test.ts`, forced go-live halts by fake clients in `deploy-core.test.ts`, and the leaf names no new outside operation.

## Taken

A's pick under autopilot, 2026-10-21: "1a 2a 3a".

- 1a: `CONFIG_SYNC_SMOKE_REQUIRED` halts in every mode (dry run, unconfirmed, confirmed): remove the `dryRun` return and the `if (confirmed)` guard. Reason: a rehearsal that runs the same check cannot drift from the real run. Rejected 1b (a passing file reads as clean, the #351 failure) and 1c (collector and new error shape for little gain).
- 2a: expected CSP by `worker.runtime`. EmDash reads `header` of `src/emdash/csp-policy.json` from git at HEAD of the project repo before any mutation (committed bytes, never the working tree); static keeps `.build-published.json`. A's reading of the csp-owner carry: for a remotely built EmDash site the completed-build identity is the committed Worker policy at the commit whose build `assertBuildCommit` verifies, which is the explicit Worker header path the lock asks for. A missing or empty file halts `GO_LIVE_CSP_IDENTITY_MISSING` naming the EmDash path and the conversion remedy. Rejected 2b (pre-build source, not the Worker's header path), 2c `.build-published.json` from the remote build (no transport back to the checkout), 2d skip (removes the check).
- 3a: every halt that needs only local inputs and fires after the first external mutation today moves into preflight before `turnReviewModeOff`, in every mode: smoke, expected CSP, EmDash `production_trigger_uuid`, `d1_database_id`, `session_kv_id`, static Wrangler version. `attachEmdashGoLiveConfig` returns its commit; `live_commit_sha` (with `live_commit_at`) is persisted once `assertReadyCustomDomain` passes; any halt after attach carries the deployed commit and build in its failure record; `go_live.completed_at` is set only on full success. DNS restore is unchanged. Rejected 3b (other local halts stay after DNS deletion) and 3c (workers.dev compare against the previous EmDash build falsely halts; B withdrew it).
- No live proof: the leaf adds no new outside operation; its behaviour is ordering, source selection and persistence, proven with the existing fake clients. Standing dissent B recorded under Findings.
