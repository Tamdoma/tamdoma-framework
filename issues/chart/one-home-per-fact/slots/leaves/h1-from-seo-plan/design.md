# Design: h1-from-seo-plan

## Binding decisions, verbatim

### Seed decision #832 (issues/chart/one-home-per-fact/forks/seed-832.md)


## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#832, taken at import on 2026-11-22, not asked, decided by ivanjuras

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

Exclusions: removing the writer `#` line, spec `seo.h1`, review rule 11 and the hero-H1 line in `check-writing-pages.ts` belongs to specs-hold-no-copies (paid); the amend skill to record-amend-skill; review checks to review-edit-guards. `verify-h1-meta-content.js` and `META_PLAN_MISMATCH:h1` stay.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: the H1 for a route has one right answer (the plan's row), so a script decides it. Criteria 1 to 4 are proven at the build entry command with the page-data-derivation fixture workspace; criterion 2 is the #832 reproduction, red before the change. No model-facing input of a recorded stage changes: the prepass is run from prose by the orchestrator and no committed recording replays it (charting grep 2026-11-22, forks/h1-home.md). No paid call.

## Leaf architecture

Owned: the new lookup script; the build entry command's step that runs it (file owned by `page-data-build-entry`, edited here after it lands); the derivation's hero-H1 source (the script owned by `page-data-derivation`, edited here after it lands; on main today `extract-template-family.ts` `extractPage` copies only `title` and `description` from a lookup hit, so the `h1` read is new code); `shared-data-prepass.md` Step 4 deletion and its checklist line; tests beside the derivation's fixtures.

Changed state and consumers: `meta-lookup.json` gains `h1` per route. Readers: the derivation; `dev-build-astro/subroutines/phases/content-extraction.md` meta authority rule (agent extraction, title and description only); `test-verify/subroutines/verify/meta-content-coverage.md` route-key comparison; any site file importing the lookup (Buffalo's `.astro` imports, observed in the opening map). Adding a key leaves readers of `title` and `description` unchanged. Offer data roots write the lookup under `src/offers/<slug>/data/` as the prepass rule states today.

Exclusions: projects with no SEO plan keep the writer `#` line as the H1's earliest producer; Buffalo (signpost 6a), and no client's SEO plan is committed to the framework.

Interfaces: the meta mapping path comes from the blueprint's `meta_mapping_path` binding passed to the build entry, never from a second path rule. A write-content manifest is told apart from other manifests by a field the manifest already holds (Open for the plan: which).

Open for the plan: which copy `parseMetaMapping` returns when the Quick Reference table and the per-page block differ (B, low confidence) and whether that needs a refusal, decided from the parser's code; whether any status or offer route has a writer page but no plan row on a real plan (Buffalo's `/thank-you` and `/form-error` have rows, slot C 2026-11-22).

## Held disagreements

- Slot C (slots/leaves-review-C.md) wants #832 owned by one of h1-from-seo-plan and specs-hold-no-copies only, and #819 removed from h1-from-seo-plan. A's answer under autopilot: both leaves sit under one issue, `one-home-copies`, which is the completion owner, and `shapes.md` requires every leaf beneath an owner to carry its identities. So both carry #819 and #832, and neither identity closes until both leaves land. Slot B accepts this (slots/leaves-review-B.md).
