# Route families

## Question
Are route families configurable, never overwriting prerender=false?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- (C) [map-merged](../slots/map-merged.md)
- Fit round 2026-10-16 [fit-merged](../slots/fit-merged.md) Q2: stop inferring collections from directory names; one classification feeds write-profile, build-seed and route cache rules, which today each hold their own products/categories rule (`write-profile.ts:50,526-534`, `build-seed.ts:294-296`); an SSR route (`prerender = false`) is never overwritten (A,B,C).
- SSR status feeds the classification before any write (B rebuttal F2): a family selected for conversion whose route is SSR is a refusal, not a quiet keep. The staging `put` also refuses any write over a `src/pages/**` file with `prerender = false` or an unreadable `prerender`, as a backstop (C). The plan also covers root `[slug]`, home, sitemap and offer slug collisions (B).
- Kept routes that import replaced files (C rebuttal, consistent with B): a kept static route the converter adapts (`rewriteStaticRoute` non-null, `write-profile.ts:287-338`) and that is listed in `.page-map.json` converts, because crawl-compare checks every page-map route (`crawl-compare.ts:9-28,230-265`). A kept route that is SSR, or that imports BaseLayout or chrome without being adapted, is refused with the route named.
- Slots differ on where "keep this family static" is declared: B, an explicit project list of families to convert; C, a template composition makes a collection plus a new optional convert input `preserve_families`; A, the template rule with products and categories kept as the kit's built-in static families and no new input.

## Taken
Operator 2026-10-16: "1a |"

Q1, 1a: the tool derives which families become collections from what the site already holds, with no new setting. Reason: no per-site list to keep right on every conversion and rerun, and the fit check already looks inside every route it replaces. Binding:
- One classification, computed once and read by the fit check, write-profile, build-seed and route cache rules (today separate rules at `write-profile.ts:50,526-534` and `build-seed.ts:294-296`). A family with a template composition (`templateType` equal to the family) and a `[slug].astro` route becomes a collection. Products and categories stay the kit's static storefront families. A family whose route is SSR (`prerender = false`) is kept untouched. A templated family whose route is SSR, a `[slug]` family with no template, and a template with no matching route are fit findings. (A, with B's SSR-first rule and C's template rule)
- The plan also covers root `[slug]`, home, sitemap and offer slug collisions (B).
- The staging `put` refuses any write over an existing `src/pages/**` file whose `prerender` is `false` or unreadable, as a backstop to the classification (C).
- A kept static route that imports a replaced file (BaseLayout, chrome) converts only when the converter adapts it (`rewriteStaticRoute` non-null, `write-profile.ts:287-338`) and it is listed in `.page-map.json`, which crawl-compare checks (`crawl-compare.ts:9-28,230-265`); otherwise it is a fit finding naming the route (C, B).
- Foreclosed: directory-name inference; an explicit per-project conversion list (B); a `preserve_families` convert input (C).
