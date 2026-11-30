# Brief: seed-fits-emdash

## What

- Bucket collection names (`.claude/skills/dev-build-emdash/scripts/lib/route-families.ts`, bucket list): keep the full joined name when it is at most 63 characters; otherwise use the family schema slug plus the bucket's last parent segment. When that name clashes with another bucket or is still over 63, the scan reports `COLLECTION_SLUG_TOO_LONG` naming the bucket and its parent; any other `toSchemaSlug` failure reports `COLLECTION_SLUG_INVALID` with its message. convert-fit surfaces both before seeding. No bucket ever falls back to the family collection name. The 63 bound is one exported constant in kit `schema-slug.ts`.
- Bucket labels (`build-seed.ts`): in a family with more than one bucket, the root bucket (empty parent) keeps the family label and every other bucket is labelled `<family label>: <parent path>`.
- SEO rows (`lib/offer-content.ts` `buildPageEntry`, `build-seed.ts`): the SEO row and entry id use the collection the entry is stored in.
- Page kind options (`build-seed.ts`, the options and the default): read from the kit label catalogs (`kit/emdash/labels/{en,hr}.json`) through `labelFor`; the Croatian words stay for `hr`, English sites get `standard` and `landing`.
- Supports (`lib/block-mapping.ts`): routed collections get `["seo", "revisions", "drafts"]`; the site collection keeps `[]`. This also reaches offer collections add-offer creates on filled sites. The two test seed patches that added drafts and revisions (`patchSeedSupports` in `test/client-acceptance.test.ts`, `seedPatch` use in `test/content-update.test.ts`) are deleted.

## Why

Deep parent paths give bucket names EmDash refuses at applySeed, after `seed --validate` passed (#885). Every bucket of a family shows the same admin label (#890). Bucket pages lose their meta description because the SEO row is keyed by the family collection (#886). English sites show Croatian page-kind options (#897). Client saves go live with no draft or history (#898).

## Done-criteria

1. Converting a fixture family whose joined bucket name is over 63 characters seeds a bucket named `<family>_<last parent segment>`; a fixture whose shortened names clash (or stay over 63) stops at convert-fit with `COLLECTION_SLUG_TOO_LONG` naming the bucket; a bucket whose parent has a character the schema slug rule refuses stops with `COLLECTION_SLUG_INVALID`; no seed collection is named after its family in place of a failing bucket. Proof: the route-bucket and convert-fit tests in `dev-build-emdash/test`.
2. In the emitted seed, a multi-bucket family's root bucket carries the family label, every other bucket `<family label>: <parent path>`, and no two collections share a label. Proof: `dev-build-emdash/test/build-seed.test.ts`.
3. After fill-local, a bucket entry's stored SEO description equals its data file's meta description, and two entries with the same slug in two buckets keep their own descriptions. Proof: `dev-build-emdash/test/fill-local.test.ts` or `build-seed.test.ts` (fails on main).
4. An English fixture seeds kind options `standard`, `landing` with `standard` as the default; a Croatian fixture seeds `standardna`, `odredišna`. Proof: `build-seed.test.ts` (fails on main for English).
5. Routed collections in the emitted seed carry `["seo", "revisions", "drafts"]` and the site collection `[]`; client acceptance, content update and add-offer run on the emitted seed with no seed patch, and an offer collection add-offer creates carries the same supports. Proof: `client-acceptance.test.ts`, `content-update.test.ts`, `add-offer.test.ts`, `add-offer-publish.test.ts` in `dev-build-emdash/test`.
