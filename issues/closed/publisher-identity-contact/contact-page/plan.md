# Plan: contact-page

Direct synthesis (debate off). Brief plus locked design plus live surfaces. Design wins on conflict; none found.

## Read-first

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/parent-child-rules.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`
- `.claude/skills/write-satellite-content/SKILL.md` (dispatch table)
- `.claude/skills/arch-discover-page-schema/mapping.json`
- `.claude/skills/arch-discover-page-schema/process.md`
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
- `.claude/skills/dev-render-satellite/templates/context.ts`
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`

## Decisions

- D1: contact slug allocation lives in `network-plan.ts`. It pre-scans every read-only peer sitemap for contact slugs (same pre-scan shape as the identity reservation), then draws one slug per affected site without replacement from the niche contact pool in config order under the network seed. It passes each site's slug into the sitemap step; `generate-sitemap.ts` uses the passed slug for its single contact page instead of drawing. Missing pool halts `CONTACT_POOL_MISSING`, short pool halts `CONTACT_POOL_TOO_SMALL`; both name pool path, required count, available count.
- D2: variant pair allocation lives in `network-plan.ts` with the same shape. Pair list is the ordered cross product of field profiles by layouts (minimum 3 profiles by 2 layouts, 6 pairs). Peer pairs are reserved first by reading peer contact briefs; affected sites draw without replacement in config order under the network seed; the pair persists in the plan record and the contact brief. A network larger than the pair count halts naming both numbers. Same inputs rerun to same pairs.
- D3: thank-you page is a sitemap entry with `page_kind: thank_you`, slug fixed `thank-you`, nested under the contact page URL (depth 1), `noindex: true`. Fixed slug is safe because it is unique within each site. Copy is written per site from the brief like any page.
- D4: `noindex` is an optional boolean on sitemap page entries. `site-dist.ts` drops noindex entries from `sitemap.xml` and nav (nav stays depth-0 filtered; noindex filter is explicit, not implied). `PageSource` gains `noindex`; `render-page.ts` emits `<meta name="robots" content="noindex">` when set.
- D5: the contact form is a renderer module `contactForm(thankYouRoute, profile, layout)` emitting `<form method="get" action="<thank-you route>">`. No input, select, or textarea carries a `name`. Fields use `required` and typed inputs for browser validation. No script tag, no third-party URL. The writer emits invitation copy only; existing `assertNoRawHtml` already blocks authored form HTML.
- D6: `footerModule` gains the contact URL (resolved in `site-dist.ts` from the sitemap contact page) and emits a contact link in both footer variants (grid, default) on every rendered page, including thank-you and 404 since they share the module.
- D7: pair data flows brief to renderer. `page-brief.schema.json` gains `contact_pair: {field_profile, layout}` on contact briefs in initial and update briefs; `prepare-briefs.ts` writes it; `site-dist.ts` `collectSources` joins it by slug into `PageSource`; `render-page.ts` renders the form only when `pageKind` is contact and the pair is present, halting otherwise.
- D8: schema mapping gains contact cells for info_or_blog, review_or_comparison, local_qa mapping to a plain `ContactPage` template without NAP, and thank_you cells for all four site types mapping to a plain `WebPage` template. partner_business contact mapping is untouched. New template files live beside existing ones.
- D9: `thank_you` enters the shared kind vocabulary in one pass: `satellite-vocabulary.ts` `PAGE_KINDS`, `content-weaver-contract.ts` `CANONICAL_PAGE_KINDS`, `page-frontmatter.schema.json` kind enum, new `page-kind-thank-you.md` subroutine, dispatch row in `write-satellite-content/SKILL.md`, brief preparation, assembly, verification. Grep for kind enumerations per the doc-gate lesson; no second stale list survives.
- D10: `page-kind-contact.md` becomes conditional: `nap-block`, `hours`, `map-placeholder` required only when `entity_intake` holds real business facts; otherwise anatomy is a short invitation plus a response note with no reply-time promise, no email, no phone, no address. Copy follows the brief `editorial_identity` (already in schema; editorial-identity merged).
- D11: `build-pools.ts` sizes the contact pool to the sum of contact pages across the network (one per site), not the largest single-site need.
- D12: renderer freeze is last. Bump `RENDERER_VERSION` from 1.1.0 to 1.2.0, run `freeze-renderer.ts` after all renderer edits. Existing build records keep their recorded version via existing `resolveRendererVersion`; no migration.
- D13: the e2e test is one file, `dev-render-satellite/test/contact-page-e2e.test.ts`, running pool build then plan, write, assemble, render, build on a fixture network with one site of each type plus one read-only peer. It asserts criterion 8 verbatim. Temp output goes under `os.tmpdir()` via `mkdtempSync` (no predictable tmpfile). Update plan on an existing network adds no contact page.

## Needed interfaces

- `drawContactSlugs(poolSlugs: string[], peerSlugs: Set<string>, siteIds: string[], random: () => number): Map<string, string>` in network-plan; halts per D1.
- `drawContactPairs(peerPairs: Set<string>, siteIds: string[], random: () => number): Map<string, ContactPair>` where `ContactPair = {field_profile: string, layout: string}` keyed `profile:layout`; halts per D2.
- `ContactPair` persisted on the plan record per site and on the contact brief as `contact_pair`.
- `PageSource` gains `noindex: boolean` and `contactForm: ContactPair | null`.
- `PageContext` gains `contactUrlPath: string`.
- `contactForm(thankYouRoute: string, pair: ContactPair): string` in render-page; escapes the route via `escAttr`.
- Sitemap page entry gains optional `noindex: boolean`; schema const unchanged at 0.1.0 with an added optional property.

## Acceptance criteria

1. Contact in page mix (count 1), allowed kinds, parent `/` for the three editorial types. Planner allocates contact slugs without replacement with peer reservation; missing or short pool halts naming pool path, required, available. Pool build sizes contact to network sum.
2. Renderer emits the form from planned data; writer writes no form HTML. `method="get"`, action is the site thank-you route, no named fields, empty query on submit. `required` plus input types; no script, no third-party URL.
3. Every `sitemap.json` holds a thank-you entry (`page_kind: thank_you`, `noindex: true`, parented to contact); `sitemap.schema.json` gains `noindex`. Renderer excludes noindex from `sitemap.xml` and nav, emits robots meta. Per-site copy. `thank_you` admitted through vocabulary, weaver kinds, frontmatter schema, `page-kind-thank-you.md`, briefs, assembly, verification.
4. Footer links the contact page on every page, every variant, every site.
5. Variant pairs are (field profile, layout): at least 3 profiles each with a message field, at least 2 layouts. Allocated without replacement with peer reservation, persisted in plan and brief (initial and update). Network larger than pair count halts naming both numbers. Rerun is identical.
6. Contact anatomy conditional on `entity_intake`; otherwise invitation plus response note, no reply-time promise, no email, phone, or address. Copy follows brief identity. Schema mapping covers new contact and thank_you cells without halt; partner_business keeps its mapping.
7. Renderer version bumped and frozen; existing build records keep recorded version.
8. E2e test per D13 passes; run output under OS temp dir; implementation report records command, exit result, path.
9. Configured `checks` pass.

## Ordered checklist

1. C1: `arch-differentiate-satellite-anatomy/data/page-mix-tables.json` adds contact (1,1,default) to the three editorial types.
2. C1: `arch-differentiate-satellite-anatomy/data/parent-child-rules.json` adds `contact: /` to the three editorial types.
3. C1/C3: `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` admits contact and thank_you kinds, consumes the planner-passed contact slug, emits the nested thank-you entry with noindex, halts per D1.
4. C3: `arch-differentiate-satellite-anatomy/data/sitemap.schema.json` gains optional `noindex` and the `thank_you` enum value.
5. C3: `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` gains `thank_you`.
6. C1/C5: `arch-plan-satellite-network/scripts/network-plan.ts` draws contact slugs (D1) and pairs (D2) with peer reservation; persists both.
7. C1: `arch-discover-providers/scripts/build-pools.ts` sizes contact pool to network sum (D11).
8. C3/C5: `write-satellite-content/scripts/content-weaver-contract.ts` gains `thank_you` canonical kind.
9. C3: `write-satellite-content/data/page-frontmatter.schema.json` gains `thank_you` kind.
10. C5: `write-satellite-content/data/page-brief.schema.json` gains `contact_pair`.
11. C3/C5: `write-satellite-content/scripts/prepare-briefs.ts` writes `contact_pair` on contact briefs (initial and update) and prepares thank-you briefs.
12. C3: `write-satellite-content/scripts/assemble-page.ts` and `verify-network.ts` admit `thank_you` through existing flows.
13. C6: `write-satellite-content/subroutines/targeted/page-kind-contact.md` conditional anatomy (D10).
14. C3: `write-satellite-content/subroutines/targeted/page-kind-thank-you.md` new subroutine (per-site copy, no NAP, never hosts body link).
15. C6: `arch-discover-page-schema/mapping.json` plus new contact templates (3) and thank-you templates (4) per D8.
16. C2/C3/C4: `dev-render-satellite/templates/context.ts` gains `contactUrlPath`; `render-page.ts` gains contact form module (D5), noindex meta (D4), footer link (D6).
17. C2/C3/C4: `dev-render-satellite/scripts/site-dist.ts` resolves contact URL and thank-you route, joins pair, filters noindex from sitemap.xml and nav.
18. C7: `dev-render-satellite/scripts/render-sites.ts` version bump; `freeze-renderer.ts` run last (D12).
19. C8: `dev-render-satellite/test/contact-page-e2e.test.ts` new test (D13) with fixture contact pool coverage.
20. C9: `bun run hooks:parity && bun run contracts:verify`.

## Docs affected

- `write-satellite-content/subroutines/targeted/page-kind-contact.md`: rewritten to conditional anatomy per D10.
- `write-satellite-content/subroutines/targeted/page-kind-thank-you.md`: new subroutine per checklist 14.
- `write-satellite-content/SKILL.md`: dispatch table gains the thank-you row; kind lists (if any) gain thank_you.
- `arch-differentiate-satellite-anatomy/SKILL.md`: kind and page-mix claims updated only where they enumerate contact or thank_you coverage.
- `arch-discover-page-schema/process.md`: mapping and error-code claims updated only where they enumerate covered cells.
- No human operator doc changes; no skill gains or loses a route.

## Verification

- `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` passes; output dir under `os.tmpdir()` recorded with command and exit result in the implementation report.
- Rerun determinism asserted inside the e2e (identical pairs and slugs on repeat run).
- Negative cases asserted inside the e2e: missing contact pool, short contact pool (fails at pool build), network larger than pair count, each halting with its named error.
- Manual spot check on one rendered site: contact page holds `<form method="get">` with zero `name=` attributes, action equals the thank-you route; thank-you page carries robots noindex and is absent from `sitemap.xml`; footer on five sampled pages (home, contact, thank-you, one depth-1, 404) links the contact page.
- `bun run hooks:parity && bun run contracts:verify` passes.

## Open limitation

Readers who submit correction, removal, or privacy requests get silence; the form sends nothing and no inbox exists. The operator kept QU-O1 with this recorded.

## Dependency and credentials

- `editorial-identity` is merged, so no execution ordering remains; contact copy reads the brief `editorial_identity` already in schema.
- `one-client-link` overlap (footerModule, frozen version) is integration work, not a dependency: whichever lands second rebases onto the other's frozen version and footer.
- Credentials: none. No env check applies.

## Scope lock

Newly planned networks only. Update plans keep existing sitemaps and recorded renderer versions until a separate migration is settled.
