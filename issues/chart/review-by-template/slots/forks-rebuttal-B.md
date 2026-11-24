# Rebuttal B: forks review-unit, findings-and-exit, inline-html

Slot B, 2026-11-22. Disagreements only. `T/` = Buffalo `.spec/workspaces/website/logs/testing/test-verify/`. Checks below were run by B on the named captures. Two points correct B's own map.

## Differ 1: sample

- D1 (corrects B and C). Drop "the Kenmore/Getzville double grid" as evidence for option b. In `T/site-review-e340a1b9/capture`, `/locations/buffalo-ny/kenmore` has the same `section_order` as all 16 members of `[...home].astro`. `structure_signature` (`EXPR_STRUCTURE` in `page-measure.mjs`) records only `[data-section]` names and each section's layout shape, so a second grid inside one section leaves no trace. Options a, b and c all miss a member-only break of that kind. State it as an accepted miss.
- D2. What does support b over a: in `[...service_location].astro` (29 routes, 12 section orders) the first member `/ants` shares its order with 2 of 29 members, and 18 of 29 share a different one. Option a looks at the minority layout of the largest family.
- D3. The outlier rule as merged is wrong. `overflow_x_px` is 0 on `/commercial-pest-control/schools-public-facilities` in `T/site-review-3758b46d/capture`, while `first_screen.actions` shows the call button at x -5 to 350. The usable evidence is `first_screen.actions` bounds against `vw`, which has one right answer. "Below the first screen" has none until something names the main action. `first_screen.actions` lists every action on the page (43 on `/ants`, tops up to 17,945 px). Leave that part to the model on looked-at pages.
- D4. The schools break is family-wide: the first member `/commercial-pest-control/government-buildings` has it too (x -13 to 358). So the outlier rule adds less than B's map claimed. Keep it only in the `vw` form.
- D5. Missing choice. Q1(b) says "every section shape", which is the 24-look variant. It does not show every seam between two sections, and `rhythm` judges seams. Either take the adjacent-pair variant (36 looks) or state that `rhythm` is covered only on looked-at members.
- D6. Missing pitfall: sample churn. The smallest set changes when a repair changes one member's sections. That pulls never-judged members in and drops judged ones, which defeats carry. Tie-break: prefer members already judged whose render is unchanged, then path order.

## Differ 2: reuse

- D7. Option d (no carry) breaks findings-and-exit Q3(a), whose first half is "carry by render ends re-raising on unchanged pages". With d the only exit left is the 2-round bound, so every walk that gets one new nit in round 2 ends `HALT: INCOMPLETE`. The two picks must be made together.
- D8. Q3(b) "measured JSON without run-volatile fields" and C's "without `timings`" understate the work. Comparing `privacy-360.json` in `T/site-review-4e2dc2d3/capture` and `T/site-review/capture`: the static server's random port is in `request_hosts`, in every `action_inventory` href and in `cards.page_state_before.location_href`. `cards.page_state_before.scroll_y` is 8 in one and 10 in the other. A deny-list will miss a field and reuse dies without a message. Fix at the source: a fixed origin or origin-relative hrefs. Then key on the tiles plus the JSON fields Step 2's table names as evidence (`action_inventory`, `section_surfaces`), one list the doc and the script both read.
- D9. Cost missing from B's own P1 fix. `JS_SETTLE_BODY` leaves looping animations at "their current frame" on purpose. Pausing at time 0 can freeze a pulse or fade at its invisible frame, so the tile hides the element. Any fixed time is deterministic. Which time is a design choice the leaf must state. `page-measure.mjs` is shared with `satellite-site-capture.ts` and `test-audit-design-impeccable` `review-variants.mjs`, so a settle change can move their fixtures (low). Scope the pause to the site-capture screenshot or accept re-baselining.
- D10 (corrects B). Proof overstated. The 9 Buffalo manifests hold first-screen PNG hashes only, and 8 of the 9 dists are gone (only build `4a17367d` is on disk). They reproduce the instability as the red-first case. They cannot replay the new key (tiles plus JSON). Carry is proven on the kit fixture captured twice.

## Differ 3: stop rule

- D11. "Repair Lane points at the existing bound", as text, is already shown not to hold. Buffalo's installed `S/_shared/common-boilerplate.md` carries "At most 2 repair rounds per check per artifact", and the walk ran 9 reviews. A pointer alone repeats that.
- D12. Option d is rejected on a wrong premise. The round number does not have to come from the caller. `batch-lane.ts repair` already writes one frozen envelope per call into the gate's receipt directory (`frozenAbs`, landed by `gate-rerun-supersede`). Rounds per unit can be counted from those files. Standing design lists process bounds (rounds) as script-decidable. So d is a real option: it enforces the existing number from product state and adds no new one.
- D13. "Per check per artifact" must be defined before either a or d. Artifact = the unit (page file). Read as the site, Buffalo would have halted after review 3 with 147 findings open.
- D14. C's `severity` field is not needed for the advisory exit. An advisory finding already has a home: `producer: operator` passes the gate and prints as a disposition (`finished-site-review.md` Step 4; `checkGateRule` `accept()` in `advance-phase.ts`). If A wants that exit, it is one row in the Step 3 producer table. The drift risk is the same either way.

## Differ 4: positional `images[i]` check

- D15. Out of this chart. It is a text match on agent-written component source. It catches one spelling and misses `.map((img, i) => ...)`, `.at(i)` and destructuring, so it is a proxy for the contract "reads by slot name" (`dev-build-astro/kit/contracts.md`). It adds a check against the sibling locks. Buffalo's `image-slot-assignment.ts` is among the walk's uncommitted files held by Needs N3, which is another chart's hold. In this chart the about-us wrong stills are seen by the look, because custom pages are always looked at with tiles.

## Differ 5: who writes a keep-it sanction

- D16. A third option is missing. The review prints the ready-to-paste entry for each open operator cause (`rule_id`, cause id as `scope`, `date`), and the operator pastes it with the reason. `sanctions.md` "hand-written only" stays, no Needs row is added, and no agent records its own approval. Letting agents write the file changes the rule for every register consumer (`verify-composition-coverage.js`, `test-audit-design-impeccable`), so an agent could sanction a build gate.

## Missing from the merged notes

- D17. Decision home, carry and removals conflict. Merged says "sanctioned and operator findings stop blocking carry" and also removes the `prior_review` copy. B's position was narrower: only a finding with a recorded decision stops blocking. If open operator findings also stop blocking, the page is not judged again, so a script must copy its findings forward from the previous `site-review.json` (by cause id, for routes on carried pages). Without that, an open decision vanishes from a passing review, and a sanction on a carried page prints as "unused". So a carried record stays, and it carries findings, not only `{route, result, judgments}`.
- D18. Sanction semantics. `sanctions.md` says a match downgrades to WARN and never suppresses. #828 expects "not reported again". The merged notes do not say which wins. Proposal: one WARN line per sanctioned cause in the log, and nothing in `operator_dispositions`.
- D19. Leaf split. If D12 is taken, the Repair Lane leaf has a script part in `batch-lane.ts` and its own hook test. It is then not text-only, and it stays independent of capture-by-unit.
