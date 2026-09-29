# Consult C: content transfer and component fields (2026-09-29)

Paths: framework relative to `.claude/`; EmDash docs `docs/src/content/docs/...` (clone at `scratchpad/em/repo`).

## 1. Deterministic transfer

Pure script: the static build output is typed data. `src/data/pages/<route>.json` and `src/data/<family>/<slug>.json` are composition-data-v1 (`dev-build-astro/kit/contracts.md:9-32`): `sections[id] = {component, parseStatus, blocks[], props...}` with parser outputs whose shapes are fixed per role (`_shared/schemas/section-shape-contract.ts:3-129`, 13 roles). `src/data/shared/navigation.json`, `site-chrome.json`, `meta-lookup.json` are canonical JSON (`prep/shared-data-prepass.md:31-37`). Images are `{slot, src, alt, source}` under `public/` (`contracts.md:293-332`). `.page-bindings.json` gives route to data file. A script maps all of it to seed JSON: pages to `content.pages[]` with a `blocks` array, families to their own collections, nav to `menus`, chrome to `settings` plus a widget area, meta to per-entry SEO. The only model step is the one-time block schema approval (K4 in map-C). Markdown fields go through `markdownToPortableText` (`packages/core/src/client/portable-text.ts:179`), also script.

Paths into remote D1, verified:

- A confirmed: `emdash seed` writes only a local SQLite file (`reference/cli.mdx:82-99`, `--database`, `--uploads-dir`); `$media` must be public http(s), not localhost or private (`cli.mdx:695-701`).
- Wizard seed applies schema on first request but content only when the admin ticks sample content (`deployment/cloudflare.mdx:107`, `themes/seed-files.mdx:625`); media by URL only (`seed-files.mdx:467`).
- `wrangler d1 execute DB --remote --file` of a local dump is documented for schema promotion (`deployment/schema-evolution.mdx:81, 106-107`) but carries no R2 bytes and local media rows point at local storage.
- `emdash site import <file> --analyze` then `--plan <digest> --confirm` with `--url --token` imports model, content, revisions, settings and media bytes into an empty site (`cli.mdx:578-640`, `guides/site-transfer.mdx:8-10, 35, 78-80`). Needs an admin token and an empty target.
- `emdash content create <collection> --file x.json --slug s` and `emdash media upload f --alt` per record (`cli.mdx:277-295, 465-475`), or the REST equivalents (`reference/rest-api.mdx:81-104`). Fully scriptable, N calls.

Recommendation: seed locally with `emdash seed --uploads-dir` into SQLite plus local media, boot the site locally, `emdash site export --output site.emdash`, then `site import` into the deployed Worker after setup. Two resumable, digest-checked commands, media included; the local SQLite doubles as the verify database (map-C G5). Cost: a local Node run of the project. Failure points: target not empty, plan digest drift, 50 MiB upload cap, external-provider media not copied. Fallback: `content create` loop with `media upload` id patching. Wizard seed is worst: a human checkbox and public image URLs.

## 2. Excluded prose

The boundary already exists and is mechanical. Writer files end with `<!-- METADATA -->` followed by `## SEO Principles Applied` (the twelve-principle table quoting page text) and `## Handoff Notes` (`write-content/kit/templates.md:95-120, 422`). Extraction truncates at the delimiter, with fallback headings `SEO Principles`, `Handoff Notes`, `Writing Notes` from `_shared/constants/metadata-boundary.json` (`phases/content-extraction.md:172`). So `src/data/**` holds no writer metadata by contract; transfer from `src/data`, never from markdown.

Internal fields that do reach `src/data` and must not become EmDash content: `component`, `content_source`, `parseStatus`, `order`, `background`, `shape`, `sectionId`, `pageType`, `source` on images (`contracts.md:114-196`). Compositions carry `rationale`, `dataSource`, `propsSource` (`design-create-compositions/kit/contracts.md:27, 74-76`) and never enter the seed. Frontmatter keys (`created`, `skill`, `status`, `business`) stay out. Exclusion is a fixed allowlist: per role, `component_props` in `section-shape-contract.ts` names the content fields; everything else is layout or provenance.

## 3. Component-to-field mapping

One-to-one works for the 13 roles: `hero` (eyebrow, heading, subheadline, body, ctaText, ctaHref, image), `cta`, `section-intro`, `body-prose`, `callout`, `faq` (items[] question/answer), `process-steps`, `stats`, `list-items`, `related-links`, `child-listing`, `client-gallery`, `service-area-grid`. Each becomes an EmDash block type whose fields are the role's `component_props`, with arrays of scalars as `repeater` (allowed sub-fields: string, text, url, number, integer, boolean, datetime, select, image; `reference/field-types.mdx:530`) and prose as `portableText`. Blocks may hold scalar, text, selection, Portable Text, image, file and repeater fields, not reference, json, slug or nested blocks, max 100 per page (`field-types.mdx:574-576`).

Where it breaks: (a) repeater rows cannot hold `portableText`, so `faq.answer`, `process-steps.description` and `list-items.description` lose markdown unless stored as `text` (plain) or each item becomes its own block; (b) `related-links`, `child-listing` and `service-area-grid` are canonical-inventory projections (`dataSource` from navigation-spec-v1), which are `reference` fields in EmDash terms and references cannot live inside blocks, so they stay code-rendered from menus or the collection query, not editable blocks; (c) generic `blocks[]` sub-arrays with mixed `shape` values inside a section have no typed home and must be flattened into ordered sibling blocks; (d) `client-gallery.images[]` maps to a repeater of `image`, fine, but alt text has no admin input on entry image fields (GH #2943).

The mapping should be a versioned kit schema generated from `section-shape-contract.ts`: one row per role with EmDash field types, plus a per-project delta for novel props (`contracts.md:36-55`). Novel components are the only model decision, recorded once as a schema row.

## 4. Forks reshaped

- runtime-shape Q2: unchanged (convert after), but the transfer step becomes a script in dev-build-emdash, not a model pass; the model only approves the block schema.
- content-model: fixes the shape as role-derived block types plus code-rendered inventory sections; adds the repeater/portableText limit as a design constraint.
- media: resolved by site import (bytes travel in the package); the `$media` public URL problem and the throwaway static deploy as image host become unnecessary.
- verification: the local seeded SQLite from step one is the verify database; diff against static `dist/` remains.
- editor-access and attach point: site import needs the admin token, so the admin claim must precede content import; which strengthens rebuttal R1.
