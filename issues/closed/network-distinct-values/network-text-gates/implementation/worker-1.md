---
unit: U1
leaf: network-text-gates
commit: ca0245d027
status: green
---

# Worker 1 report — U1: collector extension + CSS rule + request lib + gate module

Changed files and reasons:
- .claude/skills/_shared/libraries/design-review-request.ts (new): ReviewRequest, REVIEW_REQUEST_SCHEMA, mergeReviewRequest moved verbatim from check-site-design.ts:46-82 (D8); check-site-design.ts untouched per do-not list.
- .claude/skills/_shared/libraries/site-design.ts: checkPackageCssContent(packageDir, pkg) added (D9) — content decls walked via postcss from the declared stylesheet, every <style> block and every style attribute in pkg.chrome + pkg.templates; values judged by postcss-value-parser (glyph-only strings after unescaping, counter()/counters(), quote keywords, non-external url(), none|normal pass; everything else refuses); validateSitePackage appends its violations; SITE_PACKAGE_TEXT_REPEAT rule text replaced and SITE_PACKAGE_CSS_CONTENT rule line appended per brief.
- .claude/skills/_shared/libraries/network-text/index.ts: CollectArgs gains requiredSiteIds?: ReadonlySet<string>; collectOne computes required = args.requiredSiteIds?.has(siteId) === true, ORs it into live and emits failures when emitsFailure || required (D3); photo-alt field gains ' p=<page> placement=<placement> target=<target>' (R1 locator).
- .claude/skills/_shared/libraries/network-text/gate.ts (new): builtSiteIds, gateNetworkText, gateReport, designReasonsForSite, writeDesignRequests per brief interface (designReasonsForSite uses the brief's 2-arg signature, which supersedes the plan's 3-arg one); required = workedSiteIds ∪ writable ∪ built; dossier stand-in / unparseable input failure per D4; package-manifest input failures via resolveRendererVersion + hasSitePackage; carrier-filtered chromePairs per the verify-network pattern; packageViolations = checkPackageCssContent over compared sites with manifests, unparseable manifests routed to inputFailures (collector-emitted row reused); writeDesignRequests is the only write (C6).
- package.json: skills:typecheck file list gains network-text/gate.ts and design-review-request.ts.

Tests run:
- akrogon run-check --name u1-collector -- bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts → 16 pass / 0 fail (check u1-collector: 0)
- akrogon run-check --name u1-css -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts → 34 pass / 0 fail (check u1-css: 0)
- akrogon run-check --name u1-typecheck -- bun run skills:typecheck → exit 0 (check u1-typecheck: 0)
- Ad-hoc smoke (not a §7 check): gateNetworkText/gateReport/designReasonsForSite/writeDesignRequests exercised on a synthetic 2-site network; report lines, reason strings, pairs and write routing matched D5/D6.

Known limitations:
- No committed test imports gate.ts this wave; its semantics are verified against plan/brief text and the ad-hoc smoke only — wave-2/3 units exercise it through render-sites/prep/--network.
- gateReport 'other' lines follow the spec's 'owner=<owner>: <why>' shape literally, so plan/renderer entries read e.g. 'owner=plan: owner=plan'.
- Manifests that fail parse on a required site reuse the collector's emitted 'unparseable' failure; the explicit push for non-required unparseable manifests is dead code per the brief's 'simplest' note (required ⇒ live ⇒ collector already emits).

Unverified criteria:
- Criterion 3 (gate.ts exists with exported interface): verified by typecheck + ad-hoc import smoke, not by a §7 check.
