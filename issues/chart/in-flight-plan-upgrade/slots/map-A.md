# Map A: in-flight-plan-upgrade

Written 2026-11-11 by the door before reading B's map. Evidence marked (A) was read by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked.

## What the code does today

- M1 (A) The plan run writes seven files per site: persona.json, persona-log.json, sitemap.json, schema.json, link-plan.json, dilutors.json, slot-plan.json (`network-plan.ts` `planSites`, staged list at :1230-1238, renamed into place at :1255-1263).
- M2 (A) `checkDrift` compares those files with the site's deployed snapshot, and only then. The call is guarded by `state.snapshot !== null` (`network-plan.ts:1243-1245`). A file the snapshot does not hold is skipped (:334). A site that was never deployed has no snapshot, so nothing is drift-locked for it.
- M3 (A) The snapshot is the deployed revision (`lib/deployed-snapshot.ts` `currentSnapshot`, `publishSnapshot`). "Deployed" is per site: a completed `09-deploy` log entry or a snapshot (`lib/deployed-set.ts:1-26`, agent).
- M4 (A) With no update cycle, a plan rerun covers every config site (`lib/update-cycle.ts` `affectedSites`). With cycles, only the sites open in the last cycle.
- M5 (A) With no update cycle, a changed config halts `CONFIG_HASH_MISMATCH` (`network-plan.ts:560-568`). The draw seed is the ledger's recorded config hash (`site-draws.ts` `drawSeedHash`, :601-607).
- M6 (agent) A plan rerun with no cycle re-derives link-plan.json and dilutors.json and replaces them when they differ (`network-plan.ts:1131-1161`, leaf `recorded-pair-rederive`, merged 2026-11-08).
- M7 (agent) No step rewrites a recorded plan file from an old shape to a new one. The only in-place rewrite found is the variant assignment record 1.0.0 to 1.1.0 during render (`variant-assignment.ts:281-298`).
- M8 (agent) Shape markers exist on the ledger (`_schema_version` 0.3.0 or 0.4.0, a change in place halts `LEDGER_VERSION_CHANGED`, `satellite-ledger.ts:256-258`), the variant assignment, the link plan (0.2.0) and dilutors. None found on sitemap, schema, slot plan or persona files (low confidence).
- M9 (agent) Site states in the ledger: planned, building, built, audited, awaiting_approval, approved, domain_ready, deploying, live, handed_off, halted, tearing_down, archived, aborted (`schemas/ledger.schema.json:255-273`). Sites in one network can be in different states. No code derives the network's `live` from its sites.

## Main finding

The intake says recorded plan values are locked by `PLAN_DRIFT`. That holds for deployed sites only (M2). The operator's scope rules deployed sites out. For a site that was never deployed, rerunning the plan already rewrites its whole recorded plan with today's planner (M1, M4). So the "upgrade step" the working statement asks for already exists for the networks in scope: it is the plan rerun.

What is missing is narrower than the working statement:

- G1 A never-deployed network cannot be replanned after its config is edited (M5). Open report #583 states this.
- G2 A value baked into a plan file does not follow a later change. Open report #592: a planned site's domain is changed and old hosts stay in schema.json (agent).
- G3 Nothing states what was built from the old plan and is stale after a rerun (content, links, design, rendered pages). Not checked: whether later phases compare the plan's hashes.
- G4 Tools that redraw from today's rules disagree with the record. This was the shape of #523, #524, #546 and #574 below.

## The six delivered issues

All from briefs read by a fact agent (agent). No brief states the deploy status of the network it failed on.

| Issue | Failure | Fix landed | Shape |
|---|---|---|---|
| #523, #524 | pool and fit tools redrew with today's rules on a network planned before #462 and halted | tools read the recorded sitemap pages (`dilutor-fit.ts`, `build-pools.ts`) | reader redraws instead of reading the record |
| #546 | the package check ran today's renderer rules on a site pinned to 1.12.0 | check runs the pinned version (`check-site-design.ts`) | checker uses today's rules on a pinned site |
| #543 | dilutor rebalance had no candidates on 13 pairs | one refresh idea per page group, ledger still accepts ideas without `slugs` | missing capability, plus one new tolerated old shape |
| #547 | networks planned before #504 render a bad home title | new renderer version, built sites admitted to upgrade | fix at the consumer because the record cannot change |
| #574 | providers changed on a planned network, the fit bound the old sitemap and the halt never cleared | a no-cycle replan binds the pages it will emit and re-derives the pair | replan route was incomplete |

- An upgrade step that rewrites the record would have helped #547 only, and only for sites not yet deployed.
- #523, #524, #546 and #574 are one class: a tool recomputes from today's rules where it should read the record, or the replan route has a hole. A record rewrite does not remove that class.
- #543 does not fit the working statement.

## Forks

- K1 What the upgrade is.
  - a. The plan rerun is the upgrade. The chart closes the holes in it (G1, G2) and states what a rerun makes stale (G3). No new migration code.
  - b. A new step that transforms each recorded file from old shape to current shape. Adds one transform per shape change, forever. That is the pile this session wants to drain.
  - c. Record only. The class stays.
  - A leans a. It could invite: reruns that silently discard paid content. G3 must be answered first.
- K2 Where "live" starts.
  - a. Per site, at the deployed snapshot. This is the line `checkDrift` already uses, so no new rule. In a partly deployed network the undeployed sites stay upgradable.
  - b. Per network: one deployed site freezes the whole network.
  - c. Earlier, at approval, so an approved site is never replanned.
  - A leans a.
- K3 What a rerun does to work already built from the old plan.
  - a. The rerun reports which sites and pages changed, and later phases redo only those.
  - b. Any change resets the site to planned and everything after is redone.
  - c. The operator decides each time from a printed difference.
  - Depends on G3 evidence. Content is paid work, so this sets the cost of every upgrade.
- K4 Config edits before first deploy (G1).
  - a. Allow them: the rerun accepts a changed config for never-deployed sites and records the new hash.
  - b. Allow only named safe fields.
  - c. Keep the halt.
  - Report #583 would be delivered by a or b.
- K5 Old shapes readers accept today (ledger 0.3.0, persona 1.0.0, 0.2.0 anchor summaries, ideas without `slugs`).
  - Live networks keep their old shapes and are still read by update runs. So these branches cannot be deleted under the operator's scope. The working statement's "instead of each reader tolerating each old shape" cannot be delivered. This is a finding to show, with one choice: accept that, or reopen the live-network scope (the operator already answered 2b, so A does not re-ask it).
- K6 The 45 frozen renderer folders. Pins belong to built and live sites. Decided in satellite-version-pins and satellite-update-loop (agent). A proposes off route.

## Practitioner questions

- Which real networks are in flight right now, and in which state is each site?
- After a rerun, what proves the content on disk still matches the plan?
- Is a replan allowed after content is written, or only before?
- Who runs the rerun: the operator by a command, or the walk when it sees a newer planner?
- What stops a rerun from drawing new personas or slugs for sites that already bought domains?

## Pitfalls over the lifetime

- P1 A rerun changes slugs or titles that written content, link plans and purchased domains were built from. Removed by K3's answer and by a done-criterion that a rerun on unchanged inputs changes no byte.
- P2 A rerun touches a deployed site. Removed by keeping the snapshot guard as the only line (K2a) and a done-criterion that a deployed site's files are byte-identical after any rerun.
- P3 Allowing config edits lets identity or domain drift in. `PLAN_UPDATE_INPUT_REFUSED` already refuses persona, binding and domain drift on update runs (agent). K4 must say which of these apply before first deploy.
- P4 Seeds #583 and #592 are open reports in this repo. Scoping this chart to G1 and G2 makes them full or partial matches, shown to the operator before import.
- P5 The lesson of 2026-10-29 says "fix at the consumer". If the rerun becomes the supported route for undeployed sites, that lesson narrows to deployed sites.

## Split A would propose

- One chart, at most three independent outcomes: replan after a config edit (G1), baked values follow a domain change (G2), a rerun names what it made stale (G3). None needs another to land first, pending K3.
- Off route: transforms for live networks, renderer folders, deleting old-shape branches.

## Is the working statement right

No, as written. The lock it blames does not apply to the networks in scope, and the code it would let the framework delete must stay for live networks. The smaller change, closing the holes in the plan rerun, removes the part of the class that the operator's scope allows.

## Related seeds

- #583 (agent): planned, never-deployed network cannot be replanned onto a fitted draw. Class G1. Belongs here.
- #592 (agent): planned domain change leaves old hosts in schema.json. Class G2. Belongs here.
- #602 (agent): Cloudflare tokens checked late. Not this class.

## Earlier charts

- satellite-plan-fit: "frozen networks are not rewritten" (CHART.md:18, agent). Agrees with the operator's scope.
- site-package-check: no auto-repin (CHART.md:12, agent). Binds K6.
- recorded-plan-fit, link-plan-drift: recorded-network maintenance binds the recorded sitemap, a no-cycle replan binds emitted pages. This chart builds on that and changes neither.
- Not read by A: the fork files of these charts.
