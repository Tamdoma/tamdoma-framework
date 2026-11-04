# Signposts notes, seat C

## Questions A missed

Q7. Consumer or producer: which layer carries a fix that must reach already-built networks? Lesson 2026-10-29 "drift-locked plan values" in learnings/LESSONS.md settles it: `network-plan.ts checkDrift` halts PLAN_DRIFT on any changed recorded entry, so a producer fix never repairs an existing network. Steers #547 (renderer reads the `home-display.json` headline for `<title>` and h1 instead of the recorded sitemap title; sun-aesthetic repairs on rebuild, no route needed), #539 (`parseRanking` at content-weaver-contract.ts:521-535 halts on a label-less custom criterion; derive the label from the criterion text at read time and the frozen dossier needs no relabel route), #548 (renderer `display.*` bindings). This collapses A's Q3 for those three.

Q8. Which renderer version carries a renderer fix, and do pinned networks get it? `.claude/skills/dev-render-satellite/renderers/` holds 44 frozen versions through 1.15.0, SKILL.md:141 says new sites use 1.14.0, and frozen bundles rebuild unchanged. #550 (styles.ts:126), #547 and #548 land only in a new version. ayang-pbn (1.14.0) and sun-aesthetic (1.13.5) see them only after a pin bump and a full 10-site rebuild, which is what #546's workaround cost. Every renderer leaf needs a stated pin-bump consequence.

Q9. #540 ownership. issues/chart/shopify-launch-steps "Owner" fork sent #532 (same blueprint, same project, same go-live) to a future Shopify extension chart under the operator's 2026-10-03 decision, with no framework leaf. #540 is dev-cf-workers-deploy code, so it is framework-owned, but a bound-Worker go-live is only needed by that blueprint. Take the same fork explicitly before chart 6, or state why deploy-core differs.

Q10. #544: is the sameness in the data or in the contract? Three cities rank the same four providers because one evidence set is true for all three. Reordering would fake rank. The honest levers are page framing only: page-kind-topn_list.md:34 fixes "run from rank 1" and the "ranked list" heading suffix. A's Q2 applies, but the leaf must not touch build-providers ordering.

## Grouping and order

F1. Chart 2 pairs #546 and #550 with no shared mechanism. #546 is a version-blind check: check-site-design.ts:34 and :189-193 import live CONTACT_FIELD_PROFILES and validateSitePackage and never read the pin, while resolveRendererVersion lives in render-sites.ts:187. #550 is a missing renderer CSS default at styles.ts:126. Under 5a that is two charts, and #550 is three CSS lines plus a version bump.

F2. #539 and #544 share one mechanism: `operator_ranking` in build-providers.ts (label read only from the operator input at :365-367; one evidence set applied to every geography at :323-354). A has them five positions apart. Either one chart with two leaves, or #539 moves to the weaver read fix under Q7 and leaves build-providers alone.

F3. Chart 7 mixes producer formulas (#542 page-kind-home duties, #536.3 about idea) with renderer bindings (#547 title source, #548 `display.*`). Split them. The bindings chart goes first: #542's home rewrite changes nothing on screen while hero text is literal in home.html (#548 states this).

F4. #543 holds a second defect: `check-review-edit.ts check satellite` exits 1 with `link_targets_changed` on every requested swap. recorded-plan-fit's closed leaves (fair-share-candidates, recorded-citation-refresh) did not touch it. Chart 4 carries it as a second leaf or names it off route. The main fix is granularity, one choice per (site, page, URL), which is exactly the operator's workaround.

F5. #541 belongs beside #545, not tenth. Silent stale findings fed to a downstream blueprint (technical-seo-fix) are worse than a visible defect caught at a gate, and the fix is one branch in shared-promotion.ts (`alreadyPromoted` never compares local to shared).

## Hard limits A missed

R1. Frozen renderer bundles and frozen fixtures are never edited. A renderer fix ships as a new version plus record-expectations. #550, #547 and #548 depend on this and A's list has no line for it.

R2. A leaf never clears a halt by widening what passes. #545's fix anchors the signal (`^HALT:` at line start, or a structured halt field), it does not drop halt detection. #539's derived label must not bring back raw criterion printing (#528).

## Draft questions that are not material

Q5 grouping: each report's Location file settles it, no pick needed. Q4 paid launches: network-spread already records #536.3 as needing judge calls under a grant, and every other report here is deterministic script or hook code, so 4a is the only answer. Q6: keep, but it follows from Q7, which makes network-data repair unnecessary for #539 and #547.
