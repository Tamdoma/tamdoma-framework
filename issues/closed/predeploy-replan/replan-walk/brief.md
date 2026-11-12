# Brief: replan-walk

## What

`network-plan` becomes a declared entry phase of the blueprint `satellite-network-v2`, so the operator can enter the walk at the plan step of an existing network. Today that entry is refused with `ENTRY_PHASE_NOT_DECLARED`, although the runbook describes it.

After a replan, the existing later steps redo the changed work, and this leaf proves it step by step: content prep lists as unfinished the pages whose inputs changed and deletes the files of dropped pages, pages with unchanged inputs stay finished where the existing check allows, no later step keeps authority from a dropped early record, and a build made before the replan cannot be deployed.

Where the proof finds an input that a later step does not track, that input is added to the step's existing finished-unit check. No second checker and no new change tracking.

The runbook describes the route in order: preview, start the replan at the plan step, then the walk.

Observable outcome: the operator enters at the plan step, and after the replan the walk writes again exactly what the plan change touched.

This leaf is blocked by `predeploy-replan-route`. It consumes that leaf's run (the fresh plan with early records dropped), its preview output and its refusal for a live network. Where this leaf changes what a later step redoes after a replan, it updates the preview's line for that step in the same change.

## Why

A replan that only rewrites plan files leaves written pages, saved designs and builds that came from the old plan. The operator decided that the existing steps redo what changed at their normal size, with no new tracking. That holds only if each step notices the change. Two points are unproven today: whether adding or dropping a page makes content prep redo more than the changed pages, and whether a saved choice, outcome or design made under a dropped record still counts.

## Done-criteria

1. Entering the walk at `network-plan` on an existing never-deployed network is accepted and the walk's state points at that phase. Entering at a phase that is not declared is still refused.
2. Entering at `network-plan` on a live network with no update cycle ends in the route's refusal. Every file of the network and the ledger keep their bytes.
3. On a copy whose pages are all finished, after a replan that changes one page's title, content prep lists that page as unfinished, and the pages it lists are the pages the route's preview listed for content.
4. After a replan that adds one page and drops one, content prep emits the added page and deletes the dropped page's files. The implementation report states how many other finished pages were emitted again, and that number equals the preview's.
5. After a replan of a network that held a pending choice, an applied choice, an empty choice (a saved choice with no replacement, recorded as rejected), a withdrawal alone and a sibling site with no idea: content prep emits no unit for a dropped idea, no saved choice file is applied by a later step, and a recorded outcome of a page whose inputs changed does not count as finished.
6. A saved homepage design made before the replan is not accepted as finished for a site whose name or page list the replan changed, and the preview states that design redo.
7. After a replan that changed an input of a site that the existing build freshness check hashes (for example the page schema), a build of that site made before the replan is refused by the deploy preflight, naming the changed input, until the site is built again. After a replan that changed no such input for a site, its earlier build is still accepted.
8. The runbook's rework section describes the route in order (preview, start at `network-plan`, the walk) and points to the planner skill's recovery text for an interrupted replan.
