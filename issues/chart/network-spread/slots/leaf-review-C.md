# Leaf review C: network-spread

## heading-floor-scale

No disagreement. Criterion 2's claims hold on main: findings attach to
affected carriers only while peers count (verify-network.ts:1464-1474), the
gate stands down on an empty affected set (:2436-2448), and a missing body
emits `page_unreadable` (:526). The "affected-set rule" import in the design
is `affectedSites` (update-cycle.ts:92, consumed at verify-network.ts:71,
2358); test builders exist (verify-network.test.ts:115-720).

## directions-variety-axes

1. `state.yaml` misquotes its source: `Tamdoma/tamdoma-framework#530` where
   the leaf's only source is #536 (issues/chart/network-spread/CHART.md forks;
   INTAKE.md).
2. Criterion 3 is under-bound: `check-site-design.ts` is invoked as
   `<site_root>` only (check-site-design.ts:22-26) and never reads
   `homepage-directions.json`. The design names no mechanism telling the gate
   the site's declared pinning — not the network-root path, not the site spec
   (design-prep.ts:623-642), not an absent-declaration rule for non-network
   consumers (fixture-network/README.md:73 runs it inside a chain;
   check-site-design-content.test.ts and the reachability test run it on bare
   site roots). As drafted the criterion cannot be implemented without the
   plan inventing this binding.
3. Pinning read is not binding: design says CSS `position: sticky|fixed` on
   "renderer header hooks" (.site-header/.site-topbar) — but fixture chrome
   uses a plain `<header>` element (site-packages/site-1/chrome.html:1) with
   no position rule in site.css, so a `static` declaration passes trivially.
   Selector set and the no-CSS case need stating for the criterion to fail a
   wrong package rather than fail to find the header.

## package-text-repeat

1. `state.yaml` misquotes its source: `#530` for a #536 leaf (same evidence
   as above).
2. Sibling discovery is under-bound: the design's charting choice ("a
   later-saved site must differ from every earlier one") assumes saves are
   serial and that the gate can find siblings. Neither holds as stated:
   check-site-design.ts:22-26 takes only `<site_root>` and the sibling set
   (dirname scan? `00-network/`? `sites/`?) is unnamed; the skill dispatches
   site design handoffs in parallel (design-satellite-homepage/SKILL.md:49,
   "in parallel, max 5"), so two packages saving concurrently can each see no
   sibling and both pass — the pairwise-distinctness claim in the design
   fails under the documented dispatch shape. Needs a stated sibling boundary
   and either serialized checks or an admitted residual.
3. Reuse citation is a misname: "the gate's existing binding parser
   (SITE_PACKAGE_BINDING)" — SITE_PACKAGE_BINDING is a rule id; the reusable
   artifacts are `PAGE_KIND_BINDINGS`/`BindingSet` and the bindingTargets map
   (site-design.ts:63-64, 620-625).
