# Opening map: satellite-page-titles, slot A

Written blind before reading map-B.md and map-C.md. Read 2026-10-21. Paths under `.claude/skills/` unless absolute.

## Mechanism (better-than-training, inspected code)

- One source writes both defects: `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`. The home entry is a literal `display_title: 'Home'` (generateSitemap, the `pages` initializer). Every other entry gets `display_title: pickedRecord?.title ?? questionRecord?.question ?? topicName ?? titleize(rawSlug)`.
- `titleize(rawSlug)` is reached by every kind whose slug comes from `slugify(<sourced name>)`: `provider_review` (providerNames), `service_city` (serviceCities) and `geo_cluster` (geoScopes), plus slug-pool kinds. `slugify` lowercases and replaces every non `[a-z0-9]` run with `-`, so "Arōe Health" becomes `ar-e-health` and titleize gives "Ar E Health". City and geo names with "St.", hyphens or accents lose them the same way. So #327 is one instance of a class: display_title rebuilt from a slug when the sourced name is on hand.
- Flow: `write-satellite-content/scripts/prepare-briefs.ts` sitemapFields sets brief `title: page.display_title` (new pages only; an existing page keeps its frontmatter `title`); `assemble-page.ts` writes frontmatter `title: brief.title`; `dev-render-satellite/scripts/site-dist.ts` collectSources passes `page.fm.title`; `render-page.ts` heroModule prints it as the H1 and the head prints `<title>` as `title | businessName`. Brief `proper_noun_allowlist` and schema `name` are also built from the title. `workflow/scripts/record-satellite-write-stage.ts` buildChrome (seed site) writes `footer_line: home.display_title + ', written in ' ...`, so the seed footer reads "Home, written in ...".
- `write-review-copy/SKILL.md` rule "Titles are never edited ... the satellite frontmatter `title`" confirms the reporter: the fix must be at the source, not in review.
- Renderer versions are frozen per site (`render-sites.ts` RENDERER_VERSION 1.8.7, renderers/<version>/). A renderer edit needs a new frozen version, and existing sites keep re-rendering with their recorded version. So a renderer-only fix does not repair existing networks either.
- The persona (`arch-define-entity/scripts/generate-persona.ts`) is generated before the sitemap in the network-plan loop (`arch-plan-satellite-network/scripts/network-plan.ts`, persona then loadPersona). It carries `business_name`. generate-sitemap's `PersonaRef` currently picks only `persona_id` and `brand_archetype`.

## Forks

1. Home title source. Options:
   - a. Sitemap home `display_title` = `persona.business_name` (widen PersonaRef, read it in loadPersona). Every consumer (brief, frontmatter, H1, schema, seed footer) gets the site name. Cost: the head `<title>` becomes "Name | Name", so the renderer must drop the suffix when the title already equals businessName, which means a renderer freeze (1.8.8). Changes the byte-freeze sitemap fixture (`test/fixtures/byte-freeze/partner_business.sitemap.json`).
   - b. Renderer-only: on the home page, H1 and `<title>` use `ctx.businessName`. One file, but frontmatter, schema `name`, allowlist and footer keep "Home", and it fixes only fresh sites anyway (frozen versions). Leaves two truths.
   - c. A model-written home headline (writer sets the title). Adds a model input, conflicts with "titles never edited" and with the deterministic sitemap; invites per-run variance.
   - Pick: a. It removes the placeholder at its single source. Sibling distinctness then rests on unique `business_name`, which #322 (chart satellite-identity-spread) owns.
2. Scope of the provider fix: provider_review only (#327 as written) or every sourced-name kind (`provider_review`, `service_city`, `geo_cluster`). Pick: the class. The expression becomes "the sourced name when the kind has one, titleize only for slug-pool slugs". Same line, same test, removes the next report about "Hastings On Hudson".
3. Slug transliteration ("Arōe" to `aroe-health` instead of `ar-e-health`). Changing `slugify` changes URLs and record-joint keys for any replanned network and is not in the destination. Pick: off route, recorded with reason; a separate report if wanted.
4. Existing networks. prepare-briefs keeps an existing page's frontmatter title and renderers are frozen, so a fix reaches only newly planned sites. Repairing live networks (apollo-house) is consumer-repo work. Pick: off route; the brief says so plainly so nobody expects a rerun to repair old pages.
5. A guard (audit check that display_title equals provider_name, or that no H1 is "Home"). With the source fixed, the bad value cannot be produced; a checker adds a second copy of the rule. Pick: no new checker; the leaf's own tests prove the generator.

## Practitioner questions

- Should the home H1 equal the `<title>`? Common SEO practice (Google Search Central title-link guidance) is a descriptive, unique `<title>` per page and one clear H1; site name alone as the home title is normal. A "Name | Name" title is a known anti-pattern (duplicated brand). Tier: model-knowledge plus Google's title-link doc https://developers.google.com/search/docs/appearance/title-link (not re-fetched this pass; consultants may confirm).
- Does `business_name` exist on every persona at sitemap time? Yes in the plan loop; the shared draw preview passes `persona` directly (GenerateInput comment), so the widened PersonaRef must be supplied there too. Open for the plan.

## Pitfalls and what removes each

- Duplicate brand in `<title>`: done-criterion on the home head; renderer freeze 1.8.8 in the same leaf.
- Byte-freeze fixtures and seeded digests change: update the fixture with the reason in the same diff; check whether `seedDigest` or any draw uses display_title (it should not; Open for the plan).
- Collision with #343 (duplicate H1, body `# ` heading): #343 is outside this chart. Option 1a leaves heroModule untouched, so a later #343 fix that moves the body H1 into the hero composes with it. Option 1b would edit heroModule's title source and collide.
- #323's "differs between siblings" depends on #322's unique business_name. Not a blocked-by (independent outcomes); the chart records the owner.

## Split

One issue `satellite-page-titles`, one leaf: sitemap display_title from sourced names (home = business_name; provider_review, service_city, geo_cluster = their source name) plus the home `<title>` suffix rule and renderer freeze. Both reports share one function and one test file; two leaves would duplicate planning and review for a few lines. Sources #323 and #327 on that leaf.
