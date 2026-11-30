# Design: seed-fits-emdash

## Binding decisions, verbatim

### Seeded collections fit EmDash (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/forks/seed-fits-emdash.md, `## Taken`)

A's picks under full autopilot, not operator words: 1a 2a 3a 4a.

- 1a: converts the reporting site (the report's outcome) with one fallback rule and no new naming mode; signpost 1 (remove before adding). Rejected 1b: leaves #885's failure in place. Rejected 1c: hash mode in admin names for a rare clash. Standing dissent: C prefers 1c.
- 2a: unique by construction; adding a check for an impossible state is adding, not removing (signpost 1). Rejected 2b. Standing dissent: C keeps the check because the report asks for refusal.
- 3a: one home per fact (signpost 1). Rejected 3b.
- 4a: the report shows a wrong result (signpost 3a) and the change deletes two test workarounds. Rejected 4b.
- 5: storage collection into buildPageEntry (A,B,C).

Avoidance mechanisms chosen with these options (binding): a failing bucket name is a finding (`COLLECTION_SLUG_TOO_LONG` for length, `COLLECTION_SLUG_INVALID` for any other `toSchemaSlug` failure), never a shared family collection; the 63 bound is EmDash's limit, one constant in kit `schema-slug.ts`; the root bucket keeps the family label and no duplicate-label check is added (construction guarantees uniqueness); the content-update and add-offer suites are named in done-criterion 5 so the changed default is proven there, including new offer collections on filled sites.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output; new walks and builds only, no migration of live state.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state or records is consumer work, recorded only.
- 6a: every fork checks main first.

Operator instruction in force (door message 2026-11-28, whole handed list): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Charting proofs relied on: P8 (fill-local accepts drafts and revisions on a fresh seed) and P9 (EmDash's validate passes 64 characters, fill-local fails with the length only in a log), seed-fits-emdash.md `## Charting proofs`.

Outdated expectations changed with this decision as their reason: the English kind assertion in `build-seed.test.ts` (Croatian words on the `lang="en"` fixture, C); tests that asserted the seo-only save path move to the draft path, never deleted (B).

Interpretation: bug fixes show their test red on main first (criteria 3, 4); the new naming fallback and its finding get one passing and one refusing case (criterion 1). Deleting the two seed patches is the proof for criterion 5, not a new test. No count or text match stands in for a judgment here: every rule has one right answer.

Corrections at the final-shape and leaf check (slots/check-B.md, check-C.md): invalid-slug finding and add-offer reach (B); root bucket label and the outdated English kind assertion (C); kind default and rewritten seo-only tests (B).

## Held disagreements

- not a decision, the decision stands: against 1a, C prefers shorten plus a hash so every deep site converts; consequence: a site whose shortened names clash stops at convert-fit. Raised by C (slots/map-rebuttal-C.md), unanswered.
- not a decision, the decision stands: against 2a, C keeps a `COLLECTION_LABEL_DUPLICATE` check because #890 asks build-seed to refuse duplicates. Raised by C, unanswered.

## Leaf architecture

- Owned: `dev-build-emdash/scripts/lib/route-families.ts` (bucket naming and its finding), `dev-build-astro/kit/emdash/schema-slug.ts` (the 63 constant), `dev-build-emdash/scripts/build-seed.ts` (bucket labels, kind options, storage collection passed down), `dev-build-emdash/scripts/lib/offer-content.ts` (`buildPageEntry` storage collection), `dev-build-emdash/scripts/lib/block-mapping.ts` (supports), `dev-build-astro/kit/emdash/labels/{en,hr}.json` (two kind keys), `dev-build-emdash/test/add-offer*.test.ts` and the tests named in the criteria, including the catalog key list in `dev-build-astro/test/emdash-kit/block-map.test.ts`.
- `schemaSlugOf` in route-families.ts swallows `toSchemaSlug` errors and the bucket code falls back with `?? schemaSlug`; that fallback goes, so a failing name reaches the finding.
- Consumers of the changed state: `scripts/add-offer.ts` creates offer collections from the same plan (`createCollectionInput`), so filled sites get drafts on new offers; `fill-local.ts` reads the SEO plan by stored collection and slug (`seoByEntry`), now matching; convert-fit surfaces scan findings unchanged. Open for the plan: whether any other reader keys entries by the family collection (grep `plan.collection.slug`).
- Exclusions: seeding `seo.noIndex` from static robots is owned by static-head-and-urls (it rides the same SEO row; file overlap in `offer-content.ts`, not a dependency). Filled consumer sites keep their seeds (signpost 4a). The child-listing carve-out stays (returned to local-landing-services).
