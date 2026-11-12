# Scope: what this chart delivers

## Question

Q1. Does this chart build new machinery for handing out values?

- 1a No. The draws and their refusals stay as they are. Nothing new on the planning side.
- 1b No new helper, but one new check on the finished plan of all sites: any value that repeats across sites fails unless that field is declared shared.
- 1c Yes. One helper replaces the existing draw functions.

Q2. What does this chart do on the text side?

- 2a One outcome: all authored text of a network's sites is collected by one rule, with the source that wrote each string, and exact repeats across sites fail unless the text is a shared fact or a fixed interface word. The repair goes to the source.
- 2b Patch only the gaps shown today: raw HTML and inline code in bodies, package headings, the home-display sidecar, titles and meta text.
- 2c Nothing. Leave the three checks as they are.

Q3. Does this chart take the largest group of reports, where sites share a structure or a formula in different words?

- 3a No. It stays with the network editorial pass and the model copy review. This chart records it.
- 3b Measure first: count, on real content, the phrases that appear on most sites of a network, and decide after the count.

Q4. Ten sites in the tests?

- 4a Nothing new by itself. Slim 10-site cases exist and run at every merge. A leaf of this chart adds its own 10-site case as part of its proof.
- 4b Also run the existing slim 10-site cases in the cheap check, so a failure shows before the merge check.
- 4c Grow the full recorded fixture network from 4 to 10 sites.

### Carries

- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. A network still being built must be able to receive fixes and a live network stays as it is. Cheap paid tests are allowed with approval per call. This repo only.
- Earlier locks: nav labels differ across sites at any length and other chrome strings from 4 words (chrome-copy-collisions, `chrome-repeat.ts`). Deterministic proofs only for sameness, paraphrased heading formulas off route (sameness-contracts, network-spread). One model copy review sits behind the deterministic floor (satellite-copy-variety). Dossier rows inside their ranked list are data (dossier-row-repeat). Recorded plan values never move (`PLAN_DRIFT`, pool-slug-repeat, satellite-identity-spread). A cross-site URL slug check was ruled out because the draw makes the repeat impossible (pool-slug-repeat). Ranked windows may repeat honestly when choices run out (ranked-opening-run).
- Lessons: an exact repeat fix belongs on the layer that receives the field and converges (2026-10-29). A seed input or pool bytes that change move sibling draws (2026-09-28, 2026-10-24).
- Related fork paths: none in this chart yet. Merged map: slots/map-merged.md.
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/map-merged.md, slots/scope-A.md, slots/scope-B.md, slots/scope-merged.md, slots/scope-rebuttal-B.md. A and B picked 1a, 2a, 3a, 4a independently.

Research, all tier better-than-training (inspected code and local measurement, 2026-11-10):

- Q1. Content-plan draws already share a network preview (`site-draws.ts` `previewSiteDraws`), which the pool build runs before anything is recorded (`build-pools.ts` `POOL_DRAWS_FAILED`, `POOL_COUNT_INSUFFICIENT`). Other exclusive allocations have their own reservations and refusals: hosting (`init.ts` `runInit`), design constraints (`site-design-constraint.ts` `drawSiteConstraint`), legacy visual pools (`variant-assignment.ts` `ensureNetworkAssignments`). Values follow four rules: unique, capped reuse (`dilutor-contract.ts` `maySiteTakeUrl`), true data, spread (`ranked-window.ts` `assignRankedWindows`). No failing uncovered exclusive-allocation case is known after #564. (A,B, wording per B's rebuttal) What it changed: the working statement's "one helper" became option 1c, and 1a is recommended.
- Q2. The content floor reads markdown paragraphs, h2 to h6 lines and chrome.json strings (`verify-network.ts` `rawPageSentences`, `collectPageCopy`, `repeatFindings`, `headingRepeatFindings`, `chromeRepeatFindings`). Measured gaps: a raw HTML paragraph gives no sentences, inline code text is dropped, an unpunctuated package H2 gives no sentences (`site-design.ts` `packageSentences`), the home-display sidecar has no cross-site comparison (B, P3). Titles, meta text, alt text and table cells are not read (A). The rendered audit compares pairwise scores and misses one short string on all sites (A,B). Allowed repeats today come from data and position (`collectPageCopy` marks, `rankedDataRows`, `isDossierRow`). What it changed: the working statement's "short shared-on-purpose list" was replaced by "the existing role rules applied to the complete inventory".
- Q3. #526 reports no two equal sentences and #542 paraphrased moves (sameness-contracts and home-about-formula intakes, B). Earlier decisions put paraphrased formulas off route for deterministic checks. What it changed: the largest group of the 15 reports is named as not covered.
- Q4. The slim 10-site suites run in `framework:verify` core through `test:satellite-network-plan` and `test:satellite-content`, not in cheap (package.json, A,B). Selected cases pass in 691 ms and 778 ms (B). The full fixture is 4 recorded sites under a 75-second limit. What it changed: the open point "can the fixture run at 10 sites inside the gate" became "each leaf adds its own slim 10-site case".

Rebuttal (B), accepted by A: "every site draw runs through one shared preview" was overstated. The preview owns the pool-dependent content-plan draws only. The cost of 1a is that separate allocation rules stay separate and a new producer needs its own reservation and proof. It is not true that a new draw would be found only on a real network.

Remaining disagreements: none on the picks.

Operator answer, 2026-11-10 (door pane t3k), verbatim: "1a, 2a, 3a, 4 - i dont want to run any paid tests fir this. Maybe just one,"

- Q1: 1a. Q2: 2a. Q3: 3a. Settled as offered.
- Q4: partial. The words rule out 4c, the only paid option. They do not choose between 4a and 4b. A's reading, to be confirmed with the next round: 4a.
- Limit for this chart from the same words (A's reading): no paid test, with at most one as an exception, and that one is still named to the operator before it runs. This narrows needs row N1 for this chart only.

## Taken

Operator, 2026-11-10 (door pane t3k), verbatim: "1a, 2a, 3a, 4 - i dont want to run any paid tests fir this. Maybe just one,"

Operator, 2026-11-10 (door pane t3k), verbatim, answering the text-check round whose question 7 asked scope Q4 again: "1a | 2a | 3a | 4a | 5a | 6a | 7a"

- Q1: 1a. The draws and their refusals stay. Nothing new on the planning side. Foreclosed: 1b, 1c.
- Q2: 2a. One collection rule for all authored text with its source. Exact repeats across sites fail. The repair goes to the source. It applies the existing role rules to the complete inventory. Foreclosed: 2b, 2c.
- Q3: 3a. Sameness of structure in different words stays with the editorial pass and the model copy review. Foreclosed: 3b.
- Q4: 4a (question 7 of the text-check round). Nothing separate. Each leaf adds its own slim 10-site case inside a suite the merge check runs. Foreclosed: 4b, 4c.
- Paid tests for this chart: none, at most one as an exception, named to the operator before it runs. A stated this reading in the text-check round and the operator let it stand.

