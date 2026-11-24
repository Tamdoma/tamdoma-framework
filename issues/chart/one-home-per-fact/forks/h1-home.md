# H1 home

## Question

Q1. How do the built page and the writer page get the hero H1, given the SEO plan (`meta-mapping.md`) is its one home under signpost 1a?
- (a) Page data reads the H1 from a script-written meta lookup; the writer `#` line stays as unread context until the paid leaf removes it.
- (b) The writer page carries no H1 now; spec drops `seo.h1` (model-facing, paid).
- (c) A script stamps the plan H1 into the writer `#` line.

Q2. What happens when a route has a writer page but no H1 in the meta lookup?

### Carries

- Seed decision #832 (forks/seed-832.md): "removing or simplifying a step rather than adding another check".
- Signposts 1a, 3a, 5a (forks/signposts.md).
- page-data-by-script forks/page-data-design.md `## Taken` and corrections: `meta` from the meta lookup; the build entry command derives page data; custom and status pages through the same script.

## Findings

Merged notes slots/forks-merged.md (F1); rebuttals slots/forks-rebuttal-B.md (1), slots/forks-rebuttal-C.md (1).

- Main 9c9a9f63d7: `extract-template-family.ts` `extractPage` takes the hero heading from the writer `#` line and overrides only title and description from the meta lookup (A,B,C). `shared-data-prepass.md` Step 4 has an agent write `meta-lookup.json` `{title, description}` from prose that restates `parseMetaMapping` (B,C). Custom pages are agent-extracted under `phases/content-extraction.md`, where the lookup is authoritative for title and description only (A).
- Charting observation 2026-11-22, A: `bun -e` calling `_shared/libraries/meta-slice/meta-mapping.js` `parseMetaMapping` on Buffalo `meta-mapping.md` (Buffalo repo read only, local shell, no credential, framework main 9c9a9f63d7) returned 133 routes, each with `route`, `title`, `description`, `h1`, `primary_keyword`. Cleanup none (read only). Limits: proves the parser yields an H1 per route on one real plan; does not prove which copy wins when the table and the per-page block differ (B LC).
- Charting observation 2026-11-22, A: `grep -ln shared-data-prepass` over `.claude/hooks/tests/*.ts` and the spine tests: only `build-routes.test.ts`, `inject-context.test.ts`, `validate-handoff-schema.test.ts` name it, none replays a model run of the prepass. Limits: a grep, not a run; shows no committed recording takes the prepass text as model input.
- Buffalo log `2dd69f69:619`: 122 of 133 spec `seo.h1` copies differed from the writer page (B,C).

## Taken

A's pick under autopilot, 2026-11-22, by signpost 1a and the #832 lock. Proposed final shape, checked by B and C before it stands.

- Q1 (a) now, (b) in the paid leaf of forks/spec-copies.md. A script calls `parseMetaMapping` and writes the meta lookup with `title`, `description` and `h1` per route; prepass Step 4's prose parse is replaced by that one command. The page data derivation sets the hero H1 from the lookup's `h1` for every route it derives and no longer reads the writer `#` line for it. An H1 edit in `meta-mapping.md` then ships by build alone: no copy review run, no re-extraction. The leaf is blocked by page-data-by-script's `page-data-derivation`, `custom-and-status-page-data` and `page-data-build-entry`, because "every page by build alone" needs the script to produce custom and status page data and the build entry to run it. Rejected: (c) keeps three copies and changes page hashes; (b) now, because it changes writer and review guidance that recorded stages read.
- Q2 the derivation halts naming the route when the lookup has no `h1` for a route with a writer page. Prep already requires the row (`carrySpec` `H1_MISSING`), so this only stops the writer `#` line from becoming a second home by mode. Rejected: falling back to the `#` line.
- Kept: `verify-h1-meta-content.js` (rendered H1 count guards components, A,B,C). `META_PLAN_MISMATCH:h1` stays with test-verify.
- Pitfalls avoided: two skills editing one H1 is removed by the review scope check (forks/review-guards.md) now and by deleting the writer copy in the paid leaf.

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md D5, D6, ../slots/final-shape-C.md 1)

A's corrections under autopilot:

- The build entry command (page-data-by-script's `page-data-build-entry`) runs the meta lookup script before the derivation, finding `meta-mapping.md` from the workspace layout, so an H1 edit ships by build alone (B D5). Prepass Step 4 is deleted, not replaced.
- Scope (B D6, C 1): with an SEO plan the plan is the H1's one home; a project with no SEO plan (`advertising-landing-page`, `client-pitch-presentation`, `technical-seo-fix` have no `meta_mapping_path`) keeps the writer `#` line as its earliest producer. So the derivation takes the hero H1 from the lookup whenever a lookup is given, halts naming the route when that lookup lacks the route's `h1`, and keeps the `#` line only when no lookup is given; page-data-by-script's criterion 6 stands. The build entry always passes the lookup when the workspace has a `meta-mapping.md`.
- Blocked by `page-data-build-entry` only; it already depends on `page-data-derivation` and `custom-and-status-page-data` (C 1, B).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md C4, H1, S1; ../slots/leaves-review-C.md h1-from-seo-plan)

A's corrections under autopilot:

- The build entry takes the blueprint's `meta_mapping_path` binding as an argument rather than finding the plan from the workspace layout, so the path has one home (B C4).
- The derivation writes the lookup's `h1` into the hero heading prop the page renders, the field `extractPage` fills from `heroHeading` today (C).
- The derivation halts for a write-content manifest given no lookup, because specs-hold-no-copies removes the writer `#` line there (B S1). `carrySpec` keeps its `H1_MISSING` halt after it stops writing `h1`.
