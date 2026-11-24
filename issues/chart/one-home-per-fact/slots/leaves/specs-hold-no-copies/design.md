# Design: specs-hold-no-copies

## Binding decisions, verbatim

### Seed decision #819 (issues/chart/one-home-per-fact/forks/seed-819.md)


## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#819, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #832 (issues/chart/one-home-per-fact/forks/seed-832.md)


## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#832, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Spec fact copies (issues/chart/one-home-per-fact/forks/spec-copies.md)


A's pick under autopilot, 2026-11-22, by signposts 1a and 5a. Proposed final shape, checked by B and C before it stands.

- Q1 (a), one paid leaf behind need N2, blocked by the H1 leaf of forks/h1-home.md. Specs stop holding model-written record facts (`business.*`, `team`, `location_details`, `trust_facts` and any other free-form fact key) and `seo.title`, `seo.description`, `seo.h1`; the record paths a unit needs go into its `source_paths`, never `context_paths`. Script-carried blocks with a literal source stay (`area_facts`, `reviews`, `purchase_facts`, `offices`). The writer page carries no `#` H1; `carrySpec` stops writing `h1`; review rule 11 and the hero-H1 line in `check-writing-pages.ts` `structureIssues` go. The client-voice-spine stages whose model-facing input changes are re-recorded once under the leaf's grant. Rejected: (b) leaves stale copies that the no-prep routes read and contradicts 1a; (c) the groundwork itself changes recorded-stage input.
- Open for the leaf's plan: `init-manifest.md` `REWRITE_SOURCES_CHANGED` compares `inputs.voice.sources` with `source_paths`; record paths must not trip it (B LC). Writer input grows by about 7 to 10 KB per unit; `batch-lane.ts fit` must pass on a Buffalo-sized batch (B,C).

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md D7, ../slots/final-shape-C.md 3)

A's corrections under autopilot:

- `offices` and `purchase_facts` are model-written too (B D7, C 3), so they go with the other fact copies; their records join `source_paths`. `check-purchase-facts.ts` (a copy comparison) is deleted; the `PRODUCT_RECORD_MISSING` admission halt stays. Only `area_facts` and `reviews`, written by scripts, stay in specs. Review rule 10 and the `ecommerce/*/03-review` recordings join the re-record.
- `write-batch/SKILL.md` `batch.reads.repair` adds `source_paths`, and `batch-lane.ts` `reconcile --add` copies a unit's record paths into `source_paths` (C 3).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md S2 to S4, ../slots/leaves-review-C.md specs-hold-no-copies)

A's corrections under autopilot:

- The writer reads its page's H1 from the plan, its one home: `meta-mapping.md` joins each website unit's `source_paths`, and the fit criterion includes it (B S4).
- `REWRITE_SOURCES_CHANGED` is prose in `init-manifest.md` only, so no criterion rests on it. The prose stops counting record paths as voice sources, and the reviewing seat reads it (B S2).
- The fit criterion names its size: 133 units, each with its record reads and `meta-mapping.md` (B S3).
- Owned widens to the `From Unit Spec`, `Forbidden Reads` and `Step 1` sections of `subroutines/units/*.md`, `init-manifest.md` and `ia-spine.test.ts` stage 8 (C).

### H1 home (issues/chart/one-home-per-fact/forks/h1-home.md)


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

### Signposts (issues/chart/one-home-per-fact/forks/signposts.md)


A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

Exclusions: the amend skill to record-amend-skill; review checks to review-edit-guards; the build's H1 read to h1-from-seo-plan.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: which facts a page uses and how the writer words them are model choices and take no test; what the spec holds, what `source_paths` lists and what the read gate admits have one right answer and are proven at the prep scripts, `batch-lane.ts` and the PreToolUse read gate. Model-facing inputs change (`extract-unit-specs.md`, `kit/contracts.md`, unit templates, `write-batch/SKILL.md`, `lanes/website.md`), so the recorded prep, write and review stages are stale and are re-recorded once, the smallest fresh interaction through the real consumers, under a covering grant (need N2); without the grant the seat takes the operator-blocker stop. The re-record is shared in time with page-data-by-script's `page-data-spine-rerecord` and thin-and-geo-templates' paid leaves: one grant per leaf, recorded once per spine.

## Leaf architecture

Owned: `write-content/subroutines/prep/extract-unit-specs.md`, `subroutines/prep/init-manifest.md` (`REWRITE_SOURCES_CHANGED` stops counting record paths and `meta-mapping.md` as voice sources; prose only, read by the reviewing seat), `kit/contracts.md` (H1 and spec field lines), `subroutines/units/*.md` H1 lines and their `From Unit Spec`, `Forbidden Reads` and `Step 1` sections, `hooks/tests/ia-spine.test.ts` stage 8, `scripts/carry-wireframe-briefs.ts` (`h1`), `scripts/check-purchase-facts.ts` (deleted) and its callers, `test-verify/scripts/check-writing-pages.ts` (hero-H1 finding), `write-review-copy/subroutines/lanes/website.md` rules 10 and 11, `write-batch/SKILL.md` `batch.reads.repair`, `_shared/scripts/batch-lane.ts` (`source_paths` on create, rewrite and `reconcile --add`), client-voice-spine recordings and their capture scripts' inputs.

Changed state and consumers: specs lose keys read by targeted repair routes (`write-content/subroutines/targeted/missing-sections.md`, `violations.md`, `rendered-review.md`), review rules 8 to 11, `check-writing-pages.ts` and `hooks/pretool/pretool-read.ts` `businessReadDecision` (read lists from `source_paths`); `unit-outcomes.ts` `inputPathsOf` hashes `spec_path` and `context_paths` only; `init-manifest.md` `REWRITE_SOURCES_CHANGED` compares `voice.sources` with `source_paths`. `ia-spine` stage 8 and `client-voice-spine.test.ts` assertions on `inputs.seo.h1` change with the H1 removal.

Exclusions: Buffalo (signpost 6a); wireframe briefs (`facts/trust.yaml#disclosures` stays a required topic); `area_facts` and `reviews` carry scripts.

Open for the plan: which record files each unit type needs (office pages their location record, product pages their product record, every page the core business records), from the current prep text; the grant bound under N2, set at the handoff review.

## Held disagreements

- Slot C (slots/leaves-review-C.md) wants #832 owned by one of h1-from-seo-plan and specs-hold-no-copies only, and #819 removed from h1-from-seo-plan. A's answer under autopilot: both leaves sit under one issue, `one-home-copies`, which is the completion owner, and `shapes.md` requires every leaf beneath an owner to carry its identities. So both carry #819 and #832, and neither identity closes until both leaves land. Slot B accepts this (slots/leaves-review-B.md).
