# Fork notes A: shortage and recording

Slot A, 2026-11-11. Written before reading slots/shortage-and-recording-B.md. All three questions are the operator's. These notes give A's recommendation only.

## Q1 A site is still short after the themed search

Pick 1a, refuse.

- Reason: the refusal already exists. `build-pools.ts` `parityGate` runs the shared prospective draw over the candidate pool and halts `POOL_DRAWS_FAILED` when any site cannot fill its counts (lines 831 to 856). With ownership the same gate sees a smaller stock per site. No new code refuses. What changes is that a pool passing today can halt once each site may only use its own records.
- Outcome it prevents: a site planned with pages off its theme, or with fewer pages than its counts. Valid variation it accepts: any set of records the model judges on-theme that fills the counts, read as broadly as the model sees fit.
- Message today: `drawReport` prints `<site_id>: <code> need N have M` only when the failure carries need and have (lines 781 to 800). `PAGE_RECORD_GROUP_CAPACITY` carries site, page kind, need and have. `PAGE_RECORD_POOL_TOO_SMALL` carries site and page kind only. The QA codes carry only the niche (`generate-sitemap.ts` 436, 437, 452, 611, 612). So the line does not always name kind, need and have. The leaf makes the shortfall line name all four, because the themed top-up search reads it.
- Thin theme on a planned, never-deployed network: the config cannot be edited. Its ways out under 1a are a themed search that finds more sourced records, a broader reading of the theme by the model, or the operator starting the network again with a different config, which costs only a plan because nothing is deployed.
- The config already has a setting for this: `pool_exhaustion_strategy`, values `block_at_network_planning` (default), `halt`, `reuse_with_variance` (schema lines 721 to 729). No script reads it. The default the operator's configs already carry says block.
- Rejected 1b: it plans off-theme pages on purpose, the outcome #583 reports, and it needs a filler mark in the record and in the output. It invites filler becoming the normal answer to a thin search. Rejected 1c: page counts are seeded per site type with a minimum total (`data/page-mix-tables.json`: info 2 to 4 hubs and 7 to 12 articles, minimum total 10). Fewer pages reopens the count draw and its proofs, against signpost 3a.
- Pitfall: refusing before the themed search has run would stop a network that only needed one more search. Removed by B8 in forks/fit.md: the gate's shortfall goes to the new research step first, and the build halts only when the search and a second judgment still leave the site short.

## Q2 A network with no ownership record plans

Pick 2a, refuse.

- New refusals: (i) a fresh plan or a replan of a network that is not live, with no ownership bound to the current stock, halts and says research must run again. (ii) The pool build halts on a broken record: an id that does not exist, an unknown site, a missing site row, an id owned by two sites, or a record bound to other stock.
- Outcome (i) prevents: a new plan silently picked without the theme, which is #583 coming back unseen. Valid variation: a live network with no record plans its update pages as today.
- Outcome (ii) prevents: two sibling sites publishing the same topic, or a plan drawn from stock the record was not made for. Valid variation: any assignment, unowned records, any order, empty lists for sites without these page kinds.
- Mid-build today, research done, no plan yet: the plan step halts once and names the research step. One research run fixes it.
- Recorded plan, no deploy: its recorded plan stays as it is. The refusal fires only when a plan is computed fresh, at the operator's replan. Open point for the leaf design: a recorded plan is re-derived for the `PLAN_DRIFT` check, and that re-derivation must keep using the recorded plan's own inputs until the replan, or adding stock would read as drift.
- Rejected 2b: a warning nobody must act on is how the theme went unused in the first place (`persona_angle` and `target_keywords` are required and read by nothing).

## Q3 One paid recording

Pick 3a.

- A recorder exists. `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot` builds a throwaway consumer from HEAD, runs one real `claude -p` session of `arch-discover-providers` over the test network's recorded observations, and rewrites `.claude/workflow/scripts/fixtures/pilot-trials/snapshot` (203 files, recorded 2026-10-23). The session's instruction is built from the skill's declared `finalize` route (`lib/satellite-replay-consumer.ts` `researchFinalizeObjective`), so a new entry in that route runs with no driver edit. The skill is pinned to claude-opus-5-5 at medium effort. The dispatch watch is 30 minutes.
- Consequence for forks/fit.md B1: the new step is an entry of the `finalize` route placed before `finalize/build-pools-file`. That is "after the search, before the pool build" in the skill's own terms.
- Why the snapshot is recorded again anyway under 2a: the trial cases plan from that snapshot, and a snapshot with no ownership record would be refused.
- A fresh discovery search cannot be used on the test network: its client is fictional and a live search cannot rank it (`seedFixtureNetwork` comment). So the recording covers the judgment, not the themed search.
- Limit: the test network has one info site, one QA site, one review site and one partner site. A judgment there has no sibling to mix with, so it proves the step runs for real and writes a record the build accepts. It does not prove the model sorts topics between sibling sites, which is what #583 is about.
- For that, one more real session on a small three-theme network (three info sites, a pool whose records are planted per theme) with a function check: each site's planned topic pages come from its own planted theme. `runReplayPrefix` already takes a fixture root. The `trial --record-snapshot` arm does not pass it. The leaf adds the smallest arm that runs the prefix on a given fixture root and keeps the judgment file, without touching the snapshot.
- Bound proposed: 2 commands, at most 2 invocations each, one research session per invocation, 30 minutes each. No dollar figure is on record for a research session.
- Rejected 3b: the leaf would hand in a model step with no real run, and the session's proof rule does not allow a promised behaviour to go unproven.
- What nothing here proves: fit quality on the reported network, which is not on this machine.
