# Update loop, A (blind)

Evidence at main e12399723 plus the handed-off C1 leaves in issues/open/satellite-network-simplify (SNS below).

## What exists
- Suggestions: write-satellite-publish-cadence writes per-site `09-maintenance/drip-suggestions.json` in five classes (new article, refresh without rewrite, internal link, outbound authority link, dilutor refresh) and already enforces pools, caps, no sibling targets, banned domains (SKILL.md:36-54, :62-72).
- Per-site rebuild: SNS satellite-build exports `renderSites(networkId, siteIds, upgrade)` (satellite-build/design.md:151) that renders, records and audits the named sites.
- Per-site deploy: SNS blueprint-route deploy skips sites whose current hash is already deployed and resumes the rest (blueprint-route F13 fix). Republish only moves live -> built (admin-satellite-republish SKILL.md steps 1-4).
- Gap: nothing turns a suggestion into page bytes. Content-batch writes whole sites from the plan.

## Recommendation: no new blueprint, a maintenance entry into the C1 v2 blueprint for one site
1. Trigger: one command per network runs cadence and applies it. Suggestions that pass cadence validation are applied without a separate approval step. The cadence caps are the bound.
2. Page writing: the five classes split in two.
   - Script-only (internal link, outbound authority link, dilutor refresh): deterministic edits to the page manifest and link plan. No model.
   - Model (new article, refresh): one content-batch run for that site with only the affected pages (at most 8, Q7). Same writer loop, same content gate, same repairs envelope.
3. Rebuild: `renderSites(network, [site], upgrade)`, then the existing audit and one rendered review for that site (Q10 lets a review cover up to 10 sites, so a network's updated sites share one session).
4. Gate: automatic. When audit, content gate and rendered review all pass, the site deploys. Any failure halts that site and reports it. The human gate stays for new networks and for failures.
5. Deploy: the v2 deploy phase. Unchanged sites skip by hash. A new `drip_history` entry records what shipped.

## Renderer pin (the main problem)
SNS satellite-build/design.md:175-179: a site built on an older renderer halts `RENDERER_VERSION_MISMATCH` unless run on the old release (a checkout of that release) or an operator-approved upgrade. After the first renderer change, every maintenance update halts. Options:
- A: maintenance upgrades the site to the current renderer automatically, recorded as a `renderer_upgrade` intent. The same audit and rendered review that gate the update also gate the upgrade. Upgrades then spread across the network one site at a time, following the cadence, instead of all sites changing at once.
- B: build with the pinned release in a temporary checkout of that release. The live look never changes, but every maintenance run carries an old framework checkout, and fixes to the renderer never reach old sites.
A recommends A. It amends Q16 ("unless the operator upgrades"): the operator gives a standing upgrade for maintenance runs.

## Operator questions
- Q-a: are validated suggestions applied automatically, or does the operator pick them? Rec: automatic within cadence caps.
- Q-b: does a maintenance update deploy automatically when every automated gate passes? Rec: yes, human gate only on failure.
- Q-c: renderer on update: upgrade (A) or pinned old release (B)? Rec: A.
- Q-d: what starts a run: one command per network, or a schedule? Rec: one command, since the framework has no scheduler and the machinery stays.

## Pitfalls
- Refresh without rewrite changes page bytes. Anchor judgments bound to the body hash (SNS fixture-network F1) must be redone, which content-batch already does.
- A dilutor or authority swap is only safe from approved pools. Cadence already enforces this, so the apply step must not accept anything the cadence validator did not produce.
- Automatic deploy means a model-written page reaches a live site without a human reading it. The content gate and rendered review are the only checks.

## Precedent
Not searched in this pass. Static-site practice (scheduled content PRs merged after CI) matches "automatic when checks pass". The consultant is asked to name sources.
