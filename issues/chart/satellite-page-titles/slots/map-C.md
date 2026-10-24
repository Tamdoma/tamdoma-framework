# Territory map C: satellite-page-titles

Slot C, blind. Read 2026-10-21. Tier key: operator = INTAKE.md words; better-than-training = live code read this session; model-knowledge = general practice, no source read.

## F: how titles flow today

- F1 One string does four jobs. Sitemap `display_title` -> brief `title` (`prepare-briefs.ts:271` `sitemapFields`, also hub children `:843`) -> frontmatter `title` (`assemble-page.ts:544`, writer cannot change it) -> renderer `source.title`, which becomes the hero H1 (`render-page.ts:271` `heroModule`), `<title>` as `title | businessName` (`:449`), and `og:title` (`:457`). Fixing the source fixes all four; fixing any one consumer leaves the others wrong. [better-than-training, paths above]
- F2 #323 root: home entry is hardcoded `display_title: 'Home'` at `generate-sitemap.ts:582` in `buildPages`. Nothing downstream invents it. [better-than-training]
- F3 #327 root: `generate-sitemap.ts:650` falls back to `titleize(rawSlug)`; for `provider_review` the real name sits unused in `providerNames[index]`, written two lines later as `provider_name` (`:652`). `titleize` (`:212`) and `slugify` (`:208`, `[^a-z0-9]+` -> `-`) cannot recover casing, "&", periods, or accents. The information is lost at the slug, so no smarter `titleize` can fix this. [better-than-training; operator INTAKE #327]
- F4 Same lossy pattern, other kinds: `service_city` stores `city` and `geo_cluster` stores `geo_scope` on the same record (`:654-657`) but their `display_title` still comes from `titleize(slugify(...))`. Intake only names `provider_review`. [better-than-training]
- F5 `display_title` consumers beyond F1: renderer breadcrumbs via `titleByPath` (`site-dist.ts:802`, used `render-page.ts:307-314`; root crumb is hardcoded "Home" at `:309`, unaffected), drip cadence titles and dedupe (`write-satellite-publish-cadence/scripts/run-drip-cadence.ts:166,465`), dilutor-fit subject fallback (`arch-discover-providers/scripts/build-pools.ts:765`), cross-site title uniqueness (`_shared/scripts/site-draws.ts:565`). Site nav does not read it; nav uses `chrome.nav_labels` (`site-dist.ts:761-770` region, `runPipeline`). The #327 "nav text" claim is stale for header nav, live for breadcrumbs and hub-child links. [better-than-training]
- F6 The sitemap generator cannot see the site name today. `PersonaRef = Pick<Persona, 'persona_id' | 'brand_archetype'>` (`generate-sitemap.ts:26`) and `loadPersona` (`:292`) strip everything else. `business_name` exists on the persona (`arch-define-entity/scripts/generate-persona.ts:120,424`, pattern `:182` allows `A-Za-z0-9 &',.-`, no accents) and the renderer already loads it (`site-dist.ts:761`). One inline caller constructs the narrow ref by hand: `_shared/scripts/site-draws.ts:639`. [better-than-training]
- F7 `validateSitemap` (`generate-sitemap.ts` `validateSitemap`, wrapped by `sitemap-contract.ts:7` `parseSitemap`) checks kinds, parents, depth, and presence of `provider_name`, but never that `display_title` matches any sourced name, and never that home is not "Home". `parseSitemap` is also the loader for existing sitemaps, so any new invariant there runs against old artifacts on every load, not only at generation. [better-than-training]

## D: material forks

### D1 Provider_review display_title source (#327)

- O1 At `:650`, use `providerNames[index]` when `page_kind === 'provider_review'`. Removes the lossy reconstruction where the source exists. No schema, slug, or renderer change. Breaks nothing downstream; every consumer in F1/F5 gets the right name at once.
- O2 Fix downstream only (brief or renderer prefers `provider_name`). Sitemap, breadcrumbs, drip dedupe stay wrong. Rejected: guards the symptom, keeps bad data as the contract.
- O3 Improve `titleize`. Impossible per F3.
- Sub-fork D1a, scope of the class: O1 only, or also `service_city` -> `city` and `geo_cluster` -> `geo_scope` (F4), same expression, same reasoning. Widening changes visible titles on two more kinds that no intake verified; narrowing leaves two known-wrong titles shipping. Operator decides; code cost is identical.
- Sub-fork D1b, enforcement: generation-only (O1), or also an invariant in `validateSitemap` (`provider_review` implies `display_title === provider_name`). The invariant also catches the appended-page path (`site-draws.ts:268` sets `display_title: idea.title` with no provider check), but per F7 it makes every existing network's sitemap fail to load until regenerated. That is a migration decision, not a bug-fix detail.

### D2 Home page real name source (#323)

- O1 Sitemap from site identity: widen `PersonaRef` to include `business_name`, validate it in `loadPersona`, fix the inline caller (F6), set home `display_title` to it at `:582`. Deterministic, differs per sibling as far as persona draws differ. Costs: H1 repeats the header brand text (`render-page.ts:222`) and `<title>` becomes `Name | Name` (`:449`) unless D3 also moves. Brief title and proper-noun allowlist get the real name for free.
- O2 Sitemap from `niche` + `geography.city` (already in `GenerateInput`, no contract change). Fails the intake test: siblings share niche and city, so H1s match across the network again, only with a longer string. [operator INTAKE #323 expected behavior]
- O3 Content weave: writer supplies the home headline, e.g. an evidence-draft field consumed by `assemble-page.ts` the way `meta_description` already is (`:545`). `page-kind-home.md` already makes the writer open with a site-specific hero tied to `editorial_identity.site_reason`, and #343 shows writers already emit a real headline in the body. Costs: new schema field, a uniqueness and non-generic check somewhere in verify, non-deterministic titles, and the sitemap/brief still say "Home" until assembly, so F5 consumers keep the generic value.
- O4 Renderer: `heroModule` uses `ctx.businessName` (already loaded, `site-dist.ts:761`) for `pageKind === 'home'`. Smallest code, but needs a new frozen renderer version to reach any site, leaves sitemap, briefs, `<title>`, and breadcrumbs saying "Home", and hides bad data behind a render special case forever. Also edits the file the in-merge satellite-viewport-fit leaf freezes from, so its freeze number must sequence after that merge.
- O5 Headline from chrome `strapline` or `editorial_identity.site_reason`. Strapline is nullable and site_reason is a sentence, not a headline. Weakest source.

My read: O1 is the only option that gives every consumer in F1/F5 one sourced, per-site name with no new field and no freeze. Its real cost is D3, not the widening.

### D3 One string or split fields

Today one string is nav-adjacent label, H1, `<title>` stem, and `og:title` (F1). Keeping one string (D1 O1 + D2 O1) forces `Name | Name` in the home `<title>`. Options: O1 accept it; O2 renderer special-cases home `<title>` to the business name alone (one branch in `renderPage`, but pulls in a freeze); O3 split the contract into separate display/H1/title fields across sitemap, brief, frontmatter, and `PageSource` schemas. O3 is the correct long-term shape for SEO (H1 and title tag want different text) but is a multi-schema change far past this chart's destination. Practitioner note [model-knowledge]: a homepage `<title>` is normally the brand alone or brand plus a short descriptor, and the H1 may be the brand or the main offer; duplicating the brand on both sides of the separator adds nothing and wastes the title's working length.

### D4 Slug transliteration

#327 also leaves ugly slugs (`ar-e-health` from "Arōe Health") because `slugify` (`:208`) treats accents as separators. O1 leave slugs, fix only titles: URLs stay stable, nothing else moves. O2 normalize (NFKD, strip diacritics) inside `slugify`: better URLs, but `slugify` also builds `service_city`, `topic_cluster`, `geo_cluster` slugs and `site_id` (`:746`), feeds pool matching (`:579`) and slug-keyed ordering (`seededParentOrder`), and changes the URL of every affected page in any regenerated network, an SEO redirect event with no redirect mechanism in this repo. Not needed for the destination, which is about rendered names. Recommend O1 here; transliteration is its own chart with a URL-stability probe first.

### D5 Existing networks

Code fixes change only newly generated sitemaps. Existing networks keep wrong values frozen in `sitemap.json`, briefs, evidence, page frontmatter, and `02-schema/schema.json` (INTAKE #327 lists the five places and the hand-fix workaround). O1 new-networks-only plus an operator rerun note; O2 a repair pass that rewrites the derived artifacts from `providers.json`/`persona.json` and re-runs finalize and content-verify. O2 is real work with its own checkable outcome; do not fold it silently into a code leaf. Frozen renderer versions are not a blocker for D1/D2 O1, since neither touches the renderer; they are a blocker for D2 O4 and D3 O2.

## Q: questions

- Q1 Is `business_name` guaranteed unique across sibling sites in one network, or only usually? If not guaranteed, D2 O1 needs the existing cross-site title check (`site-draws.ts:565`) confirmed to cover home, or home H1s can still collide. [probe before handoff]
- Q2 Does `02-schema/schema.json` `name` derive from `display_title` or from the provider record? INTAKE #327 says it carried the wrong spelling; I did not read the schema generator. If it reads the provider record, that artifact self-heals and the D5 repair list shrinks.
- Q3 For D1a, are `city` and `geo_scope` values display-ready (casing, accents) in their pools, the way `providers.json` names are? If a pool stores slug-like values, sourcing titles from them changes nothing visible.
- Q4 What should the home `<title>` be once the H1 is the business name: brand alone, brand plus niche/city descriptor, or unchanged duplication? This is an SEO/operator call (D3), and it decides whether the renderer enters scope at all.
- Q5 Should any new sitemap invariant (D1b) apply on load to existing networks, accepting that old sitemaps stop loading until regenerated?

## R: pitfalls and removers

- R1 Fix lands, old networks still render wrong names, chart judged failed. Remover: D5 stated in the leaf brief as new-generation-only, plus the operator rerun step named, not implied.
- R2 Invariant added to `validateSitemap` breaks loading of every existing sitemap (F7), including update/replay paths. Remover: generation-side assertion or test only, unless Q5 is answered yes with a migration plan.
- R3 Home `display_title` becomes the business name and a cross-site uniqueness or footprint check now sees ten "real" titles that were previously all "Home" and possibly exempt or deduped. Remover: Q1 probe; done-criterion renders two sibling fixture sites and asserts different H1s.
- R4 `PersonaRef` widening breaks the inline preview caller (`site-draws.ts:639`) and any test constructing `GenerateInput.persona`. Remover: done-criterion runs the sitemap generator's existing tests plus a preview-draw test; the type error will name every caller at typecheck.
- R5 Provider names with "&" or accents now flow into YAML frontmatter, breadcrumbs, and allowlists for the first time. Frontmatter is written via `serializeMarkdownDocument` and parsed by the renderer's own line parser (`site-dist.ts` `parseFrontmatter`), which strips one quote layer. Remover: done-criterion includes a fixture provider named with "&", an accent, and mixed case, checked in the rendered H1, `<title>`, and breadcrumb, not only in `sitemap.json`.
- R6 Assuming `titleize` kinds are only these two. `about`, `contact`, `service`, `blog_post`, `thank_you` also title-ize pooled slugs (`:650`, thank-you at `buildPages` end). Those slugs come from curated pools, so the output is plausibly intended; a class-wide ban on `titleize` would break them. Remover: change only kinds that carry a sourced name field (D1/D1a).
- R7 Renderer route chosen late (D3 O2) collides with the satellite-viewport-fit freeze on version number, not just file text. Remover: sequence any renderer leaf after that merge and take the next freeze number from the merged tree.

## Collision with seed 343

Recorded, not planned. #343 is duplicate H1s (body `#` heading plus hero H1) and section-id headings on home pages. D1 and D2 O1 do not collide: they change what the hero H1 says, not how many H1s exist. Two interactions to keep visible: (1) after D2, a home page can pass "H1 is not Home" while still showing two H1s, so any done-criterion here must assert on the hero H1 text specifically, not on H1 count, or it silently absorbs #343; (2) D2 O3 and #343's local workaround (move the body's first `#` into the hero) are the same mechanism, so if A picks O3 the two works must be reconciled before either is planned.

## Split or not, and recommended leaves

#323 and #327 are one destination (titles come from their sourced names, not from slugs or constants) but two different code paths, two different risk profiles, and one has a settled answer while the other has an open fork (D2/D3). Keep them in one chart, split into two leaves, and do not hold the settled leaf for the unsettled one.

- L1 (from #327, D1 O1, plus D1a if Q3/D1a says yes): `generate-sitemap.ts` sources `provider_review` `display_title` from `provider_name`. Checkable alone: generated sitemap for providers with "&", accents, and mixed case has `display_title === provider_name` on every `provider_review` page, and one rendered fixture page shows that name in H1, `<title>`, and breadcrumb (R5). No dependency on L2.
- L2 (from #323, D2 once A picks; recommend O1): home `display_title` is the site's sourced name, with the `PersonaRef` widening and inline-caller fix (F6, R4). Checkable alone: two sibling fixture sitemaps have different home titles, neither is "Home", and a rendered home page's hero H1 equals that title. No dependency on L1; both touch `generate-sitemap.ts` at distant lines (`:582` vs `:650`), so parallel work merges cleanly in text, but they share one test surface, so the second to land re-runs the first's tests.
- Not a leaf now: D3 O2 home `<title>` shape (Q4) and D5 O2 repair of existing networks. Each becomes a leaf only if A/operator chooses it; the `<title>` one depends on L2 and on the viewport-fit merge (R7), the repair one depends on both L1 and L2.

Evidence basis: INTAKE.md (operator, read 2026-10-21); the five live-surface files, `prepare-briefs.ts`, `assemble-page.ts`, `page-kind-home.md`, and the greps cited inline (better-than-training, read 2026-10-21); seed 343 file (operator-reported, unverified, read 2026-10-21); homepage title practice in D3 (model-knowledge, no source read).
