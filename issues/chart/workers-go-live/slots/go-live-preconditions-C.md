# Blind notes: go-live-preconditions (slot C)

Inspected at current working tree, 2026-10-21: `deploy-core.ts` (`runGoLive`, `assertConfigSyncSmokeSettled`, `readPublishedCspHeader`, `verifyServedCsp`, `shouldRestoreAfter`, `attachEmdashGoLiveConfig`, `turnReviewModeOff`), `published-build.ts`, `write-policy.ts`, `pattern-build-origin.cjs`, `pattern-emdash-worker.ts`, INTAKE.md, SKILL.md Invariants, csp-owner Taken, csp-effective-policy-check Binding decisions, convert.md.

## Q1. Dry run / unconfirmed plan with missing or stale config-sync smoke

### Pick

Halt `CONFIG_SYNC_SMOKE_REQUIRED` exactly as the confirmed run. Drop the `dryRun` early return in `assertConfigSyncSmokeSettled` and the `if (confirmed)` guard at its call in `runGoLive`. Reason: a dry run has one job, predict the confirmed run. Same assert, same code, same order is the only version that cannot drift from it. Serial discovery of further blockers is cheap here because a halted dry run mutates nothing and reruns freely. Cost: an unconfirmed plan can no longer be previewed before `bring_up` has ever run, and dry-run fixtures that never seeded smoke now halt.

### Rejected

1. Pass but list the blocker in dry-run evidence. Rejected because #351 is exactly this failure shape. The dry run exited as a pass and was read as clean for two weeks. A blocker field inside a passing evidence file keeps that reading available and needs a schema change plus every evidence consumer to learn it.
2. Collect every missing precondition into one list and halt once. Rejected on cost. It needs a collector path beside the halt-style asserts, a decision on which checks collect and which halt (zone id and custom domains must halt before anything can be read), and a new error shape. It buys little once the dry run halts faithfully, because fix-and-rerun in dry runs is free. The expensive serial discovery in #351 and #352 happened in confirmed runs only because the dry run lied.

### Evidence

1. Practitioner: "Two weeks later the `go_live` dry run passed clean. The confirmed `go_live` then halted `CONFIG_SYNC_SMOKE_REQUIRED`... inside the planned cutover window." INTAKE.md #351 Observation, runs 2026-10-06 and 2026-10-21.
2. Better-than-training (code): `assertConfigSyncSmokeSettled` returns early on `dryRun`, and `runGoLive` calls it only `if (confirmed)`. Zone-id and custom-domain halts already run for every mode in the same function, so halting preconditions in dry runs is the existing pattern, not a new one. `deploy-core.ts`, inspected 2026-10-21.
3. Operator: "Non-dry-run `go_live` requires recorded config-sync smoke evidence" and dry run performs zero external mutation, so removing the exemption cannot mutate anything. SKILL.md Invariants.

### Pitfalls

1. Existing dry-run tests (for example the api-preserved dry run after prep only) run with no recorded smoke and will halt. What removes it: seed `go_live.config_sync_smoke` in the shared fixture helper, not per test.
2. `runGoLive` returns into `runJoinGoLive` before the smoke assert, so join-mode go-live bypasses the check under every option. What removes it: an explicit door decision that join mode is in or out of scope, recorded either way.
3. A halted dry run writes only `workers-deploy-error.json`, so the DNS preview computed later is never produced. Accepted cost of the pick. Nothing removes it without moving to the rejected collect design.

### Unasked question

The code has no staleness rule. `assertConfigSyncSmokeSettled` checks presence plus `durability_model` and `workers_dev_post_go_live` equality, and never reads `observed_at`. Is smoke recorded months ago with matching fields still valid, or does the door want an age bound the fork calls "stale" but no code defines?

Live proof: none. Behavior is settled by local code and fixtures.

## Q2. Expected-CSP source for a remotely built site

### Pick

Per runtime. EmDash reads `header` from the committed `src/emdash/csp-policy.json`. Static keeps `csp.header` from `.build-published.json`. Reason: for EmDash, `src/emdash/csp-policy.json` is the file the Worker imports and sets as `Content-Security-Policy` on the responses it generates, so it is the serving source being verified. It is committed, so it exists in the checkout and in the exact commit Workers Builds builds (`assertBuildCommit` pins that commit). For static, the csp-owner Taken binds go-live to the completed-build identity, and nothing about static is broken. Cost: one runtime branch in the expected-policy reader, in a file already branched on runtime throughout. The EmDash compare proves the Worker served the committed policy. It does not prove the policy is fresh against contributions. Freshness stays with the build owner's `verify-csp-freshness` gate.

### Rejected

1. One source for both runtimes, the `/*` CSP line of committed `public/_headers`. Rejected because it breaks the Taken for static. `public/_headers` is pre-build source. It can change after the build that go-live actually ships, while `.build-published.json` records the header read from the built `dist/_headers` at `astro:build:done`. For EmDash it is also the wrong authority. The wrapper never reads `public/_headers` for Worker-generated responses. The two files carry the same text today only because `write-policy.ts` writes both and conversion copies byte-equal. That coupling is what a drift check could use, but the Taken asks for an explicit Worker header path, not a cross-file equality bet.
2. A `.build-published.json` written from the remote build. Rejected because no path back exists. `pattern-build-origin.cjs` does run in the remote build and writes the file at the remote project root, but Workers Builds does not commit it back, and fixture `.gitignore` files exclude it. Adding a commit-back step adds a token in the build, a second commit racing the pinned build commit, and a new failure mode, to recover text already committed in `src/emdash/csp-policy.json`. Its `csp.header` is also read from built `_headers`, so it would certify the `_headers` line, not the wrapper's policy.
3. Skip the compare with a recorded reason when the identity is absent. Rejected because it removes the only served-CSP check for the exact shape that already produced a surprise (policy served as Report-Only in #352). The Taken permits EmDash headers to be "explicitly excluded", but #352 Expected behavior and the chart scope both ask for verification on remote builds, and a permanent `not-checked` for every EmDash go-live is a standing hole, not an exclusion with a reason per site.

### Evidence

1. Operator: "The SEO audit and the go-live check read the built and served policy of that identity... EmDash headers are included or explicitly excluded. Worker-generated responses get an explicit header path." csp-owner Taken, operator 2026-10-06, `issues/chart/csp-authority/forks/csp-owner.md`.
2. Operator: "Missing, nonexistent, wrong type, empty, or a populated folder that is not the published build is a named input or build error. No fallback to project root, deliverable_dir or a previous phase." dist-root Taken in `issues/closed/csp-authority/csp-effective-policy-check/design.md` Binding decisions, 2026-10-06. Reading `public/_headers` for static is that fallback.
3. Better-than-training (code): `pattern-emdash-worker.ts` imports `./emdash/csp-policy.json` and sets `Content-Security-Policy` from its `header` on wrapped responses, except `/_emdash` paths with an upstream CSP. `write-profile.ts` copies the build owner's `csp-policy.json` to `src/emdash/csp-policy.json`. `pattern-build-origin.cjs` writes `.build-published.json` at the build's project root and derives `csp.header` from built `_headers`. Inspected 2026-10-21.
4. Practitioner: halt `GO_LIVE_CSP_IDENTITY_MISSING` at `<repo>/website/.build-published.json` on an EmDash site built by Workers Builds, run 2026-10-21. INTAKE.md #352 Observation.

### Pitfalls

1. Dirty worktree. Reading `src/emdash/csp-policy.json` from the working tree can read uncommitted bytes that the pinned build commit does not contain. What removes it: read the file from git at the commit being built, or assert that path is clean in preflight. Plain `readFile` of the worktree file keeps the pitfall.
2. New EmDash projects may lack `src/emdash/csp-policy.json` until conversion runs. What removes it: same halt code `GO_LIVE_CSP_IDENTITY_MISSING` with the EmDash path in context, raised in preflight per Q3, so the fix is "run conversion or write-policy", learned before attach.
3. Asset responses on an EmDash site can also carry `_headers` rules, so a route can serve two enforced policies while `verifyServedCsp` compares one normalized string. What removes it: keep the checked routes to `liveness_routes` as today, and treat any asset-route mismatch found in practice as its own report. Do not widen routes in this change.

### Unasked question

Who served the `Content-Security-Policy-Report-Only` header in #352, and is Report-Only ever an accepted go-live posture? No framework code writes that header name. `write-policy.ts` refuses it as an analytics override, and the wrapper sets the enforced name and never deletes a Report-Only header set upstream. Until its origin is known, go-live cannot say whether Report-Only beside an enforced header is a defect or a supported state.

Live proof: no live call is needed to pick the source. The wrapper behavior is covered by `dev-build-astro/test/emdash-kit/worker-response.test.ts` locally. One read-only GET set against the already-live origin site (enforced and Report-Only headers on `/` and one Worker-generated response) is the only way to answer the unasked question above. No disposable deploy is needed.

## Q3. Reads that must move before the first external mutation

### Pick

Two moves. First, the expected-CSP read (presence, parse, normalize, per Q2 source) runs in preflight for every mode, dry run and unconfirmed included, before `turnReviewModeOff`. It is a pure local read, so nothing about it needs the domain. This ends the whole class of #352: a local input discovered missing after attach. Second, record the live state before the post-attach checks that cannot move. After `assertReadyCustomDomain` passes, the domain is proven live on the new Worker. Persist `live_commit_sha` there, before served-CSP compare, canonical upload probe and media range, so any of those halts leaves a true record. Keep `go_live.completed_at` for full success only. Cost: `deploy.yaml` can show a live commit with no `completed_at`, which is the accurate state "live, unverified", and consumers must not treat `live_commit_sha` alone as success.

### Rejected

1. Only the expected-CSP read moves, nothing else. Rejected as incomplete. Genuine post-attach halts remain possible (served mismatch, canonical upload probe, media range), and #352's actual harm was the lost record, with `deploy.yaml` keeping the previous site's `live_commit_sha`. Moving the read alone leaves that harm in place for every other post-attach halt.
2. Add a served-CSP text compare on workers.dev before attach as a gate. Rejected for two false-halt cases. With review mode on, workers.dev serves the Lens overlay policy, not the production policy, so the compare only becomes valid after `turnReviewModeOff`, which is itself the first external mutation this question wants reads moved ahead of. And for EmDash, workers.dev before attach serves the previous build. If the newest commit changes the policy, old served text versus new expected text halts the very go-live build that would serve the new text. It would catch the Report-Only case, but text equality is the wrong probe for that before attach.
3. Stack the first and third options with the workers.dev compare included as written. Rejected because it inherits both false halts above. The recording half is taken into the pick without it.

### Evidence

1. Better-than-training (code): in `runGoLive` today, `readPublishedCspHeader` runs after `turnReviewModeOff`, DNS deletes, attach, canonical redirect and `assertReadyCustomDomain`. `GO_LIVE_CSP_IDENTITY_MISSING` and `GO_LIVE_CSP_MISMATCH` are absent from `shouldRestoreAfter`, and the `live_commit_sha` and `completed_at` write sits below the CSP, upload and media checks. `attachEmdashGoLiveConfig` creates the go-live commit internally and returns only the site URL, so its sha never reaches the `live_commit_sha` computation, which falls back to `reviewOff.commitSha ?? config.live_commit_sha`. `deploy-core.ts`, inspected 2026-10-21.
2. Practitioner: "The site was already live on the new Worker when the halt fired... `deploy.yaml` kept the previous site's `live_commit_sha`... Missing preconditions should surface before the domain is attached." INTAKE.md #352, run 2026-10-21.
3. Operator: review origins come only from the serve-time overlay, so a production-policy compare against a review-on host cannot match by design. csp-owner Taken, 2026-10-06.

### Pitfalls

1. The existing test "go_live dry run records the served-CSP check as skipped without fetching" assumes dry runs never touch the identity. What removes it: keep the served compare skipped in dry-run evidence, but let the expected-policy read halt before evidence is written, and update that test to seed a valid identity plus a new test where its absence halts the dry run.
2. `writeFailure` already writes `workers-deploy-error.json` for post-attach halts, so "no evidence" is only true of the go-live evidence file and `deploy.yaml`. What removes it: scope the recording change to `live_commit_sha` persistence via the existing `persistLiveCommit` helper, and have `attachEmdashGoLiveConfig` return its `commitSha`. Do not invent a new evidence file.
3. Persisting `live_commit_sha` before verification can be misread as a completed go-live by downstream readers. What removes it: the absence of `go_live.completed_at` stays the success signal, stated in the evidence error context.
4. For static `api_preserved` with review already off, go-live creates no new commit, so the correct sha to persist is unclear (`config.live_commit_sha` may predate the shipped build). What removes it: persist the sha the readiness-proven deployment was built from where the runtime creates one (EmDash, review-off), and leave static `api_preserved` recording as it is today rather than guessing.

### Unasked question

Should a post-attach CSP mismatch restore the deleted DNS records? Today it does not, so visitors keep a live site serving the wrong policy indefinitely while the record problem gets fixed. Recording the halt does not decide the rollback policy, and the fork never asks whether "live with wrong CSP" or "restored to previous host" is the safer failure.

Live proof: none for the pick. Ordering and recording are local code facts. The rejected workers.dev compare is the only option that would need a live Cloudflare proof (disposable Worker showing workers.dev and the custom domain serve the identical enforced header, with review off and any Access gate accounted for) before it could be trusted as a gate.
