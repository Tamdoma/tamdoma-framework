# Intake: emdash-section-data

## Scope

Every static section of a page converted to EmDash reaches its block with its own data. One destination: both reports are silent losses on the same seed path.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1068
- GitHub: Tamdoma/tamdoma-framework#1069
- Operator: door message 2026-12-15 (switch-on)

## Source: Tamdoma/tamdoma-framework#1068

# EmDash conversion drops the related-links and service-area-grid item arrays, so their links never reach the converted block

Source: Tamdoma/tamdoma-framework#1068
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1068

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Code read on main 2026-12-14. The EmDash block map lists `related-links` and `service-area-grid` in `TEXT_ONLY_ROLES` with `ROLE_LEAF_DROPS` (`.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts:125-131`, applied in `roleFields` at `:147-160`). Their collection item leaves are lifted to top-level fields and `*href` / `*links` are dropped. The generated rows in `.claude/skills/dev-build-astro/kit/emdash/block-map.json` hold related-links {heading, intro, title, content} and service-area-grid {eyebrow, headline, subhead, county}. Conversion's `mapRowFields` (`.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts:152-175`) reads only top-level names from the static section data. That data holds the lists under `items[]`, so no item, link or county list reaches the block. No handler for either role was found in the dev-build-emdash scripts or the emdash kit that refills the lists from menus, collections or code.

Proven: the arrays are left out of seed data. This rests on a code read plus the in-memory conversion run recorded for `child-listing`, which goes through the same branch (issues/chart/update-dropped-paths/slots/signposts-research-B.md E2). Not proven: a visible loss on a rendered page for each surface. Compare fails a compared route only when the rendered links or text differ (`.claude/skills/dev-build-emdash/scripts/lib/compare.ts:544-548,752-763`).

## Location

dev-build-astro EmDash block map (`generate-emdash-block-map.ts`, `kit/emdash/block-map.json`) and dev-build-emdash conversion (`scripts/lib/offer-content.ts`). Affects any static section bound to `related-links` or `service-area-grid` on a site converted to EmDash.

## Reproduction

Not run end to end. Read the files above. In-memory: map a section with that role through `loadMergedBlockMap → buildPageEntry → blockToSectionProps` and inspect the block's fields.

## Expected behavior

Not provided.

## Urgency

A converted site's related links and service-area county links may be missing from the EmDash block. On compared routes the conversion fails at compare instead of shipping. Known workaround: none on EmDash. Static builds are not affected.

## Suspected cause

Agent view. The text-only carve-out assumes the list data reaches EmDash from menus, collections or code (header `generate-emdash-block-map.ts:27-32`). Commit f226dcbc1e restored it under review F6. No code supplying that data was found, and `blockToSectionProps` in `kit/emdash/adapters.ts` passes only block fields. service-area-grid items carry a list of links per county (`design-create-components/libraries/canonical-sections/service-area-grid.md:39`). A repeater cannot hold that directly, because EmDash 1.0.1 forbids nested repeaters and json block fields.
Files read: the generator, block-map.json, offer-content.ts (`mapRowFields`, `buildPageEntry`), adapters.ts, pattern-emdash-sections.astro, section-shape-contract.ts (both roles).
Not inspected: a rendered converted page for either role.
Related reports: Tamdoma/tamdoma-framework#1064 (the same carve-out for `child-listing`, charted in issues/chart/emdash-listing-links, which keeps these two roles out of scope). Searches on Tamdoma/tamdoma-framework, state all, limit 8: "related-links emdash" and "service-area-grid emdash" found only #1064 and unrelated closed reports.

## Source: Tamdoma/tamdoma-framework#1069

# EmDash seed looks up template sections by content_mapping while extraction keys them by consumer id, so two sections sharing one mapping seed no blocks

Source: Tamdoma/tamdoma-framework#1069
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1069

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

dev-build-astro's template extraction writes each section's data under its consumer id (`sections[<consumer_id>]`, `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` consumer resolution and entry writes). The EmDash seed's `buildPageEntry` (`.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts`) looks a section up by `content_source ?? content_mapping ?? role` and skips the section without a message when that key is missing. Fixture `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-consumer-override-two-instances/compositions/service.json` has two sections, consumers `cta-top` and `cta-bottom`, both with `content_mapping: "cta"`. A replay on main c42e7ae519 (passing `doc.sections` as the section container) seeded zero blocks for both. Fixture `pass-template-shared-source-whole-source` seeded only `cta` of `service-body`, `intro-again` and `cta`. The first seeded block was then paired with the wrong section id by position in `.claude/skills/dev-build-emdash/scripts/fill-local.ts` (`collectSectionIds`).

Seen while charting issues/chart/emdash-listing-links (leaf review 1, finding F1, slots/leaf-review-1-B.md). That chart's leaf `template-section-source` makes template paths read `sections` and excludes this lookup.

## Location

dev-build-emdash seed (`scripts/build-seed.ts` template loops, `scripts/lib/offer-content.ts` `buildPageEntry`), fill-local section id pairing.

## Reproduction

Replay the two named extraction fixtures through `parseTemplateComposition`, the kit block map, `mapSectionsToSchema` and `buildPageEntry` with `doc.sections` as `dataSections`. Frequency: every template page whose composition gives a section a consumer id different from its mapping.

## Expected behavior

Not provided.

## Urgency

Those sections are missing from the converted EmDash page, and fill-local can write content into the wrong block. Compare fails a compared route when rendered text differs. Known workaround: none.

## Suspected cause

Agent view. Two keys for one section: extraction uses the consumer id and the seed uses the mapping. The pairing in fill-local is positional, so a skipped section shifts every later pairing. Files read: the composition fixture, `buildPageEntry`, `collectSectionIds`. Not inspected: whether custom page compositions use consumer ids that differ from their mapping. Related reports: Tamdoma/tamdoma-framework#1064 (same seed path, different cause). Searches on Tamdoma/tamdoma-framework, state all, limit 8: "consumer_id content_mapping emdash" found none, and "buildPageEntry consumer" found only #886 (unrelated, closed).

## Source: operator door message 2026-12-15 (switch-on)

Okay, I just pulled a batch of four issues. We need to chart them out. Full autopilot mode. The consultant is already active in this tab. When you're done, run Akrogon next.

## Agent findings

- No seed holds a decision heading (door-open seed scan 2026-12-15T09:48Z: none).
- All named code is unchanged on origin/main 4b52ec7220.
