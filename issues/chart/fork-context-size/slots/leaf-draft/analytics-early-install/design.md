# Design: analytics-early-install

## Binding decisions, verbatim

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Answer, part 1 (2026-10-04)

Operator: "24a | 25a | 26 - Analytics is usually added after the website goes live. Check that statement, because your answer mabe doesn't make sense? Challenge me, maybe I just don't understand it | 27a | 28 - look at my 26 question"

- 24a: test-verify route `substrate-coverage` = `[verify/substrate-coverage]`, content per left-merged "After rebuttals" X1. `r0-substrate-verify` names it. Fix `journey-strategy-audit.md:188,378` and `test-audit-journey-strategy/SKILL.md:262`.
- 25a: `fixture-evidence-review` names `route: invariant-adherence`, one injector test asserts it. Docs claim structural route resolution only.
- 27a: four entries in the analytics job, each provider file opens with a written guard on `container.type` that ends the step as not applicable and logs it. One sentence in `common-boilerplate.md:87`: an entry may end itself through its own written guard and must log that. Covers 9a `setup` and `prep/offer-reservation`.
- 26, 28: reopened by the operator. Checked against the blueprint (see Recheck).

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Final-shape check of 26b (2026-10-04)

Sources: slots/left-final-B.md, slots/left-final-C.md. 24a, 25a, 27a: no problems (C). Shape fixes accepted (A):
- Position: right after `analytics-apply-execute` in all four blueprints. Only local-business has `site-client-review`. Advertising: before `analytics-apply-verify`, which checks live tracking (`offer-import-verify.md:28-35,63-76`). emdash-cms attaches "after analytics-apply-execute" in national-brand, ecommerce and advertising: its attach point moves to after the new phase (B,C).
- ID record: the `execute` route gains `api/resolve-target` (produces the public IDs, `resolve-target.md:109,160`) and `output/write-deliverables` (writes `outputs.json`, `write-deliverables.md:141-157`). The gate `analytics-apply-output` already expects it (`verify-analytics-apply.js:93`). apply-config's ladder: `outputs.json`, then `analytics-apply-branch.json` / integrations ID, then committed sink (C P3, P4, B F3).
- Declined branch: when analytics is declined and no ID exists, the phase ends as not applicable under the 27a guard rule. No prompt, no failure. An elected install requires a valid ID (B F4, C P4).
- Bound offer runs: the phase ends as not applicable (hub owns BaseLayout, 16a). The per-offer privacy page stays in page assembly (C P5).
- apply-config is restructured for 27a: no nested invocation, final installation verification after consent and the applicable provider (B F5).
- The phase builds locally after install, then runs `verify-consent-lifecycle.js` and `verify-analytics-id.js` on the fresh build, then verifies the rebuilt preview (B F6, C P7).
- Event markup (`data-track-cta`, `data-cta-location`, `gtm.md:219-229`): one rule in component-build, read from `analytics_config_path` (C P6).
- Contract rows `local-business-website.md:1502-1503` and equivalents re-pair around the new phase. The install handoff carries dev-build-astro's required website inputs (`SKILL.md:113-127`) (C P9).
- Open: who publishes (Q29).

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Q29 round (2026-10-04)

Sources: slots/left-publish-request.md, left-publish-B.md, left-publish-C.md, left-publish-rebuttal-B.md, left-publish-rebuttal-C.md.

- (A,B,C) 29c: move `analytics-apply-preflight` and `analytics-apply-execute` before `page-assembly-prep` (local-business after `deployment-intake`, national-brand and ecommerce after `analytics-config`). GA4 `defaultUri` = the production URL. page-assembly-prep installs the analytics code with the real ID after layouts (single BaseLayout writer, 9a). Existing render, SEO and post-build checks see it, bring-up's first push publishes it. No install or publish phase.
- Evidence: preflight is `[api/check-credentials]` (env vars, integrations file). Execute uses the URL once, as `defaultUri` (`resolve-target.md:172`). The "live" criterion (`local-business-website.md:1433`) comes from optional GSC verification (`:1164`), whose subroutine is in no route, and contradicts its own `workers.dev` input (`:1428`).
- Cost (B, C agrees): national-brand and ecommerce must record an operator-confirmed production URL before the moved phases. local-business has it at `deployment-intake` (`:949,970-971`). `site_url` is optional in dev-build-astro (`SKILL.md:76-78`).
- emdash-cms attach in national-brand and ecommerce retargets to after `deployment-bringup`. local-business keeps its attach after `site-client-review`.
- Landing page: order unchanged. Its analytics phases are console imports into a shared container. The ID comes from the integrations file before the build (`advertising-landing-page.md:902-960,915`).
- Remove the `:1433` criterion and `:1164` prerequisite. Gate `analytics-apply-output` and contract rows move with the phases.
- Risk (C P7): real Google resources are created before the client sees the site.
- (C) Do not mix 29a and 29c across blueprints.
- Final-shape fixes that still hold: execute route gains `api/resolve-target` and `output/write-deliverables`; ladder reads `outputs.json`, then branch artifact/integrations ID, then sink; declined with no ID ends as not applicable; bound offers not applicable; apply-config restructured for 27a; event markup rule in component-build. Superseded by 29c: the install-phase position, its own build and checks, the emdash move to "after the new phase".

Presented: Q29 (29c consensus, 29a fallback). It replaces 26b if taken.

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Answer, part 3 (2026-10-04)

Operator, after asking whether the URL in GTM settings matters and how it fits the early code install, then "Consult with the consultant slots about this. I need the simplest, most elegant solution": "29c | 30a".

- 29c: as in the Q29 round above. Replaces 26b. Moving preflight and execute before page-assembly-prep, production URL as GA4 `defaultUri`, install with the real ID in page-assembly-prep after layouts, the listed cost, risk and surviving fixes.
- 30a: no preview-traffic handling. No host check in site code, no GTM trigger condition, no build switch, no GA4 filter step. Reports are read from launch day.
- Evidence (slots/host-merged.md, A,B,C): GTM sends no URL and GA4 `defaultUri` is an editable label, so an early production URL is safe. Preview visits are already counted today because execute precedes `site-client-review`. A site-side host rule can silently drop real visits (www vs apex) and stops the offer check when its `live_url` is workers.dev. GA4's hostname exclude filter (`contains workers.dev`) stays an optional manual step the operator can add on any later day.
- Reason: the exposure exists today, is small and dated before launch, and every guard adds a way to lose real data.

### Excluded here

- 24a: substrate-verify-route. 25a: extension-routes. 27a's boilerplate sentence: component-build-split (this leaf applies it to the provider entries).
- From the final-shape check, superseded by 29c: the install-phase position, its own build and checks, and the emdash move to "after the new phase". Q28 dropped.
- 26b: replaced by 29c.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- No Google, Cloudflare or deploy calls in this leaf. The execute subroutines' Google calls keep their shape. Only the URL value they receive and the route's subroutine list change. No live run: the change is route and blueprint composition plus site templates.
- Cheapest sufficient test: blueprint order and contract-row tests in contracts coverage, an injector test for the execute and page-assembly-prep routes, and a template build check on the existing analytics verifiers (`verify-consent-lifecycle.js`, `verify-analytics-id.js`) against a fixture site with a valid ID, a declined branch and a bound offer.
- Risk accepted by the operator (C P7): real Google resources are created before the client sees the site.

## Leaf architecture

Owned surfaces: `workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`, `extensions/emdash-cms/extension.md` attach points, `skills/arch-create-analytics-config/` execute route and SKILL.md, `skills/dev-build-astro/` analytics subroutines (`analytics/apply-config`, `analytics/consent-lifecycle`, `analytics/gtm`, `analytics/ga4-direct`), its page-assembly-prep route, and the component-build event markup rule.

Dependency: the page-assembly-prep route order is component-build-split's 9a order with the four analytics entries inserted right after layouts.

Exclusions: no host check, GTM trigger condition, build switch or GA4 filter (30a). Advertising order unchanged.

Line references were inspected at framework `89714d0ae`. origin/main was 26 commits ahead at handoff and none of those commits change the cited logic. If a line moved, find the same code by name.

Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/CHART.md`. Peer leaf review: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/leaf-review-B.md`, `leaf-review-C.md`. Tags (A), (B), (C) mark lines changed by that review.
