# Intake: website-url-rule

## Scope

Tamdoma/tamdoma-framework#620, split out by A at the mirrored-seeds-617-630 opening map (2026-11-13, autopilot; issues/chart/mirrored-seeds-617-630/slots/map-merged.md, Split adopted). Handed by the operator's 2026-11-13T20:29:43Z changed list. Destination and grouping: pending map by fresh A.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#620 (moved from issues/chart/mirrored-seeds-617-630/INTAKE.md, 2026-11-14)
- Operator: 2026-11-13T20:29:43Z, door t3k, changed list (form-delivery signposts `## Needs`, C1)

## Source: Tamdoma/tamdoma-framework#620

# Website URL rule change: every URL flat or at most 2 levels, no /services/ prefix; old 3-level combo exception is written in 5 places

Source: Tamdoma/tamdoma-framework#620
URL: https://github.com/Tamdoma/tamdoma-framework/issues/620

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

The operator set a new URL rule for every website buildout blueprint (2026-11-12):

1. Every URL is flat or at most 2 levels deep. No URL has 3 levels.
2. The `/services/` prefix is removed from the URL structure. A service page is `/<service>/`, not `/services/<service>/`.
3. A page that used to be third level, such as a service in a town, is `/<service>/<town>/` (preferred) or `/<service>-<town>/`. Example: `/botox/summit-nj/`, never `/services/botox/summit-nj/`.

The framework states the opposite today: local sites get 2 levels with a 3-level exception for SERVICE-LOCATION and SERVICE-AREA-COMBO pages under `/services/<service>/<town>/`, national sites get 3 to 4 levels, e-commerce 3 to 5. In the Buffalo Exterminators project the approved IA followed the old rule and produced 64 three-level URLs (`/services/<pest>/<town>-ny/`, `/services/commercial-pest-control/<slug>/`).

## Location

Paths are under `.claude/` in the consumer repo (vendored release d44697f320ba). Found by two read-only searches; lines marked (checked) were opened by the filing agent.

Rule text (the same rule is written in 5 places and must change together):
- `skills/arch-create-ia/kit/contracts.md:68-74` "URL Depth Rules" table; `:20-21` template registry "(PLB, 3-level URL)", "(SAB, 3-level URL)"
- `skills/arch-create-ia/kit/process-local.md:115` "All URLs max 2 levels except combo pages (3 levels allowed)." (checked); `:134` checklist; `:31,38,81,88` combo pages "(3-level URLs)"
- `skills/arch-create-ia/subroutines/structure/url-design.md:22-27` "Local (max_depth: 2, exception: 3)", example `/services/botox/summit-nj/`; `:29-38` national and e-commerce depths
- `skills/test-audit-deliverable/libraries/rules/architecture.md:39-42` audit rule "URLs max 2 levels (except combo pages = 3 levels allowed)", High severity (checked)
- `skills/_shared/libraries/r1-r7-execution-method.md:164` (also `:82,150,197`)

`/services/` prefix as a rule:
- `skills/arch-create-ia/subroutines/mapping/plb-locations.md:52-65,72-74` and `mapping/sab-service-areas.md:71-92`: "`/services/[service-slug]/` (flat structure)", combo example, "3-level URL allowed"
- `skills/arch-create-ia/kit/process-local.md:25-26,75-76,146`: services are direct children of `/services/`; category hubs at `/services/<category>/`
- `skills/arch-create-ia/libraries/location-page-guide.md:49-55`: "create a 3-level SERVICE-LOCATION page: `/services/{service}/{city}/`"
- `skills/arch-create-ia/kit/architecture-template-physical-location-business.md:36-40`, `architecture-template-service-area-business.md:38-42`, `subroutines/output/site-tree-diagram.md:58-79`: trees with `/services/[slug]/`

National and e-commerce depth:
- `workspaces/website/blueprints/national-brand-website.md:698` "Deeper URL hierarchy (3-4 levels vs 2-3)" (checked)
- `workspaces/website/blueprints/ecommerce-website.md:709,717` "max 3-5 levels"
- `skills/arch-create-ia/kit/process-national.md:16,129-136,155`; `subroutines/mapping/solution-hierarchy.md:56,111`
- `skills/arch-create-ia/kit/process-ecommerce.md:16,36-42,127,159`; `subroutines/mapping/product-catalog.md:92,119`; `libraries/ecommerce-ia-guide.md:21-28`
- `workspaces/website/blueprints/local-business-website.md` has no depth number; it delegates to arch-create-ia (`:332,711`)

Downstream templates and examples that carry the old pattern:
- `skills/test-audit-technical-seo/kit/schema-recommendations-template.md:168-171,185,215-218` (`[site-url]/services/[service-slug]/[city-slug]/`); `libraries/site-architecture-guide.md:19-20,55-63` (allows 4 levels, flags only 5+)
- `skills/write-content/kit/templates.md:17`, `kit/quickref.md:90`, `subroutines/prep/init-manifest.md:135`, `subroutines/prep/extract-unit-specs.md:346,399` (`route: /services/[slug]/`)
- `skills/design-create-compositions/SKILL.md:311-335`, `kit/contracts.md:281-319`, `subroutines/prep/page-planner.md:143-241`
- `skills/dev-build-astro/libraries/content-separation-patterns.md:36,112-173`, `subroutines/prep/shared-data-prepass.md:87-129`, `subroutines/phases/whole-skill-default.md:388,1048`
- `workflow/scripts/run-batch-lane-trace.ts:104,110,302` (writer prompt "under route /services/<unit_id>"), `run-unit-outcome-proof.ts:168,223-224`, `run-extract-worker-reads-proof.ts:150-151,253`, `run-internal-gate-function-proof.ts:363-364`
- `skills/_shared/scripts/batch-size-fit.ts:146-160`: `routeParent` groups batch siblings by parent route; with flat service URLs all service pages share parent `/`
- Fixtures and tests containing `/services/` routes: about 447 files under `hooks/`, 157 under `skills/dev-build-astro`, 31 `test-audit-technical-seo`, 18 `test-verify`, 16 `design-create-compositions`

Satellite network (separate system, decision needed): `skills/arch-differentiate-satellite-anatomy/url-rules.md:15-17` "must not exceed depth 3", `data/sitemap.schema.json:80,109`, `scripts/generate-sitemap.ts:811,832`, `test/acceptance.test.ts:106`; consumers assume depth-2 pages exist (`workflow/scripts/lib/satellite-trial-cases.ts:23,58-61`, `run-satellite-live-replay.ts:485-503`).

## Reproduction

Run `arch-create-ia` for a local business with service-by-town pages. The IA places them at `/services/<service>/<town>/` and reports them as "the allowed exception". Every run.

## Expected behavior

One URL rule for all website buildout blueprints (local, national, e-commerce): flat or at most 2 levels, no `/services/` prefix, service-by-town at `/<service>/<town>/`. The IA skill, the architecture audit rule pack, the technical SEO templates, the writer route templates and the proof scripts all state and check the same rule.

## Urgency

Operator-requested rule change. Until it lands, every new website IA follows the old rule and has to be corrected by hand through a business record (workaround used in Buffalo Exterminators: `/.spec/shared/business/goals/url-structure.md` plus an IA revision). The architecture audit pack also passes 3-level combo URLs.

## Suspected cause

No defect. The rule is written by hand in five places plus templates, so the change needs one source or a coordinated edit.
Open points the change must settle:
- Whether `/services/` stays as a hub page URL only, and where category hubs (`category_hub_pages`, `/services/<category>/`) go when services are top level.
- Top-level `/<service>/` slugs share one namespace with every other root page; the IA URL-uniqueness check must cover collisions.
- Whether `/locations/<city>/`, `/near/<town>/` and `/service-areas/<area>/` keep their prefixes (they are already 2 levels).
- How deep national solution/feature and e-commerce catalog URLs flatten.
- Whether the satellite network (depth cap 3, depth counted with home = 0) is in scope.
- "Levels" means path segments in arch-create-ia (`/services/botox/` = 2) but depth with home = 0 in satellite code; the new rule should name one count.
View: reporter (rule) and agent (locations).
Files read: the lines marked (checked) above; all other locations come from two subagent searches of the vendored copy under the consumer repo's `.claude/`, not the destination source.
Not inspected: `.claude/docs`, `.claude/shared`, `.claude/schemas`, `.claude/guides`, `.claude/agents`; individual fixture files; `data/parent-child-rules.json`; the IA URL-uniqueness implementation.
Related reports: none found. Searched Tamdoma/tamdoma-framework, author reports since 2026-11-10 (limit 30) and query "URL depth levels", all states, limit 8.
