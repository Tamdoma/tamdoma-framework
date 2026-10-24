# Cause and proof: blind notes B

Read and checked 2026-10-19. Only the supplied brief, intake, Question/Carries and independent evidence informed these notes. No other slot or fork Findings were read. No live deployment, provider mutation or email was performed.

## Q1. Reproduce before choosing the change

### Pick, reason and cost

D1. Reproduce the as-shipped kit live before locking the leaf's implementation. Treat default-only `worker.ts` as a candidate fix. The report describes a before/after observation, but older repository evidence records successful scheduled delivery with the same named helper exports. Cost: an approved disposable environment, deployment/config capture, up to the installer's 60-minute observation budget per trial, and cleanup.

Record the source revision, bundled artifact, Wrangler version, deployment/version IDs, effective compatibility date/flags, bindings, schedule and UTC observation window. Establish whether the handler never starts, starts and throws, or runs but fails to send. If baseline fails, change only the suspected export packaging and repeat with the same effective settings. If that change restores execution, default-only entry plus helpers in a module is a small defensible fix. Reverting the packaging once on the same fixture strengthens causality if the first comparison remains ambiguous. If baseline works, preserve that result and obtain the failing consumer's effective deployment details before assigning a speculative fix to a leaf.

### Rejected options

O1. Immediately copy the reporter's patch. Reject because redeployment also changes trigger propagation, version and potentially compatibility behavior. A successful redeploy alone does not identify which change mattered.

O2. Dismiss the report because older deployment evidence passed. Reject because versions, effective settings and deployment state can differ. Historical success challenges a universal explanation without disproving the reported incident.

O3. Infer the cause from documentation or local tests alone. Reject because those establish handler/API behavior, not production cron dispatch in the reported deployment.

### Evidence

F1. `operator` — [INTAKE.md](../INTAKE.md), source #300, read 2026-10-19. The reporter observed no cron before removing named exports and successful cron afterward. This makes export packaging worth isolating, not proven causal. The consumer patch itself was not inspected.

F2. `better-than-training` — `.claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts:20,27,120,157`. Current source exports a type, two helper functions, and a default handler. `scheduled` awaits `runWatch`. `WatchEnv` is a TypeScript type rather than an additional runtime handler. No missing `waitUntil` fix follows from this code: Cloudflare documents waiting for the returned scheduled-handler promise in [Scheduled Handler](https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/). Read 2026-10-19.

F3. `better-than-training` — `issues/closed/emdash-cms/emdash-operations/emdash-health-run/implementation/evidence/v2/commands.txt:22` and its watch-install, runner-watch and alert-test sections. The recorded 2026-10-02 run on `b90986a18` reports first invocation after 16 minutes, queued alerts sent on a cron tick, runner behavior on later ticks and a passing alert-test. `git show b90986a18:.claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts` independently confirms named `buildSend`/`runWatch` and the default scheduled handler existed at that revision. Read 2026-10-19. This is historical recorded evidence, not a fresh reproduction.

F4. `practitioner` plus `better-than-training` — Kenton Varda's first-hand Cloudflare RPC design account, [JavaScript-native RPC](https://blog.cloudflare.com/javascript-native-rpc/), and the Workers team's [named entrypoint documentation](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/rpc/#named-entrypoints), read 2026-10-19. Both describe intentional named class entrypoints alongside a default entrypoint. Varda writes as a platform implementer, making this stronger than general deployment advice. Neither source establishes that ordinary helper exports suppress default cron dispatch. Their advice applies when intentionally exposing named services, while this kit exposes ordinary helpers. Combined with F3, the synthesis is to test the reported failure without imposing a general ban on named Worker exports.

F5. `better-than-training` — `run-watch-install.ts:58,59,208` and Cloudflare's [compatibility dates](https://developers.cloudflare.com/workers/configuration/compatibility-dates/) and [flags](https://developers.cloudflare.com/workers/configuration/compatibility-flags/), read 2026-10-19. The installer uses today's UTC date and `nodejs_compat`; compatibility settings control runtime changes. Freeze effective settings across the comparison so moving the helpers is the only intended difference. This does not propose changing compatibility policy.

### Pitfalls and what removes them

R1. Confusing registered cron with executed cron. Remove by capturing a real scheduled invocation and its outcome after allowing Cloudflare's documented propagation window of up to 15 minutes, within the existing 60-minute installer budget. Source: [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/), read 2026-10-19.

R2. Overwriting an existing account-wide watcher or sending unrelated queued alerts. Remove by isolating the fixture's Worker and bucket under an approved grant, with no existing fleet queue or heartbeat recipients. The real installer hard-codes `emdash-fleet-watch`, so a suffixed Worker alone does not prove the unmodified installer. Use an account where that exact target is disposable, or obtain an explicit existing-target change/restoration contract. Owner: door/operator, pending before mutations.

R3. Mistaking a comparison with changed dates, credentials or bindings for an export-only experiment. Remove by recording and holding those inputs fixed and recording deployment IDs for each trial.

### Additional question

Q3. If current baseline succeeds, which exact failing consumer artifact, effective compatibility settings and cron event history can the reporter supply? That evidence determines the next reproduction, rather than expanding the leaf into unrelated alerting changes.

## Q2. Prove a real cron delivered the scoped alert

### Pick, reason and cost

D2. Keep the existing installer poll and queued-alert route, but require stronger attribution around them. Completion requires the leaf-head deployment to produce a real scheduled event for `*/10 * * * *`, tied to that deployment/version and observation window, plus one uniquely identified alert consumed by that run, a successful sent record with message ID, absence of its queued object, and receipt in the approved operator inbox. A controlled baseline/candidate comparison must support the claimed fix from D1. One real scheduled delivery is enough for this scope. No long soak or extra runner-alert campaign is needed.

Cost: event capture and recipient confirmation in addition to the existing polls, plus authenticated fixture cleanup. The alert may be queued before the observed scheduled tick so one successful run supplies both execution and delivery evidence. No manual scheduled dispatch may consume that alert during the proof window.

### Rejected options

O4. Installer first-invocation poll alone. Reject because its GraphQL filter selects only script name and time, then sums requests. It does not select scheduled event type, execution success or deployment version.

O5. Installer poll plus an uncorrelated sent record. Reject because a different deployment or manual invocation could produce the record. Also, provider acceptance does not itself show inbox receipt.

O6. Local scheduled simulation, bundle inspection, or a screenshot of configured triggers as final proof. Reject because none observes production scheduler dispatch and inbox delivery.

O7. Several hours of monitoring, extra heartbeat failure injection, or new monitoring infrastructure. Reject as unnecessary scope. Local tests already cover delivery errors and runner behavior, while the reported defect needs one attributable production cron delivery after a causally supported fix.

### Evidence

F6. `better-than-training` — `run-watch-install.ts:116,118,128,160`: the invocation query has no event-type, outcome or version restriction and starts its window after deploy. `watch-install.test.ts` exercises this with synthetic GraphQL counts. Read 2026-10-19. These are useful installation checks, not sufficient final proof by themselves.

F7. `better-than-training` — `run-alert-test.ts:54,71,74,113` and `worker.ts` functions `deliverQueued`/`recordFailure`, read 2026-10-19. The alert test succeeds on `ok:true` and a nonempty message ID. It does not check recipient receipt, queue absence or event provenance. The Worker records send failures and can complete its handler despite a failed send, so successful cron status must be paired with the alert result.

F8. `better-than-training` — Cloudflare [Workers Logs, Invocation Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/#invocation-logs), read 2026-10-19. Invocation records distinguish cron from fetch. Select and prove an available event capture surface before relying on it. If deployed-version metadata is unavailable there, establish attribution with the deployment record and an exclusive unchanged deployment window. Do not turn missing logs into a passing result.

F9. `better-than-training` — measured locally on 2026-10-19 with Bun 1.4.3: `bun test ./.claude/skills/admin-emdash-fleet/test/plan-watch.test.ts ./.claude/skills/admin-emdash-fleet/test/watch-install.test.ts ./.claude/skills/admin-emdash-fleet/test/alert-test.test.ts` passed 29 tests, 0 failures, 81 assertions. These test planner/helper behavior and mocked installation/delivery checks. They do not reproduce provider cron dispatch. The initial command without `./` matched no files and was corrected before this successful run.

### Pitfalls and what removes them

R4. A stale sent object, another deployment or a manual test produces a false pass. Remove with a fresh alert ID, exclusive fixture bindings, a recorded deployment window, real scheduled-event evidence and matching send timestamps. Never invoke the handler manually during that window.

R5. A sent record is called inbox delivery without checking the inbox. Remove with one approved recipient and recorded receipt correlated by the alert's unique content/ID and time. Owner: operator or an approved inbox reader, pending before completion.

R6. Proof leaves active schedules, queued mail or resources behind. Remove with a declared cleanup sequence covering the Worker/schedule and all fixture-owned R2 objects/bucket, followed by authenticated absence reads using an identity whose visibility was established first. Cleanup failures block handoff with exact resource IDs and an owner. Retain evidence locally, not live fixtures.

### Additional question

Q4. Which granted event capture surface and recipient-confirmation route will the door use, and who owns final cleanup? Set these before live proof so the acceptance evidence is obtainable. The carry explicitly leaves mutating proof awaiting operator grant approval. These notes request no live operation.
