# Merged notes: scope fork

Merged 2026-11-11 from slots/scope-A.md and slots/scope-B.md. Tags name the slots that wrote the line. Both slots picked 1a, 2a, 3a independently.

## Q1 What the chart delivers

- 1a (A,B) One supported replan route before first deploy, on the existing plan run, with the missing cases proven first. Reason: a no-cycle plan rerun already rebuilds the plan (A,B). The open problem is applying it coherently to first-build state: repair cycles, changed domains, work already built (B). Cost: some content, fit, photo, design or review work may have to be repeated, and the pick does not authorize those paid sessions (B). The proof may shrink the chart to one or two small leaves (A).
- 1b (A,B) rejected. Most failures are changed values under an unchanged shape version, so a version marker cannot decide whether old bodies and choices still hold (B). One transform per future shape change repeats the growth this session drains (A). Live records stay old, so the branches that accept them stay (A,B).
- 1c (A,B) rejected. #592 is a demonstrated first-build defect inside the boundary (B). Signpost 7b charts every win found (A). Subclaims without evidence are closed, not filled with invented work (B).

Evidence:

- (B) better-than-training, measured 2026-11-11: free scratch probe on a copy of `test/fixture-network/homepage-chain/seed`, no init, no hosting call, no model call. Results: domain changed in the ledger, replan completes and the schema file keeps the old host. A never-deployed site with a `baseline: 'none'` cycle does not refresh a changed dilutor title, and the same site without the cycle does. A written home page is byte-identical after every replan. Limits: synthetic eligibility and synthetic cycle rows, no real swap opener, no writer, render or review run. Setup needed: pools rebuilt from recorded observations, the anchor mix set to all branded in the scratch copy because the two-site seed otherwise halts `ANCHOR_MIX_UNPLACEABLE`. Temp folders deleted.
- (A) better-than-training, read 2026-11-11: `network-plan.ts` `checkDrift` call guarded by the deployed snapshot, `runPlan` config hash halt, `planSites` staged list.
- (A) operator-named reports, read 2026-11-11: #583 says its network is paused before content-prep with no workaround. #592 says three sites were repaired by hand edits to schema.json. Both are unverified intake.

Pitfalls and what removes each:

- (A,B) A proof that calls fresh init reaches the hosting service. Removed by running only the plan route on a prepared copy.
- (B) A probe fails on setup before reaching the case. Removed by a passing baseline arm before each changed arm.
- (B) A replan discards intended repair choices. Removed by proving real pending and applied `baseline: 'none'` cycles and naming which decisions are kept. A kept choice is not a defect.
- (A,B) A replan succeeds while written work stays stale. Removed by proving the normal rework path, including pages whose slug did not change. Build hashes catch stale build inputs but do not rewrite prose.
- (B) A new phase is bypassed by blueprint re-entry. Removed by placing the operation at an entry the walk actually uses.

## Q2 Where live starts

- 2a (A,B) Whole network: once any site was deployed or a deploy attempt is unresolved, this route replans no site of that network. Reason: the blueprint deploys all sites in one phase, `network-deploy` (A,B). Draws, link capacity and fit evidence are network-wide (A,B). It is the plain reading of the operator's words (A,B). Cost: after an interrupted or partial deploy the remaining sites cannot use this route (A,B).
- (B) Detail: inside that phase `runNetworkDeploy` deploys sites one after another, so every first deploy has a short partly deployed interval, and a failed site leaves the state `NETWORK_INCOMPLETE` until retry. How often that happens is unknown, no production logs are in this repo.
- 2b (A,B) rejected for this chart: reach for a rare state at the price of fixed-peer rules. It can be added later without undoing 2a (A).
- 2c (A,B) rejected: approval is not serving, and a rework clears the approval so changed work is approved again.

Pitfalls and what removes each:

- (A,B) The site state field is not deployment history. Removed by reusing `deployedSiteIds` plus the pending deploy file. Invalid evidence stays an error, never "not deployed".
- (A,B) A deploy starts right after the check. Removed by a later fork on serialization. No shared whole-operation lock was verified (B).
- (B) "Deploy has started" must be defined from a recorded event before an activating call, not from phase entry alone.
- (B) A partly deployed fixture slips through. Removed by a done-criterion: whole-network refusal with unchanged bytes for every site, pending attempts and handed-off rows included.

## Q3 The open reports

- 3a (A,B) #592 joins this chart. #583 stays its own report. Reason: #592 is a stale value in a first-build plan and B's probe reproduced its mechanism. #583 is how the planner picks topics, which also affects brand new plans (A,B).
- (B) Wording of the link: a topic fix for #583 reaches new plans directly. Bringing it into an already planned, eligible network uses this route. "#583 depends on this route" overstates it.
- 3b (A,B) rejected: two outcomes with different proofs. 3c (A,B) rejected: the route would have no real failing case.
- (A) #583 is not on the session's chart list and blocks a real network today. Whether to add it is the operator's.
- (A) Both reports are open on GitHub and neither is in any leaf `sources` or chart intake (A, grep and `gh issue view`, 2026-11-11).

Pitfalls and what removes each:

- (B) A replan from the unchanged config repeats the old host. Removed by one domain authority for the route, decided in a later fork, without rehashing the config.
- (B) A broad host substitution changes citations or client identities. Removed by rewriting only site-owned URLs.
- (A,B) #592 is closed on a plan-file assertion while the rendered output still carries old hosts. Removed by a free local render in the leaf's proof and by matching the close to what is delivered.

## Questions neither option list asks, carried to later forks

- (B) Which predeploy repair decisions survive a replan?
- (A,B) May written copy be rewritten, and what proves current requirements reached pages whose slug did not change?
- (A) Is the config hash halt before first deploy part of this route?
- (B) Does a failed deploy attempt exclude the route forever, or only while unresolved?
- (B) Deploys done outside the recorded lane cannot be detected. The supported evidence boundary is stated, not promised.

## Where the slots differ

None on the picks. A's "#583 depends on this route" is replaced by B's narrower wording.
