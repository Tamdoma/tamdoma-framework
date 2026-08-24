Archived: imported into satellite-producer-contracts/client-link-scope on 2026-08-24
# Seeded Issue

## User Intent Snapshot

An operator running a satellite network wants the money-site link to appear on each satellite's home page only, not on every page of the site. The immediate trigger was footer placement: when the link planner assigns a money-site link to a page's footer, and the site generator realizes that footer through shared page chrome, the link is emitted on every page of the site at once. The operator's expectation is that a footer-position money-site link is a placement on one page, not a template-level element replicated site-wide.

The planner has no vocabulary for this. It assigns exactly one money-site link per page and describes placement only as footer-or-body. Nothing in the plan, the weave, the build, or the audit distinguishes "a link that appears once" from "a link that appears in boilerplate on every page," so the operator cannot express the intent and no gate reports the result.

## Observed Symptom

Money-site links appear on every page of most sites in a network, and every gate reports green.

The planner assigns one money-site link to each page with a placement of footer or body. Footer-position assignments are realized in two different ways by the site generator, and both produce a site-wide link:

- **Through shared chrome.** The site's shared navigation/footer data carries the money-site URL, so a single stored value renders into the header or footer of every page. One planned placement becomes N rendered links.
- **Through per-page footer slots.** Each page's own data record carries a structured link node that a footer or call-to-action component renders. The values are identical across every page of the site, so the rendered result is indistinguishable from chrome, but the storage is per-page and therefore reads as "one link per page" to anything counting plan entries.

In a live network of ten satellites, every site carried a money-site link on every page. Body-position links were woven into page copy and vary by page; footer-position links were byte-identical across the whole site. The audit certified the network deploy-ready.

The audit cannot see this. Its uniqueness checks are all cross-site — structural DOM similarity between sites, content overlap between sites, design-system distinctness between sites, URL-slug overlap between sites. There is no check whose subject is repetition *within* a single site, so identical boilerplate money-site links on every page of a site are outside the vocabulary the audit can express.

## Expected Behavior

Placement should carry a scope, not just a position. A money-site link assignment should state which pages it appears on, and "footer" should not silently mean "every page." An operator should be able to express "the money-site link appears on the home page only" and have the plan, the weave, the build, and the audit all honor and verify that.

Where a planned placement is realized through shared template chrome, the pipeline should recognize that one plan entry has become a site-wide element and either reject it or record it as a site-wide placement — not count it as one link per page. A plan that says "one link per page" and an artifact that renders one boilerplate link into every page are not the same thing, and the difference should be visible.

The audit should be able to detect intra-site boilerplate repetition of an outbound money-site link, because that repetition is the single most recognizable pattern of the network class this pipeline builds. A network whose entire purpose is to avoid a detectable footprint should not be certified deploy-ready while carrying the most detectable footprint there is.

## Violated Intent

The pipeline's stated design goal for money-site linking is footprint avoidance. The planner deliberately varies anchor type across branded, partial-match, naked, and exact-match categories, and deliberately varies position between footer and body, allocating both by seeded deterministic quota. That machinery exists for one reason: to make the network's outbound linking look organic rather than templated.

Site-wide footer replication defeats that machinery completely. Anchor-type variation is computed per page, but when the footer link is realized through shared chrome there is exactly one anchor text for the entire site, so the carefully allocated variation never reaches the artifact. The anti-footprint design is applied to a plan the build does not honor at the granularity the plan assumes.

The result inverts the intent. The most heavily engineered part of the linking strategy produces the most uniform possible output, and the uniformity is invisible to every gate because each gate either measures cross-site variation or counts plan entries rather than rendered instances.

## Why This Is Systemic

The gap is in the shared contract, not in one network's content:

- The link-plan schema models placement as a position within a page and guarantees exactly one money-site link per page. It has no field expressing how many pages a placement appears on, so "home page only" is not representable in the artifact the whole pipeline reads from.
- The weave step places footer links according to that plan, but the generator may satisfy a footer placement from shared site data rather than page data. The plan's per-page unit of assignment and the build's per-template unit of realization disagree, and nothing reconciles them.
- Because plan entries and rendered instances are counted in different units, a verification that compares planned count to built count can pass while the artifact carries an order of magnitude more links than planned. Any check built on that comparison inherits the blind spot.
- The audit's footprint vocabulary is entirely cross-site. Intra-site boilerplate uniformity is not a dimension it measures, so no amount of repetition within one site can fail it.
- The pattern generalizes past money-site links. Any planned per-page element that a generator may satisfy from shared chrome has the same shape: the plan assigns per page, the build renders per template, and the divergence is unobserved.

## Broken Systemic Contract

Three contracts are broken, and they are separable:

1. **A placement assignment expresses the set of pages it applies to.** Currently placement is only footer-or-body within a page, and the plan guarantees one assignment per page, so site-wide scope is neither expressible nor distinguishable from per-page scope.
2. **A planned per-page element is realized per page, or the divergence is recorded.** Currently a footer placement may be satisfied by shared chrome, turning one assignment into an element on every page, with nothing recording that the unit of realization differed from the unit of assignment.
3. **Footprint verification covers repetition within a site, not only variation between sites.** Currently every uniqueness check is pairwise across sites; identical outbound boilerplate on every page of one site passes unexamined.

## Scope Of The Problem

Systemic scope covers the link-plan schema's placement model, the weave and build steps' realization of footer-position placements, the unit mismatch between planned assignments and rendered instances, and the audit's missing intra-site footprint dimension.

The problem surfaces wherever a planned per-page element can be satisfied from shared template data. The exposing workflow was: an operator asked for money-site links on home pages only, and discovered the request could not be expressed in the plan, was not honored by the build, and would not have been reported by any gate.

## Recommended Direction

Give placement a scope dimension and verify it at the artifact.

**Make scope expressible.** Add a page-set scope to money-site link placement so the plan can state that a placement applies to one page, a named set, or the whole site. "Home page only" should be a first-class, plannable value rather than something achievable only by hand-editing output. Site-wide should remain expressible, but as an explicit, deliberate choice that a reviewer can see in the plan, not as an emergent property of how a generator happened to implement a footer.

**Reconcile the unit mismatch.** Where a placement is realized through shared chrome, the pipeline should record that the placement is site-wide, so that planned-versus-built comparison is done in the same unit on both sides. A verification comparing one planned entry against N rendered instances should either fail or account for the multiplier explicitly; it should not silently treat them as equal.

**Add an intra-site footprint check.** Introduce an audit dimension whose subject is repetition within a single site: identical outbound money-site anchor text, URL, and position appearing across a high proportion of a site's pages. This is the check that would have caught the condition directly, and it complements the existing cross-site uniqueness checks rather than duplicating them.

Consider whether anchor-type quota allocation should be recomputed once scope exists. If a site's money-site linking collapses to a single home-page placement, the deterministic anchor allocation across branded, partial, naked, and exact categories is distributing variation across a set that no longer exists, and the quota model may need to move from per-page to per-network.

## Acceptance Criteria

- The link-plan artifact can express that a money-site link placement applies to a specific page set, including a single page, and "home page only" is representable without hand-editing built output.
- A footer-position placement realized through shared site chrome is recorded as a site-wide placement rather than counted as one placement per page.
- Planned-versus-built money-site link verification compares like units and fails when the rendered instance count diverges from the planned scope.
- An audit dimension exists whose subject is intra-site repetition of outbound money-site links, and it reports when an identical link appears in boilerplate across a site's pages.
- That audit dimension runs before the deploy gate and is reachable without publishing anything.
- A plan requesting home-page-only money-site linking produces a built site whose non-home pages contain no money-site link, verified by the audit rather than by inspection.

## Constraints And Exclusions

- Excluded: removing the money-site links from the individual affected sites in the network that exposed this. That is local content remediation, not a systemic contract fix, and it should not be bundled into this issue.
- Excluded: deciding the correct linking policy for any particular network. Whether home-page-only, site-wide, or some other scope is right is an operator strategy decision; this issue is about making the choice expressible and verifiable, not about mandating one.
- Excluded: changing the anchor-type allocation algorithm itself. The seeded deterministic quota across anchor categories is deliberate anti-footprint design and should be preserved. Only its interaction with a reduced placement set is in scope, and only as a consideration.
- Distinct from the existing seed covering money-site link enforcement. That issue concerns a plan whose placements were dropped or malformed on the way to the artifact, and a critical gate that passed a site with none of its planned links. This issue concerns placements that were realized faithfully but at the wrong granularity — more links than planned, not fewer — and a gate dimension that does not exist at all. That seed explicitly excludes changing the plan strategy and names collapsing into a uniform site-wide footer link as the outcome to avoid; this issue supplies the missing scope vocabulary that would let the plan say so. The two are adjacent and should not be merged: fixing enforcement does not make scope expressible.
- Distinct from the existing seed covering source-to-artifact provenance. That issue concerns artifacts carrying content no recorded source can reproduce. This issue concerns a plan and an artifact that disagree on the unit of assignment while both being internally consistent.

## Sanitized Evidence Summary

A satellite-network link planner assigns exactly one money-site link per page, with placement described only as footer or body position within that page, allocating anchor types across branded, partial-match, naked, and exact-match categories by seeded deterministic quota for footprint avoidance.

In a live ten-site network, every site carried a money-site link on every page. Footer-position links were byte-identical across each site's pages; several sites stored the link in shared navigation data rendering into every page's chrome, and several others stored a structurally identical link node in each page's own data record, rendering an indistinguishable result. Body-position links varied by page as designed. The network passed its pre-deploy audit.

The audit's uniqueness dimensions were found to be exclusively pairwise cross-site comparisons — structural DOM similarity, content overlap, design-system distinctness, and URL-slug overlap between sites. No audit dimension takes repetition within a single site as its subject, so identical outbound boilerplate across a site's full page set is unmeasured.

An operator request to restrict money-site links to home pages could not be expressed in the link-plan artifact, would not have been honored by the shared-chrome realization path, and would not have been reported by any gate.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/write-network-link-plan/SKILL.md`
- `.claude/skills/write-satellite-content/SKILL.md`
- `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts`
- `.claude/skills/test-audit-satellite-network/scripts/network-design-system-uniqueness.ts`
- `.claude/skills/test-audit-satellite-network/scripts/network-dom-structural-pairwise.ts`
- `.claude/skills/test-audit-satellite-network/scripts/network-content-overlap-pairwise.ts`
- `issues/config.yaml`

## Doc/Code Tensions

- The link-plan skill describes its purpose as planning "one primary-client referral per page in footer-xor-body position" and guarantees that "every page receives exactly one `client_link` with `position: \"footer\" | \"body\"`." The wording establishes the page as the unit of assignment, which reasonably reads as one rendered link per page. Nothing in the contract prevents a footer placement from being satisfied by shared site chrome, in which case one assignment renders on every page and the per-page guarantee describes the plan but not the artifact.
- The link-plan skill presents anchor-type allocation as deterministic quota with seeded shuffle across four anchor categories, which only produces observable variation if the allocated anchors reach distinct rendered links. Where footer links resolve to a single shared chrome value, the allocation is computed per page but collapses to one anchor site-wide. The documented anti-footprint mechanism and its effective output diverge, and nothing reports the collapse.
- The weave skill lists a finalize step that places footer links, replaces the body sentinel, or records refusals, framing footer placement as a per-page content operation. The generator may instead satisfy footer placement from shared site data, so the step's documented per-page framing does not always describe where the link actually lands.
- The network audit's uniqueness surface is named in terms of network comparison and is implemented as pairwise cross-site checks. The naming reasonably reads as "footprint is checked," and cross-site footprint is checked thoroughly; intra-site boilerplate footprint is not a dimension the audit has, so audit breadth about one axis is silently mistaken for footprint coverage generally.

Grounding: issues/config.yaml (read), .claude/skills/write-network-link-plan/SKILL.md (confirmed: one client_link per page, position footer-xor-body, seeded anchor-type quota; no page-set scope field), .claude/skills/write-satellite-content/SKILL.md (confirmed: finalize/link-plan-injection places footer links as a per-page operation), .claude/skills/test-audit-satellite-network/scripts/ (read: check-link-payload.ts and the network-* pairwise checks; diverged — no intra-site repetition dimension exists), issues/open/client-link-enforcement.md (read: adjacent seed, scoped to enforcement and realization, explicitly excludes plan-strategy change), issues/open/artifact-provenance-unverified.md (read: adjacent seed, scoped to source-artifact reproducibility)
