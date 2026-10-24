# Design: sourced-page-titles

## Binding decisions, verbatim

From issues/chart/satellite-page-titles/forks/deployed-titles.md, Taken (A's pick under autopilot, 2026-10-21):

- 1a. In update mode, each drawn page whose slug the deployed snapshot sitemap holds takes the snapshot's recorded `display_title` before any consumer reads the drawn sitemap; fresh pages and fresh sites get sourced names. The drift check is unchanged. Reason: it removes the halt for every title change without weakening drift detection, and keeps sitemap, schema and link plan consistent with what is deployed. Rejected: 1b exempt display_title from checkDrift (two truths on deployed sites, exemptions in three files); 1c keep the halt (every live network's drip stops). Binding: a done-criterion replans a snapshot recorded by the old generator (home "Home", a titleized provider) and completes without PLAN_DRIFT, keeping the recorded titles.

From issues/chart/satellite-page-titles/forks/home-title.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1 1a: network-plan sets the drawn home page's `display_title` to the final persona's `business_name` (subject to deployed-titles: a snapshot-covered home keeps its recorded title) before the written sitemap is built from the drawn one, so placement, dilutors, links, schema and the written sitemap read one value. The standalone generate-sitemap CLI keeps its structural placeholder; it has no production caller. Rejected: brief-level title (sitemap, schema, anchors and footer stay "Home"); renderer-only brand (upstream stays "Home", fresh sites only); model-written headline (new field and checker, collides with #343's mechanism); niche plus city (identical across siblings).
- Q2 2a: the renderer omits the ` | businessName` suffix when the title equals businessName; a new frozen renderer version (1.8.8) carries it. Rejected: accept "Name | Name"; split H1 and title fields across schemas.
- Standing dissent: B prefers a home-only suffix rule over the equality rule; C offered an optional PersonaRef name so the CLI matches.

From issues/chart/satellite-page-titles/forks/provider-titles.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1 1a: provider_review, service_city and geo_cluster take display_title from provider_name, city and geo_scope; slug-pool kinds keep titleize. Reason: same expression, the destination says titles render as sourced names, and output changes only where titleize was lossy. Rejected: provider only (leaves the same defect on city and area pages).
- Q2 2a: generation-side only; no validateSitemap invariant. Rejected: loader invariant (breaks loading existing sitemaps).
- Standing dissent: B keeps provider-only scope as written in #327.

Off route for this leaf (CHART.md Off route): slug transliteration; repair of already-deployed networks; the standalone CLI home title; #343 duplicate H1 and section-id headings; sibling-unique `business_name` (#322, chart satellite-identity-spread).

/home/ivan/.akrogon/releases/92dddada7b2d0a1b37fcb3b1bce9993d535bb62b/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: proof is the existing bun:test suites beside the changed scripts (arch-plan-satellite-network/test network-plan and site-draws-preview tests, arch-differentiate-satellite-anatomy/test, write-satellite-content/test for prepare-briefs and assemble-page, dev-render-satellite/test), run by the repo's `checks`. Each criterion gets the cheapest test at the script boundary: run the planner on a temp artifact root built from existing fixtures; run prepare-briefs and assemble-page on that output for criterion 4; for criterion 5 execute the frozen `renderers/1.8.8/` bundle (the same frozen-execution path `test/record-expectations.ts` uses) on a temp fixture holding a home page whose title equals its business name, a provider page with "&" and an accent, and a page with a different title, and read the resulting HTML. An expectation hash alone does not prove criterion 5. (A,B) No model or outside call is involved, so nothing is recorded. Criterion 3 is a bug fix in the sense of the standing rule: its test fails once the title change lands without the carry and passes with it. Expected values are read from the fixture inputs (persona, providers, pools), never from a hand-copied list. No new machinery is built.

Expectation fixtures: the renderer-expectation seed is rebuilt by the live planner (`test/fixture-ctx.ts` buildFixtureSites through `run-fixture-network.ts`), so this leaf's plan-side titles change seed schema payloads and breadcrumbs and therefore dist bytes for every frozen version. Re-recording `test/fixtures/renderer-expectations/<version>.json` for older versions through the existing writer (`test/record-expectations.ts --record`) is allowed and expected when that seed input changes; the frozen `renderers/<version>/` directories up to 1.8.7 are never edited. Other byte-freeze fixtures whose titles change are re-recorded through their writers with the reason in the commit. (A,C)

## Leaf architecture

Owned surfaces:

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` generateSitemap: the drawn page `display_title` uses `provider_name`, `city` or `geo_scope` for those three kinds; the existing chain (`pickedRecord?.title`, `questionRecord?.question`, `topicName`, `titleize(rawSlug)`) stays for the others. The home literal stays as the generator's structural placeholder.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` planSites, one title step after the final persona is drawn (`drawPersona`, including its one redraw) and before the value that becomes `state.drawnSitemap` and the written `sitemap` spread from it: (A,C)
  - in update mode, when `draw.snapshot` holds a snapshot sitemap, every drawn page whose slug that sitemap holds takes its recorded `display_title`, the home page included;
  - otherwise the drawn home page's `display_title` becomes `personaDoc.business_name`;
  - so placement inputs, `allocateEligibleDilutors`, `allocateSiteLinks`, `renderSiteSchema`, the staged file and `checkDrift` all read one title. The preview (`_shared/scripts/site-draws.ts` previewSiteDraws) is not changed for this step.
- Dilutor fit, decided: fresh-run fit binding (`dilutor-contract.ts` pagesHash and fitInput, `assertFitCurrent` under the fresh branch of planSites, producer `arch-discover-providers/scripts/dilutor-fit.ts` boundFitInput) hashes preview titles on both sides, so the home page is judged with the structural placeholder on both sides and stays consistent; update runs skip that gate. A not-yet-deployed network whose `dilutor-eligibility.json` was recorded before this change halts `PLAN_FIT_STALE` on its next plan because preview provider titles changed; the remedy is the existing dilutor-fit rerun, accepted and named in the implementation report. Hash and drift checks are unchanged. (A,B,C)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` renderPage: `<title>` omits ` | businessName` when `source.title` equals `ctx.businessName`; `og:title` and the hero H1 are unchanged. `render-sites.ts` RENDERER_VERSION and `.claude/skills/dev-render-satellite/modules.json` `renderer_version` both become 1.8.8, then `freeze-renderer.ts` freezes `renderers/1.8.8/`; frozen versions up to 1.8.7 are untouched. (A,C)
- Tests beside those scripts, and fixture inputs they need (for example a provider name with "&", "." and an accent in a temp providers.json).

Consumers whose preconditions change, checked here:

- `write-satellite-content/scripts/prepare-briefs.ts` sitemapFields copies `display_title` into new briefs and `assemble-page.ts` writes it as frontmatter `title`; criterion 4 proves that link for a fresh home and provider page. Its existing-page branch keeps frontmatter titles, so deployed pages are unaffected. The fixture network's recorded pages (`run-fixture-network.ts` execWeaveCopy) keep `title: Home` and are not proof of criterion 4. (A,C)
- `_shared/scripts/site-draws.ts` collision titles add every sitemap `display_title`, so an appended idea whose title equals a business name or provider name is rejected `TITLE_COLLISION`. This is accepted behaviour; no change.
- `arch-plan-satellite-network/scripts/link-allocator.ts` anchorText reads `display_title` only for an exact-match anchor; `schema-mapper.ts` pageTokens exposes it to templates that bind `page.display_title` (info-home, local-qa-home, review-home in `arch-discover-page-schema/templates/`), while partner-business-home binds `persona.business_name` already. Both receive the sourced name on fresh sites and the recorded title on deployed ones. (A,B,C)
- `workflow/scripts/record-satellite-write-stage.ts` buildChrome builds the seed-site footer from the home `display_title`. Open for the plan: check whether the seed sitemap it reads is regenerated by this change and record the answer in the plan. (A,B)
- `write-review-copy` forbids title edits; unchanged.

Exclusions: no change to `slugify`, slugs or `url_path`; no `validateSitemap` invariant; no edit to frozen renderer versions; no edit under `issues/`; the generate-sitemap CLI is not changed.
