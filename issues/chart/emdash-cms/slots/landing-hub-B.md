Paths: `S` = `.claude/skills/`, `E` = supplied EmDash clone. These are proposed conventions, not existing capabilities.

### Q1. First versus later offers

**O1, recommended:** one named landing workspace per client. Its resolved artifact root holds the client landing repo. Offer deliverables retain `[project]` directories. Record hub repo/Worker/domain/site identity plus offer slug in the handoff before build/deploy prep. Resolve first/join from that explicit binding and verified setup state, never domain guesses. `advertising-landing-page.md:7–9` declares named scope; `S/dev-build-astro/SKILL.md:16–21` requires the resolved artifact-root output path.

First offer uses the Taken bootstrap. Later offers use an isolated worktree/local static review build, then merge only their files into the hub. Never run static bringup, domain cutover, setup, whole-site Access gating or site import against the live hub. This needs early deploy/analytics contributions as well as the existing extension after analytics. Extension phases alone cannot repair earlier destructive actions (`issues/chart/extension-routing/CHART.md:3–5`; blueprint:149–175).

Add-offer sequence: reserve routes against entries, variants, legal paths and redirects; merge compatible code; wait for successful Builds deployment; create missing additive schema through REST; upload media; POST draft entries; record IDs/revisions; compare signed previews against the approved static offer; publish with recorded revisions; verify anonymous pages and warm sitemap/cache. Persist a receipt and reconcile interrupted creates before retrying. Reuse equal schema definitions, fail conflicting ones. Never replace shared block allowlists or mutate existing entries. APIs: `E/docs/src/content/docs/reference/rest-api.mdx:137–150`; content creation `E/packages/core/src/astro/routes/api/content/[collection]/index.ts:41–49`; preview `E/docs/src/content/docs/guides/preview.mdx:8–17`. Changed seeds do not migrate live schema (`E/docs/src/content/docs/deployment/schema-evolution.mdx:14–21`).

Full fidelity comparison covers the new offer and variants. Also smoke-test existing offers and shared services after deployment. A shared code deployment cannot honestly guarantee zero effect from new-offer-only checks.

### Q2. Isolation

**O2, recommended:** `src/offers/<slug>/` owns layout, components, styles, tokens and variant manifest; `public/offers/<slug>/` owns assets/fonts. Thin explicit routes select that bundle and its entry. Namespace CSS variables, keyframes and font-family names; scope selectors beneath an offer root. Load only that offer's stylesheet/fonts, without global resets or cross-offer client navigation. Preserve token values, asset hashes and narrowly normalized HTML plus visual evidence, not literal equality between static and SSR output.

Variants live beneath `/<offer>/v/<variant>` and read the same entry with code-owned overrides (scope Taken). Namespace block slugs too. A shared `pages` block picker still exposes allowed types across offers: namespacing prevents collisions, not editor isolation (`E/docs/src/content/docs/reference/field-types.mdx:538–576`). This needs explicit acceptance or an offer-aware picker restriction.

### Q3. Shared boundaries

**O3, recommended:** share landing domain, admin, sitemap and one landing GTM/GA4 setup. Keep the website a separate deployment/CMS. Do not invent a homepage from the first offer.

Keep legal copy/routes per offer unless explicitly approved as identical. Merge forms declarations without dropping other offers, with distinct source paths and provider-key env names (`S/dev-build-astro/subroutines/finalize/forms-declaration.md:51–59`). Share consent only for identical purposes/vendors.

Namespace analytics resources and filter triggers by offer path; include offer/variant IDs in conversions and preserve tracking parameters. Existing analytics execution reuses exact names without updating definitions, so blindly rerunning it can reuse wrong triggers (`S/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md:90–135`). Adapt later-offer preflight/execute before claiming compatibility. Final ad URLs must be known before analytics planning.
