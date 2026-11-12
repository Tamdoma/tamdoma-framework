# Brief: predeploy-replan-route

## What

A plan run of a satellite network picks its route by one test: is this network live. Live means any site counts as deployed (`deployedSiteIds`) or any site holds an unfinished deploy record (`09-deploy/deploy_pending.json`).

- Not live: every configured site gets a full fresh plan, whether or not the ledger holds update cycles. Every update cycle recorded before first deploy is dropped with all its ideas and outcomes. The list of withdrawn links (`withdrawn_dilutors`) stays, and its URLs are kept out of the fresh link pick.
- Live with cycle history: today's update path, unchanged.
- Live with no cycle history: refused before anything is written.

A preview prints what the run would change, from the same calculation, and writes nothing. The operator reads it, then starts the run.

An interrupted run is recovered by running it again.

Observable outcome: a network that was planned but never deployed can be planned again after a fix, also when it holds early repair records, and the operator sees first what will change. A live network's plan is never regenerated.

This leaf is blocked by `site-address-lookup` and `content-prep-forecast`. It consumes the first leaf's lookup function, so the preview and the fresh plan state the address the site really uses. It consumes the second leaf's read-only answer to "which pages would content prep emit for these plan files", so the preview states the real content redo.

Not in this leaf: entering the walk at the plan step and the proof that the later steps redo the changed work (leaf `replan-walk`).

## Why

A fix made after a network was planned cannot reach that network today. One early repair record makes the planner treat the whole network as an update and plan only the sites of that repair. Without any cycle history the planner rewrites every site and checks no deploy evidence, so it would also regenerate the plan of a live network. The operator decided: a network still being built must be able to receive fixes, and a live network stays as it is.

## Done-criteria

1. Baseline, run first: on a planned, never-deployed test network with no early record and no changed input, the preview reports no change and the run leaves every plan file byte-identical.
2. On never-deployed test networks that hold early repair records made by the repo's own code (a withdrawal alone, a pending choice, a sibling site with an open entry and no idea, an applied choice and an empty choice, the last two recorded by the existing finalize step), the preview lists for every site: old and new name and address, pages added, dropped and changed, the size of the redo at each later step, the links that still wait on a fresh fit check, and every early record that will be dropped. It prints no dollar total. Every file of the network and the ledger keep their bytes.
3. The run then produces the state the preview listed. Every configured site has a fresh plan, the ledger holds no update cycle, `withdrawn_dilutors` is unchanged, and one completed `network-plan` entry is appended.
4. With a withdrawn URL that the fresh pick would rank first, no link plan and no dilutors file of any site holds that URL after the run.
5. After a pool change that adds one page and drops one, the preview and the run agree on the added and the dropped page.
6. Live with no cycle history: on a copy where one site has a completed `09-deploy` entry, the preview and the run both stop with one named refusal. Every file of the network and the ledger keep their bytes. No failed phase entry and no temp file is left.
7. Unfinished deploy: on a never-deployed copy where one site holds `09-deploy/deploy_pending.json`, the same refusal, and its text names the network deploy run's reconciliation as the step that clears the record. The record is still there afterwards.
8. Live with cycle history: a live network with an open repair cycle on a never-deployed sibling takes today's update path and keeps its cycle history. A live network whose last cycle is closed still gets only its phase entry, also when its plan inputs drifted.
9. Deploy evidence the route has to read and cannot (an invalid snapshot of a site that has no completed deploy entry) stops the run with the existing error. It is never read as "not live".
10. Killing the run at each write step and running it again gives the same plan as an uninterrupted run, compared with time stamps masked the way the existing link-plan comparison masks them. The planner skill's text says: finish an interrupted replan before continuing, and a ledger lock left by a killed writer is removed by the operator after confirming no writer is active.
11. A replan changes no domain. Every `sites[].domain` record of the ledger, the config bytes, the recorded `config_hash` and the persona seeds are the same before and after, and a configured name override still decides the name.
