# Review B: predeploy-topic-stock-refresh (check.review)

Base: 25067ae595254ea1b3bd5c7bddaf7d204270800c
Reviewed head: a17a703e0600e419d08af7717a95f517265a1da8
Date: 2026-11-14

## Verdict: fix

## Evidence used

- Diff `25067ae595..a17a703e06` (11 files), plan.md D1-D9 and implementation notes, brief, design, implementation/report.md.
- Proof logs, all taken after the last commit (a17a703e06 at 01:13:07): pool-parity whole file 23 pass (check-regress-pool-parity-1794615200487-2217344.log, 01:13:20), replan block 27 pass (check-regress-replan-1794615262554-2226040.log, 01:14:22), topic-ownership-plan 9 pass (check-regress-topic-ownership-plan-1794615205111-2219972.log, 01:13:25), `cheap` check log (check-cheap-1794615327893-2260164.log, 01:15:27). The report records `akrogon verify` green on a17a703e06. No rerun: no code change since and no concern needs one.
- Real stock c4 output: check-impl-stock-c4-1794615023160-2140866.log (failing original assertion) and check-impl-stock-c4-1794615132658-2179576.log (`site-2 re-emitted finished pages = 12`).
- Planned commands match plan.md. No planned test is skipped, filtered or disabled.
- Grants: none. No paid or live launch. No count lines needed. No `check-*` log without a matching run.
- No `AREA.md` in the diff. No `learnings/LESSONS.md` line removed.
- Docs: the changed docs (build-pools-file.md, topic-ownership.md, dilutor-fit.md, topic-facts.md, SKILL.md finalize row, runbook `## Rework`) match the code's append/keep, write-after-gate and live-split behavior. The remedy text in site-draws.ts:794 names `build-pools.ts --pages plan` and `discovery/topic-ownership`.

## Test-Change trailers in 25067ae595..HEAD

1. 4a402f6600, pool-parity.test.ts, network-plan.test.ts, topic-ownership-plan.test.ts: new criterion tests, and the remedy assertion replaced to match brief What bullet 4. Accepted.
2. 577bd0e008, pool-parity.test.ts: binding parse (pretty-printed JSON, matching `ownershipBindingLine`) and the repeated preview `site <id>` header. Accepted. The added editorial-direction setup in c1 is accepted only as setup. It also hides F2 below.
3. c9d27c6c59, network-plan.test.ts: binding parse is accepted. The removal of `emitted == moved briefs` and `kept > 0` is not accepted. Those assertions encoded done-criterion 4 ("keep finished pages whose inputs did not"). The cited real output shows the product failing that criterion. It does not show the criterion is false. See F1.

## Fixes

### F1. Criterion 4 "keep finished pages whose inputs did not" is unmet, and its assertion was removed

- Source: a real fitted replan run through the leaf's own route on head (stock c4). Content prep re-emitted 12 site-2 pages whose briefs did not change: `home`, `contact`, `thank-you`, `c-default-about-2`, the `*-service-*` and `*-borough-*` pages (check-impl-stock-c4-1794615023160-2140866.log, 01:10). After the test change the same run logs `site-2 re-emitted finished pages = 12` (check-impl-stock-c4-1794615132658-2179576.log).
- Cause: `_shared/scripts/unit-outcomes.ts:143` `requestIdFor` hashes every unit of the network. Any added or dropped page gives a new request id, and no finished outcome carries over. `transferInventory` (unit-outcomes.ts:750) carries outcomes for inventory transitions only, and content prep does not call it on a replan.
- Consequence today: after a fitted replan, every finished page on an affected site goes back through content writing. For the reported network that repeats paid writing work the criterion says is kept. The stock c4 test still carries the title "keep unchanged ones" but no longer asserts it.
- Criterion: brief done-criterion 4.
- Repair routing: restoring the assertion is a test-expectation correction (A). The product fix is outside the design's owned surfaces (content prep's finished check). If keeping finished pages after a replan cannot be delivered in this leaf, criterion 4 needs an operator decision to amend it. Without that decision, the leaf merges with a done-criterion shown false.

### F2. The documented planned-network route stops at the replan preview for a network paused before content-prep

- Source: the brief's own Why. The reported network (#583) is paused before `content-prep` (also chart map-B F18). Content prep writes `<site>/04-content/editorial-direction.json` (write-satellite-content/subroutines/phases/prep.md:38). So the reported network has no direction file.
- Trace: runbook `## Rework` sends the planned network to `network-plan.ts --preview`. network-plan.ts:899 calls `forecastContent` → `planRun` → `siteInputs` → prepare-briefs.ts:247 `loadDirection`, which throws `DIRECTION_MISSING` when the file is absent. Real output on a generated recorded plan, before the test added a direction file: `DIRECTION_MISSING ... site-1/04-content/editorial-direction.json` from `forecastContent` (check-impl-stock-c1-1794614907507-2043659.log). The report records this as L2.
- Consequence today: the operator follows the new runbook sequence on the reported network. Research and the owned build succeed and write new stock and ownership, then the preview halts. The replan cannot be previewed or entered, which is the brief's stated purpose. Criterion 1's test passes only because 577bd0e008 writes a direction file the reported network does not have.
- Criterion / gap: brief What bullet 2 ("the existing replan preview and walk ... preview and rebuild the plan") and Why, for the network state the brief names.
- Repair options: either the preview forecast treats a site with no content prep yet as having nothing to redo, or the route documents and runs a step that gives the preview what it needs. The first touches the replan preview, which the design assigns to the closed predeploy-replan issue. The repair seat must check that against the design before choosing.

## Nits

- N1. On a planned network, a plain `--pages plan` build whose observations carry only citations now writes nothing. Before this diff it appended the citations. Deferred: no current caller passes `--pages plan` to the build outside the new route, and the route always runs the owned build next, which writes the citations. A caller that runs a citations-only refresh with `--pages plan` would promote it to a Fix.
- N2. `runProspectiveBuild` maps each stock file name to its array key and pool def through three separate ternary chains (`appended`'s `key`, then `def` and `arrayKey`). Deferred: correct today. A fourth stock file added in only one place would promote it.

## Operator actions

None.

## check.repair (2026-11-14)

Repair base head: a17a703e06. Repaired head: c71cbae206.

### Repaired

- A-F1 (review-A.md), research collects no themed stock on a planned network. Commit c71cbae206.
  - Before: `discovery/search-pools-citations.md` `## Recorded network` said "collect only the `citations` array ... write every other array empty". SKILL.md `## Process` sent every recorded network to the citations-only refresh, and step 4 said "On a recorded network only `citations` entries are collected."
  - After: `## Recorded network` adds the planned-network exception. It collects themed `page_records`, `qa_topics` and `qa_questions` entries plus citations, keeps the existing observation entries, appends new ones, then runs `discovery/topic-ownership` with `--pages plan`, dilutor fit and topic facts with `--pages plan`, and the runbook replan route. A live network keeps citations-only. SKILL.md `## Process` and step 4 point a planned network to that exception.
  - Tests that read these docs still pass: satellite-live-replay-cases.test.ts and build-pools.test.ts, 47 pass (`check repair-docs-tests: 0`, implementation/check-repair-docs-tests-1794615651132-2344470.log).

### Withdrawn

- B-F1, no change needed. The closed replan-walk leaf already settled what counts as a finished page's inputs. Its design (issues/closed/predeploy-replan/replan-walk/design.md:187) left open whether whole-request re-emits are the existing check working as designed. Its plan (replan-walk/plan.md:5) took that reading: content prep re-emits pages whose brief inputs changed, "plus the whole-request re-emit on an added/dropped unit". This leaf's criterion 4 names the "existing" steps, and the design reuses that walk proof path. Under that settled definition, the 12 site-2 re-emits are pages whose inputs (the request) changed. So the c9d27c6c59 correction has a real source, and the stock c4 test as committed proves criterion 4: every moved brief emits, the emit list equals the forecast, and the site-2 build stays accepted. A's N1 reached the same reading.

### Not repaired

- B-F2, the preview halts with `DIRECTION_MISSING` on a planned network paused before content-prep. The repair has to change the replan preview's content forecast (`network-plan.ts:899` → `forecast-content.ts` → `prepare-briefs.ts:247`). The design puts that preview out of this leaf: "Not in this leaf ... the replan preview and walk themselves (delivered by issues/closed/predeploy-replan)". Changing it changes a locked design decision. A cannot amend the design either, so this is an operator action, not a hand-off to A.

## Operator actions

- OA1 (B-F2). Decide how the #583 network, paused before content-prep with no `04-content/editorial-direction.json`, gets through `network-plan.ts --preview`. There are two choices:
  - (a) Amend this leaf's design so it may change the preview's content forecast for a site with no direction file yet (nothing finished, the whole sitemap emits). Then requeue the leaf for that repair.
  - (b) File the preview gap as a separate leaf, and accept criterion 1 as proven on a content-prepped fixture (stock c1 writes the direction file).
  - What B tried: traced the halt from the runbook route to `loadDirection`. The real output is `DIRECTION_MISSING ... site-1/04-content/editorial-direction.json` from `forecastContent` on a generated recorded plan (implementation/check-impl-stock-c1-1794614907507-2043659.log). Identity: local tests on this host. No credential involved.
  - It gates brief What bullet 2 and the Why, so it holds merge.

No Handed to A items. Reusable Nits are not recorded: the pass ends at the operator stop, not a merge move.

## check.repair round 2 (2026-11-14)

Repair base head: c71cbae206. Repaired head: 5e3b883f74.

### Operator decision on OA1

The B dialog first answered "Separate leaf, merge this". A later operator message from terminal t6 superseded it with option (a), verbatim in substance: amend this leaf's design so the replan preview's content forecast accepts a site with no `04-content/editorial-direction.json` yet, treat it as nothing finished so the whole sitemap emits instead of halting with `DIRECTION_MISSING`, record the amendment here, repair it or hand it to A, and prove it on a fixture with no direction file. design.md is unchanged on disk (B never edits it). This entry is the record of the amendment: the forecast for a not-yet-prepped site is in this leaf's scope. OA1 is resolved.

### Repaired: B-F2

- Reproduction test, commit 8aad41ef83 (`Test-Change` trailer citing F2's source, the #583 network paused before content-prep). Case: pool-parity.test.ts `stock c1: a planned network paused before content-prep (no editorial direction) previews the replan with each changed site's whole sitemap as content redo`. It asserts no site has a direction file, runs the planned-network route, then checks that the preview succeeds and that each site's `emit` list equals its whole written sitemap.
  - Red on c71cbae206: `DIRECTION_MISSING` thrown from `siteInputs` (`prepare-briefs.ts:247`) via `forecastContent` and `planPreviewReport` (`check repro-no-direction-red: 1`, implementation/check-repro-no-direction-red-1794618588571-3758184.log).
- Fix, commit 5e3b883f74: `planRun` takes `directionOptional`, and only `forecastContent` passes it. With it set, a missing direction file leaves `SiteInputs.direction` unset. `page-brief.ts:118` already omits the direction block when it is unset, and `verify-network.ts:379` already accepts sites without a direction file. The site has no outcomes, so every unit emits. The real `prepare-briefs` run is unchanged and still refuses a missing direction.
  - Green on 5e3b883f74 (`check repro-no-direction-green: 0`, check-repro-no-direction-green-1794618616763-3770216.log).

### Proof reruns on 5e3b883f74 (inputs changed: prepare-briefs.ts, forecast-content.ts, pool-parity.test.ts)

- pool-parity whole file, including A's planned stock c1, c2, c3 and c5: 24 pass (check-repair-regress-pool-parity-1794618640536-3773811.log).
- network-plan `-t 'replan'`, including stock c4 and walk c4: 27 pass (check-repair-regress-replan-1794618684341-3773813.log).
- prepare-briefs.test.ts and direction-gate.test.ts: 66 pass (check-repair-regress-content-1794618631209-3773805.log).
- `hooks:typecheck` 0, `skills:typecheck` 0, tsc on the two changed scripts with no errors (check-repair-typecheck-1794618634117-3773816.log, check-repair-skills-typecheck-1794618706142-3797658.log, check-repair-tsc-changed-1794618708292-3800343.log).
- topic-ownership-plan: inputs unchanged since its last green run (check-regress-topic-ownership-plan-1794615205111-2219972.log). Not rerun.
- `akrogon verify` on 5e3b883f74: `verify leaf 5e3b883f74defabfb75d984f2ff9f30871cadf56: green`.

### Status of all Fixes

- A-F1: repaired (c71cbae206).
- B-F1: withdrawn (round 1 entry).
- B-F2: repaired (8aad41ef83, 5e3b883f74).
- No Handed to A items. No open operator action.

### Lessons

- Recorded one judgment lesson in the registered checkout, left for the operator to commit: learnings/LESSONS.md line 2026-11-14 "a proof's setup can write a later phase's artifact and skip the brief's target state", history learnings/history/2026-11-14-fixture-setup-skips-target-state.md.
- Nits N1 and N2 are specific to this leaf and not reusable, so no lesson.
