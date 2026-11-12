# Replan contract: what a replan keeps, changes and redoes

## Question

Q1. After a replan, what happens to pages, designs and builds already made from the old plan?

- 1a A free preview first lists what the replan will change: per site the pages added, dropped and changed, and any changed name or persona. Links that need a fresh fit check are named as still open. The operator starts the replan after reading it. Then the existing steps run from the plan step: pages whose instructions changed are written again and the others are kept where the existing check allows, and design, build and review run at the size they have today (per site or whole network). No new change tracking is built.
- 1b The same without the preview: the replan runs and changed work is redone straight away.
- 1c Everything after the plan is discarded and redone.
- 1d The replan changes plan files only. The operator decides by hand what to redo.

Q2. What may a replan change?

- 2a Whatever today's planner picks from the same inputs and the same seed. Names, pages and links change only where a planner fix or a changed input changes them, and the change list shows it.
- 2b Site identity (business name, persona, domain) is always kept from the old plan. The rest is rebuilt.
- 2c Only fields missing from the old plan are added. Existing values never change.

Q3. A never-deployed site can hold early link repairs: an outside link broke, it was withdrawn and a replacement was chosen, recorded in the ledger as an update cycle with `baseline: 'none'`. Today the plan run treats such a site as an update run and does not rebuild its plan in full. What should the route do?

- 3a Rebuild the plan in full and apply the recorded withdrawals and chosen replacements again on top. Needs new matching code and a stop for a choice that no longer fits.
- 3b Rebuild the plan in full. The list of withdrawn links is kept and the fresh pick skips them. Every other early record of the network is dropped: chosen replacements, pending choices and any other change idea recorded before first deploy. Replacements come from the normal pick.
- 3c Leave it as today and state the limit: a site with early repairs is not fully replanned.

Reshaped 2026-11-11 after the exchange. 1a first said "each step redoes only the units whose inputs changed" with a stop inside the walk. B showed that only page writing selects per unit, and A showed the list must come before the plan files are replaced, so 1a became a preview first with today's step sizes. 3b first said "keep only the list of withdrawn links". B's rebuttal R2 asked that the option say it drops every early idea, not only link repairs.

### Carries

- Scope fork, taken 2026-11-11 (forks/scope.md): 1a a supported replan route before first deploy on the existing plan run, proven first by a free test, fixing only what the test shows, stating what must be redone. 2a whole network: any deployed site or unresolved deploy attempt excludes the network. 3a #592 is work of this chart.
- Binding from scope: the proof runs only the plan route on a prepared copy with a passing baseline arm first. "Was deployed" reuses `deployedSiteIds` plus the pending deploy file. The refused network stays byte-identical. #592 closes on the built page.
- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. Cheap paid tests are allowed with approval per call. This repo only. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks.
- Needs: N1 paid proof budget USD 15 for the whole session, each paid call named to the operator first.
- Existing route: the runbook's `## Rework` section. Rework is blueprint entry at a phase, the walk runs forward from it and passes the human gate again. A provider or pool change first reruns the research finalize steps under `--pages plan`, then re-enters at `network-plan`.
- Earlier locks: configs stay byte-identical, hashes and seeds hold (satellite-config-evolution). A no-cycle replan binds the pages it will emit and re-derives the link plan pair (link-plan-drift). Predeploy repair opens `baseline: 'none'` cycles, repeat append, eligibility-bound swap (satellite-frozen-content-repair). One refresh idea per page group (dilutor-rebalance-fit).
- Related fork paths: forks/scope.md. Merged map: slots/map-merged.md.
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/replan-contract-A.md, slots/replan-contract-B.md, slots/replan-contract-merged.md, slots/replan-contract-rebuttal-B.md. A and B picked 1a and 2a independently. On Q3 A picked 3a and B picked 3b. A moved to 3b after re-reading B's code evidence.

Research, all tier better-than-training (inspected code at d41fd0ce3f and one free local probe, 2026-11-11):

- Q1. Content prep gives a site outside any cycle one unit and one brief per sitemap page (`prepare-briefs.ts:845-857`, A read). The brief holds title, links and persona, and a unit stays finished only while its recorded input revision matches the brief bytes (`unit-outcomes.ts` `inputRevisionFor`, `revisionsMatch`, `unfinishedUnits`, B and Explore). Dropped slugs are deleted (`pruneSiteContent`, `prepare-briefs.ts:919-927`, A read). Copy review has no per-page selection, homepage design is redone only when missing or on a named request, build renders every given site and writes a new build record, rendered review prep fingerprints all sites and its variety review is network-wide (B read). No before/after plan list exists, the phase log keeps one combined hash (B read). `network-human-gate` is the only checkpoint (blueprint line 115, A read). `network-plan` is not in the blueprint's `entry_phases` (line 11, A re-read), so the runbook's "re-enters at `network-plan`" is refused with `ENTRY_PHASE_NOT_DECLARED` (`hook-state-checkpoint.ts:935`). What it changed: 1a was reworded to a preview first with today's step sizes, and the undeclared entry became part of the route's cost.
- Q2. B's free probe on a prepared copy of the homepage-chain fixture reran the plan twice (same clock value, later clock value): all 14 plan files of two sites byte-identical, ledger changed by one phase entry. Limits: one cycle-free fixture, synthetic eligibility, all-branded anchor mix, no init, hosting or model call, temp deleted. A replanned site takes the name its recorded persona holds (`site-draws.ts:704-718`, A read). The link plan pair keeps recorded bytes when equal apart from stamps (`network-plan.ts:1090-1097`, A read). The planner reads the domain from config (`effectiveSiteDomain`), purchase reads the ledger and its approval rejects a changed name, mode or account (`purchase-approval.ts`, B and Explore). What it changed: nothing, it confirmed 2a costs no new code.
- Q3. `updateRun` is true when the ledger holds any cycle (`network-plan.ts:712`, A read) and `affectedSites` then returns only open sites of the last cycle (`update-cycle.ts:135-139`, Explore), so one early repair stops the replan of the whole network. `applyDilutorSwaps` skips a page that already holds the chosen link, replaces the withdrawn link when it is on the page, and halts `DILUTOR_SWAP_SOURCE_MISSING` when neither is there (`link-allocator.ts:395-415`, A read). The planner has no handling of withdrawn links. Withdrawals are a ledger list apart from the cycle. Chosen replacements are also stored in `<site>/04-content/update-choices/<cycle>/<idea>.json` (B read). A `baseline: 'none'` cycle cannot be discarded (`discard-update.ts:67-68`, A read). What it changed: 3a gained its real cost, 3b its real loss, and A's recommendation moved from 3a to 3b.

Rebuttal (B), four points, all accepted:

- R1. "Page writing redoes only changed pages" is too broad. The request identity hashes the whole unit list, so adding or dropping a page can invalidate finished pages beyond the changed ones. Unproven either way. The preview prices the set that is really emitted, and the free proof covers a replan that adds and drops a page.
- R2. A network with no deployed site can still hold ideas other than link repairs (new article, refresh, internal link, outbound authority). 3b drops all of them and its wording now says so. Removing cycle records restores normal site selection only. Pages, evidence, outcomes, saved choices and packages remain, and the whole-route proof must show none keeps authority from a dropped cycle.
- R3. The swap step does not always halt when the withdrawn link is filtered out: it passes where the chosen link is already on the page. 3a still needs new general replay.
- R4. The preview must compute the proposed state (cycles dropped, withdrawn links skipped, the effective domain) with the same calculation the real run uses, or it describes fewer sites than the run touches. It separates known page and name changes from links that wait on a fresh fit check.

Avoidance mechanisms of the recommended options, binding once taken:

- The preview and the real run share one calculation of the proposed state. The preview writes nothing.
- The preview states the redo at the size each step really has, names links that are still open, and gives no dollar total.
- The route's entry at the plan step is declared in the blueprint and proven. No bypass flag.
- A missing input found by the free proof is added to the existing finished-unit check. No second checker.
- Under 3b: withdrawn links are an input to the fresh pick, the proof shows a withdrawn top candidate never lands, and the whole-route proof runs with a pending choice, an applied one, an empty one and a sibling site with no ideas.

Charting proofs, 2026-11-11 (run by A). All free and local: user `ivan`, no credential, HEAD `cd21483bd5`, Bun 1.4.4, existing tests of the repo run unchanged, each in the test's own temp folder. No model, network or deploy call. Nothing to clean up beyond what each test removes itself.

- P8 how an applied choice is recorded. Command: `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t "AC6.3"`. Result: 1 pass. The existing finalize step turns a choice file under `04-content/update-choices/<cycle>/<idea>.json` into an idea outcome with `status: applied`. Limits: the choice file is written by the test, not by a model, and not on the homepage-chain fixture. The planner's use of an applied swap was not run. Whether `withdrawn_dilutors` keeps its entry after an applied choice was read in source only: `appendWithdrawal` is the one writer and nothing removes an entry.
- P9 withdrawn links stay out of a later link pick today. Command: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t "withdrawn URL is never offered"`. Result: 1 pass. Limits: this is the rebalance step, not the planner's fresh pick, which reads no withdrawal today.
- P10 the entry rule of the blueprint. Command: `bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts`. Result: 4 pass. A declared entry phase is accepted and the walk state points at it, an undeclared one returns status 1, and the test pins the list at five phases without `network-plan`. Limits: an entry at `network-plan` was not run, it is undeclared today.
- P11 content prep after a changed plan. Commands: `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t "C1: re-plan drop prunes"` and `-t "request.json match resumes"`. Result: 1 pass each. A dropped page's files are deleted and kept pages survive unchanged, and a resumed request emits only unfinished units. Limits: test-built sites. How many finished pages are redone when a page is added or dropped was not measured (B's point R1 stays unproven).
- P12 a build older than its inputs is refused at deploy. Command: `bun test ./.claude/skills/dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts`. Result: 12 pass, among them "dist byte changed after build is refused STALE_BUILD_DETECTED" and "tokens changed after build is refused naming tokens". Source read: `staleBuildInputs` in `_shared/libraries/build-record.ts` compares the recorded hashes of persona, sitemap, page schema, link plan, dilutors, content and more, and the recorded site URL. Limits: one plan file is covered by an existing test, "page schema changed after build is refused naming page_schema" (corrected 2026-11-11 after slot B's leaf review F11). A plan changed by the replan route reaching this refusal is not yet shown. The approval-side refusal (`assertReviewedBuilds` in `admin-satellite-approve/scripts/resolve-gate.ts`) has no test and was read in source only, so no work order promises it.
- P13 a test network that plans cleanly exists in the planner's own tests. Command: `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`, local user, no credential, HEAD `cd21483bd5`, Bun 1.4.4, 2026-11-11, run by A. Result: 80 pass in 17 s, among them "a rerun with the same --now produces byte-identical artifacts". The tests build a network in a temp project with their own config and pool writers and one init with an in-memory hosting ledger, then run the planner. Cleanup: the tests remove their own temp folders. Limits: a test-built network. The committed homepage-chain seed does not plan cleanly as committed: B's leaf review probe (slots/leaf-review-B.md F1) got `PLAN_FIT_STALE`, then `ANCHOR_MIX_UNPLACEABLE` after its fit evidence was reseeded. B's earlier passing probes changed the copy's anchor mix and rebound its config hash.
- P14 how an empty choice is recorded. Command: `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t "AC6.4"`, same identity, version and date, run by A. Result: 1 pass. A valid choice file with no replacement becomes an idea outcome with status rejected and reason `NO_REPLACEMENT_CHOSEN`. Cleanup: the test removes its own temp folder. Limits: the choice file is written by the test, not by a model.
- P15 `write-site-domain` records the name in the ledger. Command: `bun test ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-cli.test.ts`, same identity, version and date, run by A. Result: 5 pass. The command with `--mode new --name --status planned` exits 0 and the ledger site holds the new name. Cleanup: the test removes its own temp folder. Limits: no plan run follows in that test. B's scope probe changed the copy's ledger name directly and did not run this command (slots/leaf-review-B.md F2).
- Re-run 2026-11-11 at HEAD `df3d5a85a9` (main moved during charting), run by A: the commands of P8 to P15 gave the same results (1, 1, 4, 1 and 1, 12, 80, 1, 5 pass). The probes of P1 to P7 were not run again. The commits in between change provider ranking, the sitemap producer, the content weaver contract and their tests.

## Taken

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
