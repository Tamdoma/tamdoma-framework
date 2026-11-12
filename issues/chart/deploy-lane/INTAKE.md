# Intake: deploy-lane

## Scope

A satellite network deploy has a way forward from a halted run after a rebuild, and decides liveness from public DNS, so a stale local cache cannot stall or fail it.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#588
- GitHub: Tamdoma/tamdoma-framework#608
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#588

# dev-cf-pages-deploy: after a halted network deploy and an operator rebuild, every run halts DEPLOY_RECONCILE_DIST_CHANGED on each activated pending site, with no recovery path

Source: Tamdoma/tamdoma-framework#588
URL: https://github.com/Tamdoma/tamdoma-framework/issues/588

Origin repo: MDConsultingNY/younger-you-aesthetics

Unverified intake.

## Observation

Network `younger-you-sacramento-2026-11`: a network deploy activated Workers for sites 1-6, wrote `09-deploy/deploy_pending.json` for each and left the ledger state at `deploying`. The deploy then halted `URL_SMOKE_FAILED` (or was stopped). The operator fixed content and rebuilt, producing a new `07-build/dist/` and build record.

The next `run-network.ts` run reconciled each pending holder. In `reconcilePendingSite`, the Worker was already active with the pending attempt's tag, so the `activated()` path ran. It compared the current dist tree hash and build record hash with `attempted_dist_tree_hash` and `attempted_build_record_hash`, found them different, and halted `DEPLOY_RECONCILE_DIST_CHANGED`. The same halt repeats on every run, with no way out through the skill.

`kit/quickref.md` lists `DEPLOY_RECONCILE_DIST_CHANGED` among the halt codes with no remedy. `resetPendingAttempt` is the only reset, and no branch reaches it for this case (it runs only when no active deployment exists, when the active version is the predecessor, or when a first publication recorded no version id).

Related closed #562 covers a different mechanism: an orphan Worker with `DEPLOY_RECONCILE_UNRESOLVED`. Both leave a pending holder that the skill cannot clear.

## Location

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, `reconcilePendingSite` (about lines 684-757), the `activated()` closure, and `resetPendingAttempt` (about line 659)
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` (line 173 calls `reconcilePendingSite`)
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` (line 72)
- Workflow: satellite-network-v2, network-deploy phase

## Reproduction

1. Run network-deploy until Workers are activated for some sites and `deploy_pending.json` exists, then halt (here `URL_SMOKE_FAILED`) or stop.
2. Fix content and rebuild the sites, so dist and the build record change.
3. Rerun `run-network.ts`.

Seen on all 6 pending sites in one run, and it repeats on every rerun. Exact timing of the original halt: Not provided.

## Expected behavior

Not provided. The skill documents no path from this halt to a redeploy of the rebuilt dist.

## Urgency

Blocks the whole network deploy. The operator workaround was a one-off script mirroring `resetPendingAttempt`: transition each site back to `prior_state`, append a failed `09-deploy` phase log entry with error `DEPLOY_PENDING_RECONCILIATION`, and remove `09-deploy/deploy_pending.json`. After a rerun all 10 sites went live.

## Suspected cause

Agent view, from reading the code. The `activated()` path treats a changed dist as an unresolvable conflict and halts, and halts do not clear the pending record, so the next run reaches the same branch. The reset logic exists only for non-activated attempts, and no operator-facing command invokes it. Contributing: the quickref lists the code without a remedy.
Files read: `deploy-core.ts` (`resetPendingAttempt`, `reconcilePendingSite`), `kit/quickref.md`, `SKILL.md`.
Not inspected: `run-network.ts` beyond the call site, and whether `finishActivatedDeploy` could safely adopt a rebuilt dist. Would disprove: an existing documented reset command for this halt.
Related reports: Tamdoma/tamdoma-framework#562 (closed) covers orphan Worker `DEPLOY_RECONCILE_UNRESOLVED`, a different branch of the same function, so not a covering report. Searched Tamdoma/tamdoma-framework, states all, limit 10, queries "DEPLOY_RECONCILE_DIST_CHANGED" and "reconcile dist changed", plus own reports from the last two days: no open report covers this.

## Source: Tamdoma/tamdoma-framework#608

# network-deploy liveness resolves fresh domains through the local system resolver, so a cached NXDOMAIN from right after purchase stalls the deploy up to LIVENESS_SETTLE_TIMEOUT (1800s)

Source: Tamdoma/tamdoma-framework#608
URL: https://github.com/Tamdoma/tamdoma-framework/issues/608

Origin repo: MDConsultingNY/ankle-and-foot-surgery-llc

Unverified intake.

## Observation

On network `ankle-foot-elk-grove-il-2026-11` (2026-11-11), the domains were registered at about 14:05-14:17, and `network-deploy` started right after. Site-1 (`elkgrovefootnotes.com`) sat in `deploying` while the local system resolver kept answering NXDOMAIN. Google DNS-over-HTTPS already returned the Cloudflare A records, and `curl --resolve` to that IP returned HTTP 200. The deploy moved on only after the operator side ran `resolvectl flush-caches`, and the remaining sites passed while the cache was flushed every 60 s. After the run, `elkgrovevillagepodiatristreview.com` and `arlingtonheightspodiatryreviews.com` still failed through the local resolver while public DNS answered and every URL returned 200.

The same pattern appears in other networks' logs:
- `annarbor-medspa-2026-q4` deploy r2 (2026-11-07) halted `LIVENESS_SETTLE_TIMEOUT` (1800 s) on sites 1 and 4-10.
- The `dermmavenmd-madera-ca-2026-11` site-1 purchase (2026-11-10) recorded a system resolver returning cached NXDOMAIN, re-verified through Cloudflare and Google DoH.
- In this network's purchase run, Cloudflare DoH and the system resolver returned NXDOMAIN for 15 minutes on site-1 while Google DoH already had the nameservers.

## Location

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` lines 30-43: the settle loop calls `transport.lookup(domain)` until it resolves or `liveness_settle_timeout_sec` (default 1800) passes
- `.claude/skills/_shared/libraries/cf-transport/transport.ts` line 22: `lookup: (hostname) => dnsLookup(hostname, { all: true })` from `node:dns/promises` (the OS resolver and its cache)

## Reproduction

1. Buy a new domain through `per-site-domain-purchase` on a machine with a caching stub resolver (systemd-resolved here). Any lookup of the name before its records exist caches a negative answer.
2. Run `network-deploy` soon after.
3. The settle loop keeps getting NXDOMAIN from the cache while public resolvers already answer. The site stalls or halts `LIVENESS_SETTLE_TIMEOUT`.

Seen on 3 of the last 4 launched networks.

## Expected behavior

Liveness decides from authoritative or public DNS data, so a stale local negative cache cannot stall or fail a deploy of a site that is already serving.

## Urgency

Medium. It can add up to 30 minutes per site or halt the deploy. Workaround: flush the local resolver cache (`resolvectl flush-caches`) while the deploy runs, or wait out the negative-cache TTL.

## Suspected cause

Agent view: the settle check uses `dns.lookup` (getaddrinfo), which goes through the OS stub resolver and its negative cache. A freshly registered zone is often looked up before its records exist (purchase verification, earlier probes), so an NXDOMAIN gets cached for the SOA negative TTL. The purchase lane already re-checks through DoH in its logs, but the deploy liveness path does not.

Files read: `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts`, `.claude/skills/_shared/libraries/cf-transport/transport.ts`.

Not inspected: whether the URL smoke `fetch` that follows liveness hits the same cache (it passed here once the cache was flushed).

Related reports:
- Tamdoma/tamdoma-framework#19 (closed): the go-live readiness gate in `dev-cf-workers-deploy` resolved through the local system resolver, the same mechanism in a different skill.
- Searched Tamdoma/tamdoma-framework, all states, queries "NXDOMAIN", "liveness resolver", "DNS cache", limit 4.

## Agent findings

Opening map 2026-11-12 at HEAD aeb0b7f825 (slots/map-{A,B,C,D}.md): both reports hold. #588: every reconcile halt keeps the pending holder, so it repeats on every rerun; `redeploy-reconcile.test.ts` encodes the DIST_CHANGED dead end. #608: wider than reported, the liveness GET and every URL-smoke fetch also resolve through the OS stub, so fixing only the settle lookup moves the stall; the purchase lane has no DoH in code; DoH copies exist in `dev-cf-workers-deploy` `domain-readiness.ts` and `dev-build-emdash` `verify-go-live.ts`. No consumer artifact of either run is on this machine.
