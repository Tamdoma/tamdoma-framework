# Opening map, chart deploy-lane, slot A

Written before reading any peer map. Inspected 2026-11-12 at HEAD aeb0b7f825.

## 1. Verified at HEAD

- #588 true. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` `reconcilePendingSite`: `activated()` halts `DEPLOY_RECONCILE_DIST_CHANGED` when dist tree hash or build record hash differs from the pending attempt; `recordReconcileHalt` writes deploy_error.json and a failed phase log but never removes `09-deploy/deploy_pending.json`, so `run-network.ts` `runNetworkDeploy` reaches the same branch on every run. `resetPendingAttempt` is reached only on no active deployment, active = predecessor, or a first publication with no recorded version. `kit/quickref.md` lists the code with no remedy.
- Same dead end for `DEPLOY_RECONCILE_UNRELATED_VERSION` and `DEPLOY_RECONCILE_UNRESOLVED`: a halt keeps the pending holder, so each repeats forever. Commit 1a59be7c35 (#562 class) already chose "reset and redeploy" over adopting an unknown active version for the unrecorded first publication.
- #608 true. `subroutines/validation/liveness/index.ts` `checkLiveness` settles on `transport.lookup` = `dns.lookup(..., {all:true})` (`_shared/libraries/cf-transport/transport.ts`), the OS stub resolver and its negative cache. Not in the report: the following HTTP check uses `transport.fetch` (global fetch, also getaddrinfo), and `url-smoke` fetches through the same path, so a DoH-only settle moves the stall from settle (1800 s) to the fetch retry loop (60 x 30 s) and ends `LIVENESS_CHECK_FAILED`.
- Sibling: `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` already asks three public DoH resolvers (`createPublicAddressResolver`) and probes TLS and routes by connecting to the resolved address with SNI (`createTlsProbe`, `createRouteProbe`, node https with `host: address, servername: hostname`). The pages lane does neither.

## 2. Mechanisms

- #588: the pending record is an internal claim about an attempt; reconcile treats every mismatch between that claim and live Worker state other than two known shapes as a halt that keeps the claim. Live state (7a: outside fact wins) is never allowed to supersede it, so the run has no forward path.
- #608: "is the site live" is decided through the machine's own resolver at two points (settle and fetch). A negative answer cached before records existed (purchase checks, earlier probes) outlives the real records by the SOA negative TTL. Public resolvers can hold the same negative entry (#608 saw Cloudflare DoH lag Google by 15 min), so "public DNS" is not ground truth either; the authoritative answer is.

## 3. Material forks

F1 (#588) What does reconcile do when the live Worker is not exactly our finished attempt with unchanged dist?
- a (pick) One rule: finish only when the active version is the pending attempt and dist and record are unchanged; every other shape resets the pending record (prior_state, failed log, delete holder) and the normal loop redeploys the current dist over whatever is active. Removes DIST_CHANGED, UNRELATED_VERSION, UNRESOLVED halt codes. Matches the operator's working workaround (all 10 sites live) and #562's chosen direction. Risk: overwrites a version someone deployed by hand to a Worker this network owns; acceptable because the Worker name is network-owned and the ledger is the network's record.
- b Reset only on DIST_CHANGED; keep the other two halts and add a remedy line to quickref. Smaller diff, keeps two dead ends.
- c Adopt: finish the activated attempt with the old dist, then redeploy. Two deploys, marks stale content live in between.
- d Operator reset command. Adds a part and a human step for a case the run can decide.

F2 (#608) What decides that the domain resolves?
- a (pick) Authoritative-or-public DoH via one shared resolver in `_shared` (moved from domain-readiness), first positive answer from any of the resolvers wins; liveness and URL smoke then connect to that address with SNI, never through the OS resolver. Merges the sibling (3a).
- b Query the zone's assigned Cloudflare nameservers directly (authoritative, no public lag). Needs NS names (have `resolveNs`, also OS-cached) or the zone record; UDP 53 may be blocked.
- c Keep OS resolver, flush cache. Not portable, needs privileges.

F3 (#608) Does every HTTP check in the deploy (liveness fetch, URL smoke, post-deploy) bypass the OS resolver, or only liveness?
- a (pick) All of them through one pinned-address fetch in the transport, so no deploy check can read a stale local cache. Bun `fetch` has no lookup hook; node `https.request` with `host`+`servername` works (domain-readiness). Needs a probe on Bun.
- b Liveness only; smoke keeps global fetch. Leaves the second stall.

F4 Does `dev-cf-workers-deploy` readiness move onto the shared resolver in the same chart?
- a (pick) Yes, same leaf as the move: one DoH resolver list and parser, two consumers. b: leave the copy.

## 4. Practitioner questions and pitfalls

- Negative caching per RFC 2308: NXDOMAIN cached for min(SOA MINIMUM, SOA TTL); Cloudflare zones default SOA minimum 1800 s (better-than-training needed: read the zone SOA through DoH). Public resolvers cache the same negative answer, so the resolver list must accept the first positive.
- DoH outage or rate limit: three resolvers, any positive wins; all failing is an error naming each, not NXDOMAIN.
- Pinned connect must keep SNI and certificate verification against the hostname; never `rejectUnauthorized: false`.
- Reset after activation leaves the Worker serving the old attempt until the redeploy lands: fine, it was already serving.
- Reset must keep ledger transitions legal: prior_state must be in `DEPLOYABLE_STATES` or the normal loop skips the site (check `transitionSite` and the states list).
- Offline test seam: `Symbol.for('tamdoma.cloudflare.transport')` preload registers `lookup`; a new resolver member needs a seam entry or the offline suite breaks.

## 5. Proposed split

- L1 reconcile-forward: pending record never survives a reconcile that cannot finish; reset covers every non-finishable shape; dead halt codes and quickref lines go. Proof: deploy-core tests over wrangler recordings (test/ uses wrangler-4.54.0 recordings).
- L2 public-liveness: shared DoH resolver plus pinned-address fetch in `_shared/cf-transport`; liveness settle, liveness fetch and URL smoke use it; domain-readiness uses the shared resolver. Independent of L1.

## 6. Outside operations and proofs

- DoH JSON GET to cloudflare-dns.com, dns.google, dns.quad9.net for A/AAAA: free read on a live domain and an unregistered name (Status 3).
- Pinned HTTPS GET to a resolved Cloudflare address with SNI under Bun: free read on a live satellite domain.
- wrangler `deployments status` and `versions view` replies for the activated-with-tag shape: from existing recordings in `dev-cf-pages-deploy/test/` or consumer `09-deploy/` records; no live wrangler call (N7 stays unused).

## 7. Redundant

- Three reconcile halt codes and their quickref lines (F1a).
- `transport.lookup` (OS) and `resolveNs` callers, if none remain after L2.
- The DoH resolver list and parser copy in domain-readiness (moved, not duplicated).
