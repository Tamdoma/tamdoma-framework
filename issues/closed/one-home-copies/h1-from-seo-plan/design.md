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

### 2026-11-25 correction after the re-audit against main (A, under autopilot; signposts 2a and 3a of 2026-11-25)

Main moved since the 2026-11-22 drafts (page-data-by-script landed; HEAD bc8ea67550). A's corrections, each keeping the result locked above:

- `extractPage` and `heroHeading` no longer exist. The hero H1 now comes from the hero section's heading-kind prop, which `dev-build-astro/scripts/lib/page-data/derive.ts` Phase 1 (line 516) fills from the writer's H1/H2 heading units; status pages take `hero.title` from the first section's heading (`lib/page-data/status.ts`, `deriveStatusPage`); secondary (legal) pages carry the writer body verbatim, H1 line included (`deriveSecondaryPage`). With a lookup, all three take the lookup's `h1`; secondary pages are added to the criteria because "every built page" includes them.
- The lookup is read today through `--meta-lookup <file>` on `build-entry.ts` and `derive-page-data.ts`, defaulting to `src/data/shared/meta-lookup.json` written by the agent in `shared-data-prepass.md` Step 4. The meta mapping path enters once, as `--meta-mapping`, at the derivation runner `derive-page-data.ts`, which both the build entry and prep call, so one code path writes the lookup before extraction; `build-entry.ts` forwards it in place of `--meta-lookup`. This replaces "the build entry runs the script" (2026-11-22) with the runner both callers already share.
- The lookup file stays at its current path because other readers keep reading it (site `.astro` imports, `test-verify` `meta-content-coverage.md`, `compute-content-batch-assignments.md` context paths).
- Proof re-run 2026-11-25 on main bc8ea67550: `parseMetaMapping` returns a `Map` (route key to record); on Buffalo's real `meta-mapping.md` it holds 133 routes and on the framework fixture `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/meta-mapping.md` 42 routes, each with `route`, `title`, `description`, `h1`, `primary_keyword`, none without `h1`.

### 2026-11-25 correction after the leaf review (../slots/leaves-2026-11-25-review-B.md B1 to B4, ../slots/leaves-2026-11-25-review-C.md C1 to C3)

A's corrections under autopilot (signpost 3a: remove what the change makes redundant):

- No `meta-lookup.json` (B2, supersedes bullets 2 and 3 of the re-audit correction above). Its only real reader is the derivation: `test-verify` `meta-content-coverage.md` reads `meta-mapping.md` through `meta-plan-summary.js`, no kit or library file imports the lookup, and the offer-lane lines in `content-extraction.md` and `compute-content-batch-assignments.md` are dead because the one offer blueprint (`advertising-landing-page`) binds no `meta_mapping_path` (charting grep 2026-11-25). So `--meta-mapping` replaces `--meta-lookup` on `build-entry.ts`, `derive-page-data.ts` and `extract-template-family.ts`, each parsing with `parseMetaMapping`; there is no new script and no intermediate file. This re-decides the 2026-11-22 "a script writes the meta lookup" on this evidence; the locked result (the plan is the H1's one home, an edit ships by build alone) stands.
- Every website build binds the plan (B1): the three website blueprints bind `meta_mapping_path` at `development-page-assembly-finalize` and `development-build-verify`; `build-verify.md` `inputs.variants`, `post-build-gate.md`, `targeted/apply-change.md` and `targeted/apply-site-annotations.md` declare it; `batch-lane.ts` `repair` `SITE_ANNOTATION_INPUT_KEYS` forwards it; `content-extraction.md` Website Lane passes it to `derive-page-data.ts` (C3).
- H1 present or absent (B4, C1): with a plan, `deriveStatusPage` no longer requires a heading unit in the first section and anchors link misfits on the section's marker line; a legacy level-1 heading unit is not reported `ORPHAN_CONTENT`; `deriveSecondaryPage` replaces a leading `# ` line with the plan's H1 or inserts it when absent, never duplicating it; the hero heading prop of a composition page takes the plan's H1 and does not claim the writer's level-1 unit. Criterion 1 adds a no-`#` page of each kind. The `page-data-build-entry.test.ts` secondary fixture gains section markers so its content is not empty.
- Committed fixtures without `h1` move with the change (B3, C2): `dev-build-astro/test/buffalo-snapshot/meta-lookup.json` (with `buffalo-pages.test.ts`, `buffalo-snapshot.test.ts`), `test/extract-template-family-fixtures/*/meta-lookup.json` (with `verify-extract-template-family-fixtures.ts`) and `test/offer-privacy/run-fixtures.ts` become `meta-mapping.md` fixtures carrying `h1`. The Buffalo exclusion means the client repo only, never the committed framework fixtures.
- `blocked-by` is empty: `page-data-build-entry` closed 2026-11-25 (B4).

### Signposts (issues/chart/one-home-per-fact/forks/signposts.md)


A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

Exclusions: removing the writer `#` line, spec `seo.h1`, review rule 11 and the hero-H1 line in `check-writing-pages.ts` belongs to specs-hold-no-copies (paid); the amend skill to record-amend-skill; review checks to review-edit-guards. `verify-h1-meta-content.js` and `META_PLAN_MISMATCH:h1` stay.

### Signposts of the 2026-11-25 session (issues/chart/report-owner-sweep/forks/signposts.md, copy in issues/chart/one-home-per-fact/forks/signposts.md)

A's picks under full autopilot (operator words 2026-11-25 "Full autopilot mode"), not operator words: 1a, 2a, 3a, 4a, 5a, 6a, 7a. They govern this session; the 2026-11-22 picks above are kept as history. The ones that steer this leaf: 1a one home per fact, a test exists only as a done-criterion's proof and the leaf deletes tests it makes redundant, paid launches under the standing 3b answer; 2a check each parked draft against main and hand off what is now unblocked; 3a fix the earliest point that makes the bad state impossible and delete what it makes redundant, add only what removal cannot prevent; 6a a deterministic test at the real boundary over fixtures and recorded output. Operator words this session (report-owner-sweep/INTAKE.md `## Source: operator door message 2026-11-25 (switch-on)`): "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: the H1 for a route has one right answer (the plan's row), so a script decides it. Criteria 1 to 4 are proven at the build entry command with the existing scratch-site harness in `.claude/hooks/tests/page-data-build-entry.test.ts` (real derivation and real `astro build`) and the derivation fixtures, using the framework's committed fixture plan `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/meta-mapping.md` or a smaller one cut from it; criterion 2 is the #832 reproduction, red before the change. No model-facing input of a recorded stage changes: the prepass is run from prose by the orchestrator and no committed recording replays it (charting grep 2026-11-22, forks/h1-home.md; re-checked 2026-11-25: the `context-delivery` and `context-acceptance` recordings name `prep/shared-data-prepass` but prove host context delivery through `checkContextDelivery`, which Step 4's text does not reach). No paid call.

## Leaf architecture

Owned: `dev-build-astro/scripts/build-entry.ts`, `derive-page-data.ts` and `extract-template-family.ts` (`--meta-mapping` in place of `--meta-lookup` and the `src/data/shared/meta-lookup.json` default; the plan's `h1` read beside `title` and `description`); `lib/page-data/derive.ts` (hero heading-kind prop), `lib/page-data/status.ts` (`deriveStatusPage`, `deriveSecondaryPage`); the call sites `subroutines/phases/build-verify.md` (`inputs.variants` included), `post-build-gate.md`, `whole-skill-default.md`, `content-extraction.md` (Website Lane command and the lookup lines), `targeted/apply-change.md`, `targeted/apply-site-annotations.md` (frontmatter `inputs:` included), `subroutines/prep/derive-page-data.md`, `.claude/workflow/orchestrator/parallel.md`; the three website blueprints' `development-page-assembly-finalize` and `development-build-verify` bindings; `_shared/scripts/batch-lane.ts` `repair` `SITE_ANNOTATION_INPUT_KEYS`; `shared-data-prepass.md` Step 4 and its output and checklist lines; `compute-content-batch-assignments.md` offer-lane lookup lines; `dev-build-astro/SKILL.md` prepass summary line; tests and fixtures: `.claude/hooks/tests/page-data-build-entry.test.ts` (secondary fixture section markers), `dev-build-astro/test/buffalo-snapshot/` lookup with `buffalo-pages.test.ts` and `buffalo-snapshot.test.ts`, `test/extract-template-family-fixtures/*/meta-lookup.json` with `verify-extract-template-family-fixtures.ts`, `test/offer-privacy/run-fixtures.ts`.

Changed state and consumers: `meta-lookup.json` disappears; its one reader, the derivation, reads the plan. `test-verify` `meta-content-coverage.md` already reads the plan and is unchanged. Readers of page-data `meta.title` and `meta.description` see the same values.

Exclusions: projects with no SEO plan keep the writer `#` line as the H1's earliest producer; the Buffalo client repo (signpost 6a), and no client's SEO plan is committed to the framework.

Interfaces: the plan path comes from the blueprint's `meta_mapping_path` binding, passed as `--meta-mapping`, never from a second path rule. A write-content manifest is told apart from other manifests by a field the manifest already holds (Open for the plan: which).

Open for the plan: which copy `parseMetaMapping` returns when the Quick Reference table and the per-page block differ (its code keeps the table's `title`, `description` and `h1` when both exist) and whether that needs a refusal; whether any status route has a writer page but no plan row on a real plan (Buffalo's `/thank-you` and `/form-error` have rows, slot C 2026-11-22).

## Held disagreements

- Slot C (slots/leaves-review-C.md) wants #832 owned by one of h1-from-seo-plan and specs-hold-no-copies only, and #819 removed from h1-from-seo-plan. A's answer under autopilot: both leaves sit under one issue, `one-home-copies`, which is the completion owner, and `shapes.md` requires every leaf beneath an owner to carry its identities. So both carry #819 and #832, and neither identity closes until both leaves land. Slot B accepts this (slots/leaves-review-B.md).
