# Seeded collections fit EmDash (#885 #886 #890 #897 #898)

## Question

The seed step names one EmDash collection per URL parent ("bucket"). Today it builds each bucket's name, admin label and SEO row from the family instead of the bucket, writes Croatian page-kind words on every site, and leaves drafts and history off. This round settles how names, labels and the kind words are made, and whether drafts go on.

### 1 · How is a bucket collection named when the joined name is longer than EmDash allows?

EmDash 1.0.1 refuses any slug over 63 characters at applySeed, but its `seed --validate` skips that check, so the failure shows up late, in fill-local. Example: `condition_location_` plus a long multi-segment parent.

Research: better-than-training · emdash 1.0.1 `schema/registry.ts:2341` and `seed/validate.ts:180-196` (C, read 2026-11-28) · core refuses >63, validate misses it · made the length check ours. Inspected · `lib/route-families.ts:323-329,785-788` (B) · `schemaSlugOf` swallows the slug error and falls back to the family name, so a failing bucket silently shares the family collection · made "no silent fallback" part of every option.

- **1a (recommended)** Keep the full joined name when it fits. When it does not, use the family slug plus the last parent segment. If that clashes with another bucket or is still too long, convert-fit reports `COLLECTION_SLUG_TOO_LONG` before seeding. The reporting site converts. Existing sites keep their names.
- **1b** Never shorten. Too long is always a convert-fit finding. Smallest code, but the reporting site cannot convert.
- **1c** Shorten and add a hash on a clash. Always converts, but adds a hash naming mode editors see in the admin.

Pitfalls avoided: the silent family-name fallback is removed in every option (a failing name is a finding, never a shared collection); the 63 bound comes from EmDash's own limit, one constant in kit `schema-slug.ts`.

### 2 · How are bucket admin labels made unique?

Every bucket of a family shows the family label today, e.g. several "Pages".

Research: inspected · `build-seed.ts:337,355` (A,B,C) · label copied from the family plan · decided where the fix goes.

- **2a (recommended)** Label = family label + ": " + the bucket's parent path. Parents are unique inside a family, so labels are unique by construction and no duplicate check is needed.
- **2b** Last segment, escalate on clash, plus a `COLLECTION_LABEL_DUPLICATE` check (the report's wording). One more check for a case construction already prevents.

Pitfalls avoided: a check that cannot fire is not added (construction is the guarantee).

### 3 · Where do the page-kind words come from?

`build-seed.ts:323,405` hard-codes `standardna`/`odredišna` on every site.

Research: inspected · kit `labels/{en,hr}.json` already hold `kind` and are picked by `detectLang` (B); `block-map.test.ts:431,440` keeps an exact key list of the catalogs (C).

- **3a (recommended)** Two keys in the existing label catalogs, read with `labelFor`. One home for per-language words. The catalog key-list test gets the two keys.
- **3b** A language ternary in build-seed. Two lines, but a second home for "which language".

### 4 · Do routed collections get drafts and history?

`block-mapping.ts:253` gives `supports: ["seo"]`. Two tests patch the seed to add drafts and revisions before fill (`client-acceptance.test.ts:189`, `content-update.test.ts:182-196`), which also shows EmDash accepts them.

- **4a (recommended)** `["seo", "revisions", "drafts"]` for routed collections, and delete both test patches so the suites run the real seed. Filled sites keep their seed; rolling it out to them is consumer work (signpost 4a).
- **4b** Leave it. Client saves stay live with no undo.

Pitfalls avoided: `content-update.test.ts:183-186` says its other tests run the seo-only seed "and prove production behavior"; the leaf names that suite in its done-criteria so the changed default is proven there, not assumed.

### 5 · SEO rows

#886 has one answer (A,B,C): `buildPageEntry` takes the storage collection, so the SEO row key matches what fill-local reads. Recorded, not asked.

Reply `1a 2a 3a 4a`.

Challenge check
C prefers 1c (hash) so every deep site converts, and 2b (keep a duplicate check because the report asks build-seed to refuse duplicates). B accepted 4a after withdrawing its "own leaf last" view.

## Findings

Maps: slots/map-A.md, map-B.md, map-C.md; merged slots/map-merged.md (F2); rebuttals slots/map-rebuttal-B.md, map-rebuttal-C.md.

- 1: B O1 / B fallback / C hash. B rebuttal: `schemaSlugOf` swallow (route-families.ts:323-329) and core 63 rule covers all slug types (registry.ts:2334-2343). C rebuttal: refusing leaves #885 unconvertible.
- 2: B by construction; C keeps the check.
- 3: B catalog; C ternary, notes the catalog key-list test.
- 4: C change + delete patches (E1); B withdrew its separate leaf.
- Overlap: content-update.test.ts sits near launch-fleet's first-boot-acceptance files; file overlap is not a dependency (C rebuttal: launch-doc-rules owns only launch-core.ts and its tests).

## Charting proofs

Local only, no paid call. Record: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fba5657d-014e-40f0-b686-21f978ccab50/scratchpad/ab441a7c86b6ed40a/RESULTS.md, 2026-11-28, emdash 1.0.1.

- P8: every routed collection set to `["seo","revisions","drafts"]` on a fresh unfilled copy: fill-local exits 0 (`entries=5`); built and served `/`, `/about`, `/locations/north-town` 200 with content.
- P9: `emdash seed --validate` exits 0 for a 64- and a 63-character collection slug; fill-local exits 1 at 64 (`FILL_LOCAL_FAILED ... DEV_BYPASS_ERROR`, the length text `collection slug must be 63 characters or less` only in `.astro/dev.log`) and 0 at 63. The length check must be ours, before seeding.


A's picks under full autopilot, not operator words: 1a 2a 3a 4a.

- 1a: converts the reporting site (the report's outcome) with one fallback rule and no new naming mode; signpost 1 (remove before adding). Rejected 1b: leaves #885's failure in place. Rejected 1c: hash mode in admin names for a rare clash. Standing dissent: C prefers 1c.
- 2a: unique by construction; adding a check for an impossible state is adding, not removing (signpost 1). Rejected 2b. Standing dissent: C keeps the check because the report asks for refusal.
- 3a: one home per fact (signpost 1). Rejected 3b.
- 4a: the report shows a wrong result (signpost 3a) and the change deletes two test workarounds. Rejected 4b.
- 5: storage collection into buildPageEntry (A,B,C).

Correction 2026-11-28, final-shape check (slots/check-B.md, check-C.md), A's under autopilot: 1a also reports `COLLECTION_SLUG_INVALID` with `toSchemaSlug`'s message for a non-length failure, since the removed fallback swallowed those too (B, `schema-slug.ts:9-15`); 2a keeps the family label on the root bucket (C); 4a also reaches offer collections add-offer creates on filled sites (`add-offer.ts:188-195`), and the add-offer suites join the proof (B).
