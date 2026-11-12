# Design: predeploy-replan-route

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

### Address (forks/address.md), A's pick under autopilot

A's pick under autopilot, 2026-11-11 (not operator words). Mode entry: CHART.md `## Mode record`, 2026-11-11T13:32:45Z.

- Q1: 1a. One shared lookup decides a site's address: the ledger first, then the config with its override rule. Planner, preview and renderer use it. Reason: three lookups with three rules are the cause of #592, and one lookup removes the split (signpost 1a, remove a whole class of repeat failures first). Rejected: 1b (config alone, halts `CONFIG_HASH_MISMATCH` and breaks the config lock), 1c (planner left on config, plan and preview keep an address the site never uses).
- Q2: 2b. The renderer writes the site's current address into the framework-generated site-owned URLs of the structured-data graph at build. Reason: every other host in the built site is already bound at build, so the built page can no longer carry a stale host whatever steps came before, with no new check and no replan (signpost 3a, replace a fragile part with a simpler one, and signpost 1a). Rejected: 2a (through the plan, #592's own steps skip the replan and it would need a new blocking check), 2c (paths only, needs two stored shapes while live networks keep the old one).

Standing consultant dissent: none. B's three rebuttal points are accepted and bound above.

Binding from the chosen options: the avoidance mechanisms listed under Findings.

Drawing of the chosen options, as shown:

```text
1a + 2b
ledger address (config as fallback)
        |
   one lookup
   /         \
planner     renderer
(schema     (canonical, sitemap,
 file)       structured data)
```

Avoidance mechanisms of the recommended options, binding once taken:

- One shared lookup, ledger first, then `effectiveSiteDomain` with its override rule, used by planner, preview and renderer. It lives next to the existing domain helper.
- A populated but invalid ledger name is an error and never falls back to the config name.
- The existing update-run refusal `PLAN_UPDATE_INPUT_REFUSED` stays unchanged.
- Config bytes, config hash and persona seeds do not change, shown by the proof.
- The build binds only site-owned positions of the schema graph, ids and references together, never a host pattern. The own origin is identified from the graph's site-owned nodes.
- An unchanged address leaves every built byte as it was on the same renderer. No URL is re-serialized when no change is needed.
- The proof includes a client or provider value that shares the old origin and shows it unchanged.
- The fix ships as a new renderer release through the existing freeze and pin steps. The #592 close proof names the minimum fixed renderer and the existing adoption pin. No automatic re-pin, no edit to frozen bundles.
- No new blocking check. A leaf that wants a blocking own-host audit goes to the operator.
- Not covered and stated in the leaf: an absolute link to the site itself inside a written body.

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

- Scope Q1 (1a, a supported replan route on the existing plan run, no converter) and Q2 (2a, whole network): apply. Scope bindings: the proof runs only the plan route on a prepared copy, never fresh init, with a passing baseline arm first (criterion 1). "Was this network deployed" reuses `deployedSiteIds` plus the pending deploy file, invalid evidence is an error (criteria 6, 7, 9). The route refuses the whole network with every byte unchanged (criterion 6).
- Scope Q3 and the #592 close proof: excluded here. Owners: `site-address-lookup` and `renderer-address-binding`.
- Replan contract Q1 (1a, preview first), Q2 (2a) and Q3 (3b): apply. Bindings that land here: one shared calculation for preview and run, the preview writes nothing, the preview's contents and no dollar total, a configured name override stays binding, withdrawn links are an input to the fresh pick and a withdrawn top candidate never lands.
- Replan contract binding "the preview states the redo at the size each step really has": the content part is computed by `content-prep-forecast` and printed here.
- Replan contract bindings that land elsewhere. Owner `replan-walk`: the route's entry at the plan step declared in the blueprint, a missing input added to the existing finished-unit check, the whole-route proof that nothing keeps authority from a dropped record, and how many finished pages are redone when a page is added or dropped. This leaf's part of the last one is criterion 5: preview and run agree on the pages.
- Standing consultant points from the replan contract: every idea kind recorded before first deploy is dropped, not only link repairs, and whether such other ideas exist on any never-deployed network is unknown.
- Address Q1 (1a): the lookup is built by `site-address-lookup`. This leaf's shared calculation uses it for the names and addresses it shows. Address Q2 (2b): excluded here. Owner: `renderer-address-binding`.
- Edges Q1 (1a) and Q2 (2a): apply in full, with every avoidance mechanism listed. The three stated limits there are not built: no lock between a plan run and a deploy, no stop for a build made from half-written plan files, no recovery for a ledger lock left by a killed writer. Each would change what blocks and is the operator's to decide.
- No new file, marker, journal, lock or blocking check beyond the one refusal.

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- No auth, secret or outside call is involved. No model stage runs in any proof of this leaf.
- Every test is the proof of one done-criterion. New behavior (criteria 2 to 7) shows one deliberate break turning its test red. Criteria 8 and 9 keep existing behavior and are written here at charting as consequential negatives.
- The cheapest sufficient test is the planner's own entry on networks built in a temp project the way the existing planner tests build theirs (charting proof P13: that setup plans cleanly and replans byte-identically). The committed homepage-chain seed is not used for plan runs: it does not plan cleanly as committed.
- Early repair records are made by the repo's own code, never as hand-written ledger JSON: the opener `predeploy-dilutor-swap.ts` (charting proof P1 shows the records it makes), the cycle functions the planner tests already use (`openUpdateCycle`, `setIdeaOutcome`, `appendWithdrawal`) and the existing finalize step. The applied and the empty arm use a choice file as test input, as the existing finalize tests do (charting proofs P8 and P14). No real model-made choice was observed at charting, and none is needed, because the route drops cycles whole and never reads a choice.
- "Never fresh init" in the scope binding is read as: every arm under proof runs only the plan command on an already planned network. The one init inside the test's setup builds that network and is not an arm.
- The kill proof of criterion 10 injects the kill inside the test. That is test setup, not machinery.
- No leaf-built runner, pool or fixture factory.

## Leaf architecture

Owned surfaces:

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: `runPlan`, `planSites`, the route decision, the failure handler's reach, and the command's arguments.
- One shared calculation of the proposed state, used by the preview and by the run. Open for the plan: the module it lives in.
- The planner's link pick (`.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` and the dilutor selection it calls) for the withdrawn-link input.
- The planner skill's text (`.claude/skills/arch-plan-satellite-network/SKILL.md` and its subroutine files) for the preview, the route and the recovery step.
- The planner's own tests under `.claude/skills/arch-plan-satellite-network/test/`.

Literal interfaces:

- Live test: `deployedSiteIds(networkId, config, ledger)` from `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` returns any site (a completed `09-deploy` phase entry or a current snapshot), or the file `<site>/09-deploy/deploy_pending.json` exists for any configured site. The path constant is `DEPLOY_PENDING_PATH` in `.claude/skills/dev-cf-pages-deploy/scripts/libraries/paths.ts`. A present record is enough. Its contents are not validated. A completed deploy entry establishes live without reading that site's snapshot, as `deployedSiteIds` already does. No validation sweep over snapshots is added.
- Content redo: the read-only answer delivered by `content-prep-forecast`.
- Early records: `update_cycles` of the ledger. A predeploy repair cycle has sites with `state: open`, `baseline: none` and ideas such as `dilutor_refresh` with `outcome.status` `pending` or `applied`.
- Withdrawn links: the top-level ledger list `withdrawn_dilutors`, type `WithdrawnDilutor` (`url`, `withdrawn_at`, `cycle_id`), written only by `appendWithdrawal`. Its `cycle_id` can be null. The URL is read from this list, never by joining to a cycle.
- One new refusal code for a live network with no cycle history or with an unfinished deploy. Open for the plan: its name.
- The preview is an argument or subcommand of the planner's own command, which today takes only `--config`, `--control-root`, `--artifact-root` and `--now`. Open for the plan: its spelling.
- Test network: built in a temp project the way the planner's existing tests build one (charting proof P13).

Order inside a not-live run (decision): the full proposed result is calculated first, with the network tree and the ledger untouched. Then the cycle drop is committed to the ledger, before any code that re-reads ideas from the ledger. Then the per-site plan files are renamed into place as today, and the phase entry is appended.

How the proposed result is calculated without touching the network (decision): the planner already stages each site's files as `.plan-tmp` files and renames them. The shared calculation is that staging step, pointed at a scratch directory outside the network tree. The preview stages there, compares with the recorded files, prints, and removes the scratch directory. The run stages the same way and then commits. No producer rule is copied. "The preview writes nothing" is read as: every file of the network and the ledger keep their bytes and no file is left anywhere. Open for the plan: `generatePersona` in `arch-define-entity/scripts/generate-persona.ts` writes its persona and log files as it builds them, to paths the planner passes in. Confirm every producer can write to the scratch location. If one cannot, the smallest extraction that lets its existing writer and the preview share one construction is in this leaf's scope.

State this leaf changes, and who relies on it:

- `updateRun` in `planSites` is true today whenever the ledger holds any cycle. `runPlan` reads the cycles and computes the affected sites separately, through `affectedSites` in `lib/update-cycle.ts`, which returns only the open sites of the last cycle. Both places follow the route decision. Decision: the route is picked by the live test first. On a not-live network the cycles are dropped and every configured site is planned.
- `update_cycles` becomes empty on a not-live network. Readers: `effectiveIdeas` and `collectSwaps` in the planner (decision: they see no cycle after the drop), and in later steps `openCycleSite` and `resolveSiteIdeas` in `write-satellite-content/scripts/prepare-briefs.ts`, `resolveCycleSite` in `finalize-network.ts`, `resolveDilutorEntry` in `update-units.ts`, `verify-network.ts`, `discard-update.ts`, `dilutor-opener.ts` and `rebalance-dilutors.ts`. The proof that no later step keeps authority from a dropped record is owned by `replan-walk`.
- Saved choice files under `<site>/04-content/update-choices/<cycle>/<idea>.json` lose their cycle. Reader: `resolveDilutorEntry` in `update-units.ts`, by cycle and idea id. Open for the plan: delete them in the run or leave them unread. Either way the preview names them as dropped, and `replan-walk` proves none is read.
- `withdrawn_dilutors` becomes an input of the planner's link pick. Today the planner, `site-draws.ts` and `link-allocator.ts` do not read it. Decision: its URLs are removed from the candidates of every site before ranking. Its other readers (`rebalance-dilutors.ts`, `predeploy-dilutor-swap.ts`, `dilutor-opener.ts`, `verify-network.ts`) are unchanged.
- `CONFIG_HASH_MISMATCH` stops a run today only when the ledger holds no cycle. Decision: the fresh route keeps this refusal whether or not cycles were recorded, because the fresh route is the no-cycle path. A config edit before first deploy stays refused, as the earlier config lock requires.
- The catch in `runPlan` appends a `failed` phase entry through `appendPlanEntries` on any halt. Decision: the live refusal leaves no failed entry and no persona temp file. Open for the plan: raise it before that handler's reach or exempt it there.
- `PLAN_UPDATE_INPUT_REFUSED` and `PLAN_DRIFT` belong to the update path and stay unchanged. A not-live network no longer reaches them.
- The masked comparison `planPairEquals` keeps a recorded link-plan and dilutors pair when equal apart from time stamps. Unchanged. It is why criterion 10 compares by meaning.
- Content redo size in the preview. Decision: the pages to write again come from the read-only answer of `content-prep-forecast`, which content prep's own run also uses. The preview passes it the scratch location of the proposed plan files. No second copy of that rule. The other steps are stated at the size they have today: copy review per site, homepage design only when missing or on a named request, build for every site, rendered review prep for all sites, the variety review for the whole network. `replan-walk` may change what the design step redoes after a replan. If it does, it updates the preview's design line in the same change, and its own brief accepts that.
- Links that wait on a fresh fit check. Open for the plan: how the preview finds them from the existing fit helpers in `.claude/skills/_shared/scripts/site-draws.ts` (`recordedFitPreview`, `plannedFitSites`, `selectFitSites`). The preview separates known page and name changes from these links.

Exclusions and their owners:

- The blueprint entry at `network-plan`, the runbook text and the later-step proof: `replan-walk`.
- The lookup function: `site-address-lookup`. The renderer: `renderer-address-binding`.
- A converter per old plan shape, a plan version marker, a per-site replan inside a partly deployed network: ruled out by the operator's scope answer.
- Whether early repair on a never-deployed site should stop opening cycles (`predeploy-dilutor-swap.ts`): recorded in the chart for the operator, not changed here.
- The three stated limits of the edges fork: not built.

Dependencies: `site-address-lookup` (blocked-by), output consumed: the shared lookup function. `content-prep-forecast` (blocked-by), output consumed: the read-only answer to which pages content prep would emit and delete for a given set of plan files.

### Review corrections

Slot B reviewed the draft as an implementer (chart `slots/leaf-review-B.md`). Corrections made and agreed (A,B): the test network is the planner tests' own setup (F1), the content forecast has its own earlier leaf, `content-prep-forecast`, which this leaf and `replan-walk` consume (F7), two interface locations are corrected (F9), criterion 9 keeps the evidence short circuit (F10), and the empty-choice arm is named (F12).

Held difference on F8 (A): slot B reads "the preview writes nothing" as no temporary write at all, and asked for a pure producer extraction or a demonstrated interface. A decided that staging in a scratch directory outside the network, removed afterwards, meets the operator's decision, because the network and the ledger keep every byte and nothing is left behind. The open question above keeps the extraction in scope if a producer cannot write to the scratch location.
