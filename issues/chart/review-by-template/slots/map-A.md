# Map A, review-by-template, 2026-11-22

Evidence read on main at HEAD; Haiku fact passes spot-checked at the cited lines.

## 1. Seed state on main

- #804 unchanged in kind. The model browser review is a census: `test-verify/subroutines/verify/finished-site-review.md` Step 1 captures every route in `.build-origin.json`, Step 2 judges every `reused: false` route. It runs in `development-render-verify` (blueprint `workspaces/website/blueprints/local-business-website.md`), after `development-build-verify`. So a look exists, but late, per route and expensive. No section-versus-binding check exists before it. `product-first-screen` still applies to product pages only (Step 2 table).
- #827 unchanged. Reuse key: `_shared/libraries/route-verdicts/index.cjs` `openRouteVerdicts` base = `sharedOutputsHash(distRoot)` (every non-HTML dist file) + `dependsOnHash` + settings; route key adds the HTML bytes. One CSS chunk rename voids every route. Landed by `issues/closed/route-pass-reuse/capture-review-reuse`. `site-capture.ts` `priorPass` already checks each stored `png_sha256` but only after the build-input key matched.
- #828 unchanged. Step 2 "One finding per defect" keyed `{route, judgment}`; Step 4 "operator findings stay listed" in every run. Answers live nowhere the review reads: `_shared/schemas/sanctions.md` (`sanctions.yaml`, downgrade to WARN, never suppress; no Buffalo file), hook state `residue-triage.ts` `applyAnswerToState` (not read by the review).
- #829 partly covered by an existing rule the walk did not apply: `_shared/common-boilerplate.md` HALT Protocol: "At most 2 repair rounds per check per artifact … A returning identical finding ends the rounds early … Exhaustion is `HALT: INCOMPLETE`". Applied in `workflow/orchestrator/halt.md` (prose). `parallel.md` Repair Lane "Exits by cause" names no round limit; `advance-phase.ts` `checkGateRule` has no round counter; `batch-lane.ts repair` already takes a `<round>` argument; `mini-blueprint-plan.md` and `admin-design-mini-blueprint/SKILL.md` state no exit.
- #815 unchanged. `render-paragraph-coverage/scripts/lib/data-extractor.ts` `stripHtmlComments` and `stripInlineMarkdown` keep inline tags and entities; rendered side `mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts` parses with node-html-parser and `decodeHtml`. Shared `normalizeText` (`normalizer.ts`) is called by both after their own strip. No fixture pairs inline-HTML data with rendered text. The word-stream fallback (`coverage-core.ts` `wordStream`) also fails, since attribute text enters the data stream.

## 2. Forks

F1 Review sample and unit (signpost 2a). Which routes does the model judge?
- a: one member per template family (from `.page-map.json`, same resolver as `verify-lighthouse-floor.js` `runSampledPages`/`composition-page-map-resolver.js`) plus every custom page and status page; all routes still captured by script. Removes per-route model judging (Buffalo 134 → families + customs). Risk: a member-only defect (data-driven, Kenmore double grid) is missed by the model look; removed by F2's script census across all members.
- b: census as today with better reuse. Keeps cost; conflicts with 2a.
- Which member: the member with the most bound sections/longest data (most to show), or the first by route order. a-variant: script picks the richest member deterministically (a count used for selection, not judgment, is allowed: it picks input, not a verdict). Low confidence on which rule; B/C to weigh.

F2 Where #804's look lives, and whether a script census joins it.
- a: the sampled look stays in `finished-site-review.md` at render-verify; measured evidence (`section_surfaces`, `action_inventory`) for every route goes to the model as evidence for its family. No new gate.
- b: move the sampled look earlier into `development-build-verify` (dev-build-astro post-build), replacing variant parity (`verify-variant-parity.ts`, one mockup vs home) and leaving render-verify with script checks only. Catches earlier in the phase that owns repair; removes a duplicate browser pass. Bigger blueprint change, re-records parity fixtures.
- c: add a script "section renders fewer items than its binding" check over every member. Catches member-only defects, but adds a check (sibling locks say do not add) and needs a binding-count source per section (K3 thin-states owns the declared thin rule).
A leans a with first-screen action bounds read from existing `first_screen` capture data for service/location pages too (removes the product-only restriction, adds no check).

F3 Reuse key for re-judging.
- a: re-judge a sampled page when its capture changed: key = `png_sha256` + measured JSON hash + design inputs + checklist/settings; drop `sharedOutputsHash` from the review key. Removes the build-input key. Risk: capture instability (fonts, animation, lazy images) makes bytes differ; removed by the landed capture-settle leaves or by keying on measured JSON only.
- b: dependency graph (which CSS a route loads). More machinery.
- c: no reuse at all, since a sampled review is small; delete `capture_id`/`prior_review` reuse. Simplest, removes code; cost per round = families + customs.
A leans c if the sample is under ~30 pages, else a. A number here needs a source; c avoids needing one.

F4 Answered-decision home (#828, signpost 1a).
- a: the operator's answer edits the rule or record the reviewer already reads (business record fact, composition, design system), so the finding cannot recur; the review records nothing new.
- b: a decisions file the review reads and skips (`sanctions.yaml` extended to suppress). Adds a store; drift.
- c: both: answers that change a fact edit its home; answers that accept a variance go to `sanctions.yaml` scoped to the cited artifact (exists, downgrades to WARN).
A leans a, with c's sanction path kept as is for variances (no new file).

F5 Findings by cause (#828). One finding per `{judgment, cause}` with a route list, coalesced by the model in Step 3, instead of per route. With F1a most per-route duplication disappears because members are not judged one by one; operator findings are asked once with their page count.

F6 Walk stop rule (#829).
- a: apply the existing HALT Protocol bound (2 rounds per check per artifact) at the script that already takes `<round>`: `batch-lane.ts repair` refuses round 3 with `HALT: INCOMPLETE` listing the open findings; the mini-blueprint plan names this exit. Source of the number: the framework's own contract, not A.
- b: model-decided exit: the walk stops when the review's remaining findings are only operator findings and the reviewer records "only nits remain". Needs a severity the review does not have (no severity taxonomy exists).
- c: spend guard (tokens/dollars). Needs operator's number (N row).
A leans a.

F7 #815 fix site.
- a: data side strips inline HTML through the same parser + `decodeHtml` the rendered side uses (one function both sides call), signpost 3a.
- b: regex tag strip in `data-extractor.ts`. Second copy of the rule.
A leans a.

## 3. Removals

- R1 per-route model judging of family members (F1a).
- R2 `sharedOutputsHash` in the review key, or the whole `capture_id`/`prior_review` reuse (F3a/c). `verify-first-paint.js` and `verify-lighthouse-floor.js` keep their own route-verdicts use (not this chart).
- R3 "operator findings stay listed" every run (F4).
- R4 variant parity if F2b.
- R5 `stripHtmlComments`/`stripInlineMarkdown` ad hoc strips replaced by one shared extractor (F7a), low confidence.

## 4. Proof

- F1/F2/F4/F5 change the review's model-facing instructions, so the committed recordings `.claude/hooks/tests/fixtures/finished-site-review/recordings/` go stale; browser-gate-cost's waiting `site-review-rerecord` leaf (paid, N1 there) re-records them. One paid re-record after this chart, not two: this chart's re-record folds into that leaf or replaces it (N2 here).
- Sample selection, reuse key, round refusal and #815 are deterministic and provable with committed fixtures and Buffalo dist copies (signpost 5a).

## 5. Pitfalls

- P1 a sampled member hides a member-only break: script-measured evidence across all members goes to the model for its family; member-only data defects belong to K3 thin states.
- P2 capture instability voids a png key: F3c avoids it.
- P3 decisions go stale when the fact changes: F4a makes the fact's home the answer.
- P4 round cap stops before real defects are fixed: exhaustion is `HALT: INCOMPLETE` with findings, operator decides (existing protocol).
- P5 recordings re-recorded twice: one re-record leaf.

## 6. Leaf split (proposal)

L1 review-by-family (F1, F2, F5, F4, first-screen for service/location): `finished-site-review.md`, `site-capture.ts`/`run-site-capture.ts` sample selection. L2 reuse (F3), may merge into L1 if F3c. L3 round-bound exit (F6). L4 inline-HTML coverage (#815). L5 paid re-record, blocked by L1 (and the browser-gate-cost leaf question). L3 and L4 independent.

## 7. Needs

- N2 covers the paid re-record; a spend cap (F6c) would need a new operator row, avoided by F6a.
