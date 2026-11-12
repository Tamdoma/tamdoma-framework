# Merged map: in-flight-plan-upgrade

Merged 2026-11-11 from slots/map-A.md and slots/map-B.md. Tags name the slots that wrote the line. B's codes (F, C, U, R, O, Q, X, Z) point into map-B.md.

## Agreed

- (A,B) `PLAN_DRIFT` compares the planned files with a site's deployed snapshot and runs only when that snapshot exists (`network-plan.ts` `checkDrift`, call guarded by `state.snapshot !== null`). A never-deployed site has no such lock.
- (A,B) A plan rerun with no update cycle already rebuilds all seven plan files of every site with today's planner, and since #574 it also re-derives the link plan and dilutors pair. That rerun is the upgrade for the networks in scope.
- (A,B) No step converts a recorded plan file from an old shape to a new one, and no single plan version marker exists. Per-file version markers do not say which planner release produced the values (B F7).
- (A,B) Most of the six delivered issues do not show a need for plan conversion. #543 and #546 do not fit at all. #523 and #524 were fixed by making maintenance read the recorded pages. #547 lives in the renderer and the templates. Only #574 is a replan case, and its fix is already a rebuild inside the normal plan run.
- (A,B) The branches that accept old shapes cannot be deleted while live networks keep their old records (B C01 to C15, X01 to X10). The working statement's "instead of each reader tolerating each old shape" cannot be delivered inside the operator's scope.
- (A,B) The 45 frozen renderer folders (41,511,158 bytes, B F13) are a separate contract: a pin selects executable behavior, not a data shape. Off route. Earlier decisions hold (satellite-version-pins, site-package-check "no auto-repin").
- (A,B) #592 (a planned site's domain is changed, old hosts stay in schema.json) is a real case of this chart's class. #602 is not.
- (A,B) The 2026-10-29 lesson describes update snapshots, not every saved plan. It narrows if a first-build route is delivered.

## Added by one slot

- (B) F3: a site can be never-deployed and still have update cycles. Predeploy repair opens a cycle with `baseline: 'none'` (`dilutor-opener.ts` `recordSwapIdeas`, runbook Commands). `planSites` treats any cycle history as an update run, and `affectedSites` then covers only open cycle sites. So the no-cycle rerun is narrower than "never deployed". Not checked by A.
- (B) F11: the existing "was deployed" test is `deployed-set.ts` `deployedSiteIds`: a completed `09-deploy` entry or a snapshot. Cycle history is the wrong test.
- (B) F12, R11, R12: a deploy writes `deploy_pending.json` before activation and finishes its records after. An activated site can exist without completed local evidence. A rewrite must refuse a pending deploy and must not race a deploy that starts after its check.
- (B) F5, R14: the seven files are renamed one after another. An I/O failure halfway leaves a mixed plan. Validation failures are safe, I/O failures are not.
- (B) R07, R08: prep and build hash their inputs and detect work tied to old bytes. They do not prove that prose on an unchanged path was rewritten after its subject, identity or links changed. A replan plus build does not rewrite content.
- (B) R09: a plan rerun is local computation. Fit, facts, page writing, display copy, template rebind and review can be paid. The ledger's phase entry has no cost field.
- (B) Fresh init can call the hosting service. It is not a free replan probe.
- (A) G1: with no cycle, a changed config halts `CONFIG_HASH_MISMATCH` (`network-plan.ts:560-568`). B names the same rule as G02 and keeps it: it prevents a changed config from silently changing identity and draws.
- (A) Seeds #583 and #592 are open reports in this repo, so scoping to them needs the operator's confirmation before import.

## Where the slots differ

- D-live. Where "live" starts. A leaned per site at the deployed snapshot, so never-deployed sites of a partly deployed network stay upgradable. B picks the whole network: any deployment history or pending activation excludes the network, because pools, uniqueness, anchor quotas and fit evidence are network-wide (B O3 against O4). Both say the operator's words "a live network" need the operator's reading.
- D-583. A filed #583 under "cannot replan after a config edit". B reads it as a planner selection problem (no theme input to topic selection) that a replan route does not solve, with only its "replan the planned network" wish touching this chart.
- D-first. B wants a proof first: a real old first-build fixture (a `baseline: 'none'` cycle, rendered but not deployed work, a partly live network, a pending deploy) run through today's replan, before any design. A proposed three outcomes directly (config edit, baked values, stale report). A adopts B's order: the proof decides which outcomes exist.

## Forks

1. Scope: what the chart delivers now (replan route, converter, or close), where live starts, and which open reports join. Reshapes everything below.
2. What a replan does to work already built from the old plan: redo only changed units, restart everything after the plan, or leave it to the operator (A K3, B Q5). Sets the cost of every upgrade.
3. May a fix change chosen values (names, slugs, titles, links) or only add fields (B Q3).
4. Domain authority: config, ledger, or host bound once at render (B Q4, #592).
5. When the replan runs: an explicit operator command or automatically on entry (B Q6).
6. Predeploy cycles: keep and reapply their recorded decisions or discard them (B Q7, F3).
7. Config edits before first deploy: allow, allow named fields, or keep the halt (A K4, B G02).
8. Serialization with deploy and recovery from a half-written plan (B R12, R14).

## Practitioner questions

- (B) Which never-deployed fixture fails on HEAD after the documented research, replan and rework path?
- (A,B) Is paid content disposable, or must specific copy, design and photo choices survive a replan? What budget per unit?
- (B) Is a missing deploy record proof of never deployed? It is not. How are damaged or hand-deployed networks handled?
- (A) Which real networks are in flight now, and in which state is each site? No production network data exists in this repo (B F14).
- (A) What stops a replan from drawing new names or slugs for sites that already bought domains?

## Split

- (B, adopted by A) A1 prove the boundary and the missing case on a fixture. A2 extend the existing replan for eligible first-build state. A3 bind changed plan requirements to the existing rework lanes. A4 retire only branches A2 and A3 make unreachable, which may be none.
- (A,B) Off route: converters for live networks, renderer folder cleanup, fair-share and grouping changes, secret setup (#602).
