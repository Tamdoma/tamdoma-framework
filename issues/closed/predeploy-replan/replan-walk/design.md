# Design: replan-walk

## Binding decisions, verbatim

Copied from chart `issues/chart/in-flight-plan-upgrade`. Each block is the fork's `## Taken` section as recorded. Where a `## Taken` section points at the avoidance mechanisms under its Findings, that list is copied below it.

### Scope (forks/scope.md), taken by the operator

Operator, 2026-11-11 (door pane t3k), verbatim: "1a | 2a | 3a |"

The round was shown twice. The operator asked for the simpler version ("elid") and answered that one. Both versions carried the same options.

- Q1: 1a. One supported way to replan a network before it first goes live, built on the existing plan run. A free test first shows which first-build cases fail today, and only those are fixed. The route states what must be redone after a replan. No converter. Foreclosed: 1b (converter per old shape with a plan version marker), 1c (close with no work).
- Q2: 2a. Whole network. Once any site of a network was deployed, or a deploy attempt is unresolved, this route replans no site of that network. Foreclosed: 2b (per site), 2c (approval as the cutoff). Adding per-site reach later needs this decision reopened by the operator.
- Q3: 3a. #592 becomes work of this chart. #583 stays its own report and is added to the end of the session's chart list as topic-theme-fit (signposts original, 2026-11-11). Foreclosed: 3b (#583 not charted this session), 3c (both here), 3d (neither).

Reason: none stated beyond the picks. They match both slots' recommendations.

Binding from the chosen options:

- The first leaf's proof runs only the plan route on a prepared copy, never fresh init, with a passing baseline arm before each changed arm.
- "Was this network deployed" reuses `deployedSiteIds` plus the pending deploy file. Invalid evidence is an error, never "not deployed".
- The route refuses the whole network, with every site's bytes unchanged, when any site was deployed or a deploy attempt is unresolved.
- #592 closes only on proof that covers the built page, not the plan file alone.

Drawings of the chosen options, as shown:

```text
1a
old plan
   |
run the plan step again
   |
new plan + "redo these
pages" list
```

```text
2a
[live] [site2] [site3]
nothing changes
```

### Replan contract (forks/replan-contract.md), taken by the operator

Operator, 2026-11-11 (door pane t3k), verbatim: "1a | 2a | 3b | From now on, do these on autopilot."

The first three picks answer this round. The last sentence switches the session to autopilot and is recorded in INTAKE.md and the mode record.

- Q1: 1a. A free preview first lists what the replan will change per site. The operator starts the replan after reading it. Then the existing steps run from the plan step: changed pages are written again, the others are kept where the existing check allows, and design, build and review run at the size they have today. No new change tracking. Foreclosed: 1b (no preview), 1c (discard everything after the plan), 1d (plan files only).
- Q2: 2a. A replan may change whatever today's planner picks from the same inputs and seed. Only what a fix or a changed input touches moves, and the preview shows it. A replan never changes or buys a domain. Foreclosed: 2b (name, persona and domain frozen), 2c (missing fields only).
- Q3: 3b. The plan is rebuilt in full. Withdrawn links stay out of the fresh pick. Every other early record of the network is dropped: chosen replacements, open choices and any other change idea recorded before first deploy. Replacements come from the normal pick. Foreclosed: 3a (put recorded choices back on top), 3c (leave as today).

Reason: none stated beyond the picks. They match the round's recommendations.

Binding from the chosen options:

- The preview and the real run share one calculation of the proposed state (early records dropped, withdrawn links skipped, the effective domain). The preview writes nothing.
- The preview states the redo at the size each step really has, names links that still wait on a fresh fit check, shows old and new names and addresses in plain text, names every early record that will be dropped, and gives no dollar total.
- The route's entry at the plan step is declared in the blueprint and proven. No bypass flag.
- A configured name override stays binding on the planner.
- A missing input found by the free proof is added to the existing finished-unit check. No second checker.
- Withdrawn links are an input to the fresh pick. The proof shows a withdrawn top candidate never lands.
- The whole-route proof runs with an open choice, an applied one, an empty one and a sibling site with none, and shows that no page, evidence, outcome, saved choice or package keeps authority from a dropped record.
- The proof covers a replan that adds a page and drops a page, to show how many finished pages are redone.

Standing consultant points carried into the leaves (B rebuttal R1, R2): whether adding or dropping a page redoes more than the changed pages is unproven, and whether any never-deployed network holds ideas other than link repairs is unknown.

Drawings of the chosen options, as shown:

```text
1a
preview: "site 2: 3 pages
changed, name same"
   |
you start the replan
   |
changed pages written
again, rest kept
```

```text
3b
new plan
 + broken links stay out
 + new replacements picked
 (old choices and other
  early notes dropped)
```

### Edges (forks/edges.md), A's pick under autopilot

A's pick under autopilot, 2026-11-11 (not operator words). Mode entry: CHART.md `## Mode record`, 2026-11-11T13:32:45Z.

- Q1: 1a. One "is this network live" test in the shared calculation. Not live: the full fresh plan. Live with cycle history: today's update path, unchanged. Live with no cycle history: refused before any write. Reason: the operator already decided that the route refuses a live network whole and leaves every byte unchanged (scope 2a and its binding), and today's no-cycle path rewrites a live plan with no check. One test closes that path and also guards the early-record drop (signpost: remove a whole class of repeat failures first). The refusal adds no block beyond the operator's decision (signpost: the operator decides every change to what blocks). Outcome prevented: a live network's plan is regenerated. Valid variation accepted: a never-deployed network, and every run on a live network that has cycle history. Rejected: 1b (blanket halt, breaks a pinned test and blocks more than the operator decided), 1c (no halt, keeps the unprotected rewrite).
- Q2: 2a. Recovery is running the replan again, judged by meaning. Reason: the rerun already repairs every interrupted state B could produce, so nothing new is built (signposts: a fragile part may be replaced by a simpler one, and removing over adding). Rejected: 2b (all or nothing, a journal and switch states for a state a rerun repairs, and it does not fix the leftover lock), 2c (a run marker, new state with its own leftover case and a new block that is the operator's to approve).

Standing consultant dissent: none. B's corrections are accepted and bound above.

Binding from the chosen options: the avoidance mechanisms listed under Findings.

Drawing of the chosen options, as shown:

```text
1a
plan run
   |
is the network live?
(a deployed site, or an unfinished deploy)
   |
   +-- no ----------------> full fresh plan
   +-- yes, has updates --> today's update path
   +-- yes, no updates ---> refused, nothing written

2a
replan killed halfway
   |
run it again --> same plan (a time stamp may differ)
   |
one exception: a leftover ledger lock
is removed by hand first
```

Avoidance mechanisms of the recommended options, binding once taken:

- "Live" is one test in the shared calculation the preview and the run use: any deployed site by `deployedSiteIds`, or any present pending deploy record.
- The fresh full plan runs only for a network that is not live. A live network with cycle history takes today's update path unchanged. A live network with no cycle history is refused.
- The same test gates the dropping of early records, so a live network's update history is never erased.
- The refusal sits before any mutation: before early records are dropped, before persona temp files, before the failure handler that appends a phase entry. The proof compares the whole network tree and the ledger bytes before and after.
- Evidence reads propagate errors. A completed deploy entry establishes live without reading the snapshot. A present pending record is enough to refuse. No new schema validation of snapshots or pending records.
- The refusal names the existing step that resolves a leftover pending record: the next network deploy run's reconciliation. Replan never deletes the record.
- An open repair cycle on a never-deployed sibling inside a live network stays an update run. The leaf proves it with a mixed-network test arm.
- The pinned closed-cycle test keeps passing.
- Recovery from an interrupted replan is running it again. The proof kills the run at each write boundary and compares the rerun with an uninterrupted run by meaning, with time stamps masked the way the existing pair comparison masks them. Exact bytes are not promised.
- The full proposed result is calculated read-only first. The early-record drop is committed before any code re-reads ideas from the ledger.
- The recovery text states: recover the interrupted plan first, then continue the walk. It names one exception: a lock left by a killed writer is removed by the operator after confirming no writer is active.
- No new file, marker, journal, lock or blocking check beyond the refusal the operator decided in scope 2a.

### Where each decision lands for this leaf

- Replan contract Q1 (1a): applies. "Then the existing steps run from the plan step: changed pages are written again, the others are kept where the existing check allows, and design, build and review run at the size they have today. No new change tracking."
- Replan contract bindings that land here: the route's entry at the plan step is declared in the blueprint and proven, no bypass flag (criteria 1 and 2). A missing input found by the proof is added to the existing finished-unit check, no second checker (criteria 5 and 6). The whole-route proof runs with an open choice, an applied one, an empty one and a sibling site with none, and shows that no page, evidence, outcome, saved choice or package keeps authority from a dropped record (criteria 5 and 6). The proof covers a replan that adds a page and drops a page, to show how many finished pages are redone (criterion 4).
- Standing consultant points from the replan contract apply here: whether adding or dropping a page redoes more than the changed pages is unproven, and criterion 4 measures it. Whether any never-deployed network holds ideas other than link repairs is unknown.
- Replan contract bindings that land elsewhere. Owner `predeploy-replan-route`: the preview, the shared calculation, the dropped records, the withdrawn links, the name override.
- Scope Q1 and Q2: the route and the whole-network refusal are built by `predeploy-replan-route`. This leaf shows the refusal through the walk entry (criterion 2). Scope Q3 and #592: excluded here. Owners: `site-address-lookup` and `renderer-address-binding`.
- Edges Q1 and Q2: built by `predeploy-replan-route`. This leaf carries the recovery pointer into the runbook (criterion 8) and builds none of the three stated limits.
- Address: excluded here. Owners: `site-address-lookup` and `renderer-address-binding`.
- Cut at the handoff review and stated here: the approval-side freshness refusal (`assertReviewedBuilds`) has no existing test and was not observed at charting, so no criterion promises it. Criterion 7 names the deploy preflight, which was observed. The proof stops where a model would write a page: no page is written again inside this leaf, and the first real rewrite happens when the operator uses the route.

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- No auth or secret is involved. No model or outside stage runs: every step under proof here is a script that decides what must be redone. The pages a model would write again are the proof's end point, so no recording is replayed for them and no fresh call is made. A fresh call would need a grant, and this leaf has none.
- The networks under test are built in temp projects the way each step's existing tests build theirs. The committed homepage-chain seed is not used for plan runs: it does not plan cleanly as committed.
- Every test is the proof of one done-criterion. Criteria 1, 5 and 6 are new or corrected behavior and show one deliberate break turning their test red. Criterion 4 reports a measured number. It sets no cap.
- The cheapest sufficient tests sit at the real boundary of each step: the walk's entry command, content prep's own command, the design step's admission, the deploy preflight. They run on temp copies set up the way the existing tests of each step set theirs up. That is temporary setup inside a test, not machinery.
- This is a chain: the route's plan output is consumed by content prep, finalize, design, build and deploy. Each consumer's proof runs in that consumer's own tests. No stage labelled real fakes its result. Hand-written negative inputs (a saved choice file, an old outcome) are allowed as test input.
- Where content prep or the design step misses an input, the fix goes into that step's existing check with a fail-first test in that step's own tests.

## Leaf architecture

Owned surfaces:

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`: the frontmatter `entry_phases` list (today `[content-review, network-photo-gate, network-homepage-design, network-build, review-prep]`), the `## Entry` section and the header comment that counts the entry phases.
- The entry-phase expectations that pin that list (the five-phase list in the satellite network's entry-phase test).
- `.claude/workspaces/seo/satellite-network/runbook.md`: the rework section.
- Only where the proof finds a missing input: the finished-unit check of content prep (`.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` and `.claude/skills/_shared/scripts/unit-outcomes.ts`) and the admission of a saved homepage design in the `design-satellite-homepage` scripts.
- The preview's line for a later step in the planner, only for a step whose redo this leaf changes.

Literal interfaces:

- Entry: `enter-blueprint.ts --at <phase>` or `/admin-select-blueprint`, described in the blueprint's `## Entry` section. The refusal `ENTRY_PHASE_NOT_DECLARED` is raised in `.claude/hooks/infrastructure/hook-state-checkpoint.ts`. The blueprint's phases in order: foundation-init, network-research, network-plan, content-prep, content-writing, content-finalize, content-review, content-verify, network-photo-gate, network-homepage-design, network-build, review-prep, network-rendered-review, network-review-verify, network-human-gate, per-site-domain-purchase, network-deploy. `network-human-gate` is the only checkpoint.
- Content prep: for a site with no open cycle the unit list is one unit per sitemap page (`unitFor`), the keep set is the sitemap's slugs, and `pruneSiteContent` deletes the bodies, pages, evidence and briefs of slugs outside it, except brief files whose name starts with `dilutor-choice-`. `unfinishedUnits` and `unitStatus` in `unit-outcomes.ts` decide what is finished. `requestIdFor` hashes the whole unit list.
- Deploy preflight: `assertRendererBuildFresh`, which uses `staleBuildInputs` in `.claude/skills/_shared/libraries/build-record.ts` over the recorded hashes of persona, sitemap, page schema, link plan, dilutors and content.

State this leaf changes, and who relies on it:

- `entry_phases` gains `network-plan`.
  - `hook-state-checkpoint.ts` and `.claude/hooks/validation/phase-actor.ts` read the list. Decision: no code change is expected there, only the declared list.
  - `validateEntryPhases` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` checks the list's shape and never names it.
  - Open for the plan: what an entry at `network-plan` requires of the two earlier phases' outputs, and what the walk state records for the later phases that had completed before the replan. They must run again in order after the entry. No bypass flag is added.
- Plan files changed by a replan, read by content prep.
  - The fields of a page brief that come from the plan are computed in one place since leaf `page-brief-construction`. A unit stays finished only while its recorded input matches its brief.
  - `requestIdFor` hashes the whole unit list, so adding or dropping a page can change the request and emit finished pages again. Criterion 4 measures this. Open for the plan: if more than the changed pages are emitted, whether that is the existing check working as designed (then the preview states it) or a missing input.
- Early records dropped by the route, read by later steps.
  - `openCycleSite` and `resolveSiteIdeas` in `prepare-briefs.ts`: with no cycle, no idea unit is emitted.
  - `resolveDilutorEntry` in `update-units.ts` and `resolveCycleSite` in `finalize-network.ts` read saved choice files by cycle and idea id. Decision: a choice file whose cycle was dropped is never applied.
  - Brief files named `dilutor-choice-*` survive pruning today. Open for the plan: whether a leftover one can be emitted or read after its cycle was dropped.
- A saved homepage design. It is redone today only when missing or on a named request. Open for the plan: which recorded input its admission compares. If the site's name or page list is not among them, that input is added to the existing admission check.
- A build made before the replan: `staleBuildInputs` compares bytes of the recorded inputs and the site URL, not the order of events. A replan that leaves a site's hashed inputs unchanged leaves its build valid. That includes a replan that changes only `01-persona/persona-log.json`, which the planner writes and `currentBuildInputHashes` does not hash. No change expected and no new change tracking. Criterion 7 proves both arms with a plan produced by the route.

Exclusions and their owners:

- The route, the preview, the refusal and the recovery text in the planner skill: `predeploy-replan-route`.
- The address lookup and the renderer: `site-address-lookup` and `renderer-address-binding`.
- The approval-side freshness refusal: not promised, see the cut above.
- Writing pages again with a model: not run in this leaf.
- A lock between a plan run and a deploy, a stop for builds made from half-written plan files: not built, the operator's to decide.

Dependencies: `predeploy-replan-route` (blocked-by). Outputs consumed: the fresh plan with early records dropped, the preview's content list and counts (computed by `content-prep-forecast`, which is on the base through the route's own dependency), and the refusal for a live network.

### Review corrections

Slot B reviewed the draft as an implementer (chart `slots/leaf-review-B.md`). Corrections made, all agreed (A,B): the content forecast is delivered by the earlier leaf `content-prep-forecast` and this leaf owns the preview's line for a step whose redo it changes (F7), criterion 7 is tied to an input the existing freshness check hashes and keeps an unchanged site's build valid (F11, narrowed again after the final-shape check, chart `slots/final-shape-B.md`), and the empty-choice arm is named (F12). No held disagreement.
