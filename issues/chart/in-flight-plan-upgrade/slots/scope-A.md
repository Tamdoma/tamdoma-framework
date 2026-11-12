# Scope notes A

Written 2026-11-11 before reading B's notes. A has read B's map.

## Q1 What the chart delivers

Pick: 1a. One supported replan route before first deploy, built on the existing plan run, starting with a free proof.

- Reason: the plan rerun already rebuilds all seven plan files of a never-deployed site (`network-plan.ts` `planSites`, staged list and rename loop, read by A). The drift lock does not run without a deployed snapshot (`network-plan.ts:1243-1245`, read by A). The missing parts are holes in that route, not a missing converter.
- Reason: two real networks are waiting on such a route. dream-spine-aurora-co-2026-11 is paused before content-prep (#583, "There is no operator-side workaround"). younger-you-sacramento-2026-11 was repaired by hand edits to schema.json (#592).
- Cost: the proof may show that today's route already works for most cases, and the chart shrinks to one or two small leaves. That is a fine result.
- Cost: content written before a replan is paid work. The route must say what is redone. That is the next fork.

Rejected 1b: a converter per shape adds one transform for every future shape change, plus version dispatch. It repeats the growth this session wants to drain. It also cannot delete the old-shape branches, because live networks keep their records.

Rejected 1c: signpost 7b charts every win found, and two networks hit this class last week. Closing leaves both reports without a route.

Evidence (better-than-training, read 2026-11-11): `network-plan.ts` `checkDrift`, `runPlan`, `planSites`. `lib/update-cycle.ts` `affectedSites`. Seeds #583 and #592 (unverified intake, reporter claims). Closed leaf briefs of #523, #524, #543, #546, #547, #574 (fact agent, not rechecked).

Pitfalls:

- The proof runs fresh init and calls the hosting service. Removed by copying an already initialized fixture network into a temp folder and running only the plan route.
- The proof passes on the fixture and fails on a real network shape (a `baseline: 'none'` cycle). Removed by building that state in the copy before the rerun.

## Q2 Where live starts

Pick: 2a, whole network.

- Reason: the blueprint deploys every site of a network in one phase, `network-deploy`, after one human gate (`blueprints/satellite-network-v2.md`, Workflow line, read by A). A partly deployed network is an interrupted deploy, not a normal state. So 2a gives up little.
- Reason: pools, name and slug uniqueness and anchor quotas are network-wide. Replanning some sites next to frozen ones needs the reservation logic of update runs. 2a needs none of it.
- Reason: it is the plain reading of the operator's words "a live network".
- Cost: after a deploy that failed halfway, the undeployed sites cannot receive plan fixes by this route. They go through the existing update lanes.

Rejected 2b: more reach for a rare state, and it needs deployed siblings handled as read-only reservations. It can be added later without undoing 2a.

Rejected 2c: an approved network that has not deployed still receives no fix, which the operator's answer 2b of the split round ruled against ("a network still being built must be able to receive fixes"). A replan after approval must clear the approval, which the existing rework entry already does (B's map R06, not rechecked by A).

Evidence (better-than-training): blueprint phase list. `lib/deployed-set.ts` `deployedSiteIds` (fact agent). B's map F12 on pending deploys (not rechecked by A).

Pitfalls:

- "Was this network ever deployed" read from the wrong field. Removed by using the existing test (a completed `09-deploy` entry or a snapshot) plus a pending deploy file, never cycle history or the network state field.
- A deploy starts right after the check. Removed by a done-criterion on the route, designed in a later fork.

## Q3 The two open reports

Pick: 3a. #592 joins. #583 stays its own report.

- #592 is this chart's class exactly: a value changed after planning, the plan file kept the old one, and no check caught it. It gives the chart a real failing case. Earlier report #518 was the same failure through another path, so it is a repeat.
- #583's core is how the planner picks topics: no theme input reaches the draw. That is a planner change with its own design questions (pool size per theme, sibling disjointness). This chart only delivers the route that lets the paused network be replanned once that fix exists. #583's "replan an already-planned network" wish is recorded here as a dependency.
- Cost of 3a: #583 needs its own chart. It is not on the session's list. The operator decides whether to add it.

Rejected 3b: it puts a planner selection redesign inside a route chart. Two outcomes with different proofs.

Rejected 3c: the chart would have no real failing case to prove against.

Evidence: both seed files, read whole by A 2026-11-11. Both say "Unverified intake". A did not reproduce either.

Pitfall: #592 is closed by this chart's leaf while part of it (a check that compares rendered hosts with the ledger domain) is not delivered. Removed by deciding in the domain fork whether the leaf adds that check or removes the second copy of the host, and matching the report's close to what is delivered.

## Questions the fork does not ask

- Should #583 be added to the session's chart list? It blocks a real network today.
- Is the config hash halt before first deploy (the reason #583 has no workaround) part of this route? A puts it in a later fork of this chart.
