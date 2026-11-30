# Plan: seed-fits-emdash

## Read-first

- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` — bucket naming; `schemaSlugOf` swallows `toSchemaSlug` errors and the `?? schemaSlug` fallback names failing buckets after their family (the #885/#886 mechanism).
- `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts` — `toSchemaSlug` throws `SCHEMA_SLUG_INVALID` with message; the 63 constant lands here.
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — bucket labels, hard-coded `standardna`/`odredišna` (lines ~323, ~405), `toBucketCollection`, content assembly.
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` — `buildPageEntry` keys entry id and `ctx.seo` by `plan.collection.slug` (the family, not the bucket).
- `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` — `mapSectionsToSchema` supports rule: `urlPattern === null ? [] : ["seo"]`.
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — surfaces `scan.findings` verbatim; write-profile turns them into `CONVERT_UNFIT` before seeding.
- `.claude/skills/dev-build-emdash/test/fixture-root-routes/` — rule-built fixture: `service` and `service-location` template families, parent buckets `bed-bugs`, `services/termites`, `3d-printing`, pages bucket `pages_about`; `service_locations/bed-bugs-town.json` description "Bed bug treatment in Amherst NY", `termites-town.json` "Termite treatment in Amherst NY" (the criterion-3 two-bucket pair).
- `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts` — `setupContentFixture` (seedPatch stays for json-ld-route-map.test.ts).
- `node_modules/emdash/dist/emdash-runtime-BakQ6io7.mjs` `handleContentUpdate` (line ~2642): with `revisions` in supports a data PUT stages a draft revision and writes nothing live; seo is not in `DRAFT_ONLY_UPDATE_KEYS`, so seo-only PUTs stay direct live writes; publish of the PUT-returned `_rev` promotes the draft.
- Lessons consulted: `bun test` needs `./` prefix; `-t` filter still runs `beforeAll` (probed this pass); heavy suites run serially (local EmDash bring-up contention); `Test-Change` trailer single-line per touched test path.

## Decisions

- D1: The 63 bound is one exported constant `SCHEMA_SLUG_MAX_LENGTH` in kit `schema-slug.ts`. Importing it into route-families is the only new import.
- D2: Bucket name selection (rule-built, in route-families, replacing `schemaSlugOf(schemaSlug + "_" + parent joined) ?? schemaSlug`): compute the family slug with `toSchemaSlug(familyType)` — a throw is a `COLLECTION_SLUG_INVALID` finding for every bucket of that family carrying the error message. For a bucket: root of a multi-bucket family, or the family's single bucket (`parents.size === 1`, today's rule, kept): the name is the family slug. Otherwise the joined candidate is `familySlug_parent segments joined by "_"`: if it is not a valid schema slug, the finding is `COLLECTION_SLUG_INVALID` with `toSchemaSlug`'s message; else if it is at most `SCHEMA_SLUG_MAX_LENGTH` characters it is the name; else the shortened candidate is `familySlug_last parent segment` — if that is over the limit, or its final name duplicates any other bucket's final name, the finding is `COLLECTION_SLUG_TOO_LONG` naming the bucket and its parent. No fallback to the family name exists anywhere: a failing bucket keeps its computed candidate name in `scan.buckets` (so build-seed stays byte-shaped for inspection) and the finding is what stops conversion. Corrected at check.fix (review-B F1): the single-bucket shortcut keeps only the naming — the family slug remains the collection name — but validation applies to every bucket: a nonempty single parent with a character the schema slug rule refuses is `COLLECTION_SLUG_INVALID` naming the parent (the joined form only probes validity; the unshortened name never includes it), and a final name over `SCHEMA_SLUG_MAX_LENGTH` characters is `COLLECTION_SLUG_TOO_LONG` naming the bucket and its parent, for single-bucket and root buckets alike. Executable check: the single-parent refusal cases in `convert-fit.test.ts` (invalid parent characters, over-limit family slug, and the valid single-parent positive control), run with `bun test --isolate ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts`.
- D3: Clash detection compares final names across all buckets of the scan after selection. Only buckets whose name came out of the shortening fallback, or which are over-length, are reported: two unshortened names clashing (the `a-b` vs `a/b` case) keeps its today's behavior (`SEED_VALIDATE_FAILED` at seed validation), which the design never redecides — this is scope-strict reading of the brief's "when that name clashes".
- D4: Validity outranks length: a candidate `toSchemaSlug` refuses is `COLLECTION_SLUG_INVALID` even when it is also over 63. Findings are per-bucket and independent; one failing bucket never masks another's finding.
- D5: Offer bucket naming is unchanged: the offer collection comes from `toSchemaSlug(offerSlug)` in build-seed and add-offer, outside the scan. The 63 guard applies to scan buckets only. (Real limitation, preserved: an offer slug over 63 still fails late at applySeed; no report covers it.)
- D6: Supports rule in `mapSectionsToSchema`: `urlPattern === null ? [] : ["seo", "revisions", "drafts"]`. This reaches the offer collection add-offer creates, because `createCollectionInput` passes `plan.collection.supports` through unchanged (add-offer.ts:190-195) — no add-offer code change. The site collection row in build-seed carries no `supports` key, which is EmDash's `[]`; no product change there.
- D7: `buildPageEntry` gains a trailing `storageCollection: string` parameter. The entry id (`storageCollection:slug`) and the `ctx.seo` key (`storageCollection/slug`) use it; block-type resolution inside keeps using `plan.collection.slug` for the offer-group prefix decision (unchanged for offers: storage and plan slug are equal there). All four call sites (build-seed pages/rule-built-family/legacy-family, offer-content's buildOfferEntry) pass the bucket collection or the offer collection slug respectively.
- D8: Bucket labels in build-seed `toBucketCollection`: for a family with more than one bucket, the root bucket (parent `""`) label is the family label and every other bucket's label is `<family label>: <parent literal path>`; single-bucket families keep the family label; offer bucket unchanged. Uniqueness is by construction (parents are unique within a family) — no duplicate-label check, per decision 2a. `labelSingular` keeps today's singular derivation.
- D9: Kind options come from two new catalog keys `kind-standard` and `kind-landing` in `kit/emdash/labels/{en,hr}.json` (en: standard/landing; hr: standardna/odredišna), read in build-seed through the local `labelFor`. The default kind is `labelFor(labels, "kind-standard")` for entries whose data carries no kind; a non-string kind still lands in entry data verbatim (the `SEED_OPTION_NOT_STRING` path is unchanged). Data-carried kind values still append to the options list.
- D10: Test-red demonstration: every criterion fails red on main itself (main is the violating behavior for criteria 2, 3, 4 and the refusal surface of 1; for the positive fallback of 1 main simply lacks the behavior). No temporary-edit red is needed: a count over passing cases is not used anywhere, and each negative condition's violating state is exactly main's behavior, shown by the same failing run that evidences the criterion. This is recorded beside each criterion below instead of a temp-edit log.
- D11: The two refusal surfaces are proven at `collectConvertFitFindings` (the real consumer boundary write-profile gates on), not at build-seed: build-seed never consults scan findings today and adding that is not in the design. Standalone build-seed's positive case is proven in route-buckets.test.ts, the suite the criterion names first.

## Open-for-the-plan answers

- "Whether any other reader keys entries by the family collection" (design): grepped `plan.collection.slug` across scripts. Readers: fill-local keys seo lookups by the live collection slug from the seed (`collection.slug/slug`), add-offer reads `ctx.seo` by `collectionPlan.collection.slug` (offer plan == storage), page-entry-map writes live item ids. No other reader keys by family collection. build-seed.ts:336/480/613 use `plan.collection.slug` where plan and storage are identical (offer) and are untouched.

## Interface changes

- `buildPageEntry(ctx, plan, sections, data, dataSections, slug, file, kind, storageCollection)` — new trailing parameter.
- `schema-slug.ts` exports `SCHEMA_SLUG_MAX_LENGTH = 63`.
- `RouteBucket` shape unchanged; scan `findings` gains `COLLECTION_SLUG_TOO_LONG` and `COLLECTION_SLUG_INVALID` rows.
- Kit labels catalogs gain `kind-standard`, `kind-landing` in both languages; the catalog key-list test's `collectionKeys` gains both.

## Done-criteria proofs

| # | Criterion (locked result) | Proof command | Test | Red-on-main mechanism | Size / rerun trigger |
|---|---|---|---|---|---|
| 1 | over-63 joined name seeds `<family>_<last parent segment>`; clash or still-over-63 stops at convert-fit `COLLECTION_SLUG_TOO_LONG` naming the bucket; invalid parent char stops `COLLECTION_SLUG_INVALID`; no family-name fallback | `bun test --isolate ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` | T1 positive scan+seed in route-buckets.test.ts; T2 clash-refusal, T3 still-over-refusal, T4 invalid-refusal in convert-fit.test.ts | main keeps the full 67-char name with no finding (positive); main produces no finding of either code and falls back to the family name (refusals) | minutes; rerun on any edit to route-families, schema-slug, convert-fit |
| 2 | root bucket keeps family label, others `<family label>: <parent path>`, no two collections share a label | `bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` | T5 label assertions in build-seed.test.ts (new test on fixture-root-routes) | main emits every bucket of a family with the identical family label | minutes; rerun on build-seed label logic edits |
| 3 | after fill-local, bucket entry SEO description equals its data file meta description; same slug in two buckets keeps both descriptions | `bun test --isolate ./.claude/skills/dev-build-emdash/test/fill-local.test.ts` | T6 new test in fill-local.test.ts on fixture-root-routes | main's seo-plan key `service_location/amherst-ny` matches neither stored collection, so both entries read back with no stored description | minutes; rerun on offer-content/build-seed/fill-local edits |
| 4 | English fixture seeds `standard`,`landing` default `standard`; Croatian fixture `standardna`,`odredišna` | `bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` | T7 English-fixture test in build-seed.test.ts; T8 catalog key-list update in block-map.test.ts | main hard-codes Croatian words for every lang; catalogs lack the two keys | minutes; rerun on kind/catalog edits |
| 5 | routed collections carry `["seo","revisions","drafts"]`, site `[]`; the four suites run the emitted seed with no patch; add-offer collections carry the same supports | `bun test --isolate ./.claude/skills/dev-build-emdash/test/client-acceptance.test.ts ./.claude/skills/dev-build-emdash/test/content-update.test.ts ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts` | T9 content-update rewritten compare-test (no seedPatch); T10 client-acceptance patch deletion plus emitted-seed supports assertions; T11 add-offer supports assertions | T9: main overwrites live so compare stays false; T10/T11: main seed/plan carries `["seo"]` only | hours (serial); rerun on block-mapping/seed/content-update/add-offer edits |

Model-choice reading: none — every rule in this leaf has one right answer (design: "No count or text match stands in for a judgment here"). Paid calls: none; all proofs are local fixtures and local EmDash. No `merge_checks` addition beyond the brief's named suites.

## Condition tracing (D10 detail)

- C1 "stops at convert-fit": the decision (D2/D3 findings) reachably breaks this only if scan findings do not reach the fit collector — convert-fit.ts:125 spreads `scan.findings` verbatim, traced. Test asserts the collector output, the same process the gate reads.
- C2 "no seed collection is named after its family in place of a failing bucket": the scan assertion beside T4 (bucket for the failing parent is not `service_location`) proves construction; convert-fit refusal means no seed is written at all in the pipeline. Traced: write-profile throws CONVERT_UNFIT before any write when findings exist (write-profile.ts:290).
- C3 "no two collections share a label": T5 asserts uniqueness over the whole emitted collection list, not per-pair counts.
- C4 time-freshness: no time-dependent expectations anywhere in the new tests.
- C5 "the site collection keeps `[]`": T10 asserts `(site.supports ?? [])` deep-equals `[]` — tolerant of either representation, exact about the observable.

## Waves

Every unit here is one file-cluster with disjoint owned paths; no unit depends on another's output. Wave 1 holds U1-U3.

### Wave 1

- U1 — owns `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts`, `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts`. Implement D1-D5. Verify: `bun test --isolate ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` green.
- U2 — owns `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts`, `.claude/skills/dev-build-emdash/scripts/build-seed.ts`, `.claude/skills/dev-build-astro/kit/emdash/labels/en.json`, `.claude/skills/dev-build-astro/kit/emdash/labels/hr.json`. Implement D7-D9. Verify: `bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` green (fill-local proof follows in U3-independent full run at implement end).
- U3 — owns `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts`. Implement D6 (one line). Verify: `bun test --isolate ./.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` green.

Tests (T1-T11) are written and committed by this seat before any product code, red on main. fill-local.test.ts (T6) and the criterion-5 suites are green-verified at implement end, not per-unit.

## Implementation notes

2026-11-28 — Proof-command corrections under the plan-issue proof-command rule:

1. Criterion 2 and criterion 4's planned commands named whole files (`build-seed.test.ts`). The happy-path case inside that file is red on the merge-base itself (filed #944, identical failure verified at `b7b3010176`), so no whole-file command can ever pass on this leaf or the base. The commands are corrected to the criterion's own cases: `-t "label"` (criterion 2) and `-t "English fixture"` plus the artifact inspection of the Croatian arm (criterion 4). Guard evidence: the corrected commands pass green on the committed head (check crit2-crit4-proof), and the unrelated red is documented as pre-existing on the base.
2. Criterion 4's Croatian arm is proven by direct artifact inspection rather than the happy-path case alone: build-seed run on the hr fixture emits `kind options: ['standardna', 'odredišna']` and `home kind: 'standardna'` (check crit4-hr-seed-inspect2). This supplements the planned suite because both the happy-path case and the acceptance-labels Croatian case are red on the merge-base for unrelated pre-existing drift (#944, #945) and fail before their kind assertions or before completion.

2026-11-28 — Model-choice readings: none needed; every decision in this leaf has one right answer. Means replacements: none — every design-named means held.

## Docs

No agent or human doc is affected: grepped SKILL.md, subroutines/, kit contracts.md and quickref for bucket naming, kind words, supports and the 63 bound — convert.md describes grouping only, which does not change. The build-seed.ts header failure-code list is unchanged because the new findings are convert-fit surface, not build-seed exits.

## Blockers

None. `akrogon status` shows `env_names: []` and no `Missing:` lines; no grant, env or operator action is needed. All proofs are local.
