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

### 2026-11-25 correction after the re-audit against main (A, under autopilot; signposts 2a and 3a of 2026-11-25)

Main moved since the 2026-11-22 drafts (HEAD bc8ea67550; extract-unit-specs.md changed in 0b6dec6a4b, b7f09f8b08, 48a475a66d, c426298bef; writers-write-the-spec-sections landed). A's corrections, each keeping the result locked above:

- `trust_facts` is not a spec key (extract-unit-specs.md writes `trust_signals`); the named keys are the ones prep writes today: `business.*`, `team`, `location_details`, `offices`, `primary_service`, `primary_location`, `support_contact`, the legal-page record fields `business_address` and `contact_email`, `purchase_facts`, and every `seo.*` key (`seo.keywords` included: the model copies it from `meta-mapping.md` like `title` and `description`). Path keys `product_record_path` and `legal_source_path` stay: they point at the home and copy nothing.
- write-content units have no `context_paths` (init-manifest.md writes `source_paths` only; batch-lane.ts writes none), so "never `context_paths`" is dropped as moot. `unit-outcomes.ts` `inputPathsOf` hashes `spec_path` and `context_paths`; criterion 2 holds as long as record paths stay out of that list.
- writers-write-the-spec-sections moved the hero form into `write-content/libraries/writer-brief.md` § 4 ("the H1, which is `inputs.seo.h1` word for word") and added `check-writing-pages.ts` `heroH1Issues` (commit 3724e308af). Both join Owned; the hero keeps its other fixed lines.
- `PRODUCT_RECORD_MISSING` has no script emitter: prep emits it from extract-unit-specs.md prose. It stays there.
- The read gate admits exactly the union of the handoff work items' `source_paths` (`hook-state-tracking.ts` declared-output authority, `read_business_paths`), and repair units already carry `source_paths` (batch-lane.ts), so criterion 3 needs only the `batch.reads.repair` read list and the new record entries. Charting proof 2026-11-25: `bun test ./.claude/hooks/tests/business-read-guard.test.ts` 4 pass, including "subagent Read of a listed source_paths file is allowed".
- The recordings and their recapture commands are listed in each fixture README (`client-voice-spine/website/README.md`, `local/README.md`, `ecommerce/README.md`) with the files whose change triggers a recapture; the leaf re-records every case whose trigger it touches. Ecommerce captures run on a clean committed tree, one after another (ecommerce README).
- N2 is a `by: standing` grant entry under the 2026-11-23 3b answer (report-owner-sweep/forks/signposts.md `## Needs`, door's reading).

### 2026-11-25 correction after the leaf review (../slots/leaves-2026-11-25-review-B.md B5 to B8, ../slots/leaves-2026-11-25-review-C.md C4 to C6)

A's corrections under autopilot (signpost 3a):

- Keys (B5, C4): `primary_service` and `primary_location` are IA display labels the writer may not derive itself (`kit/contracts.md` Forbidden Reads, `writer-brief.md` §§ 4 and 5 town pages), not record copies, so they stay. The legal-page copies go: `legal_source` (the legal file verbatim), `privacy_context`, `effective_date`, `business_address`, `contact_email`; `legal_source_path` set and listed in `source_paths` becomes the verbatim signal, `LEGAL_SOURCE_EMPTY` stays at prep. Criterion 1's fixture includes a legal unit.
- One path list (B6): prep writes the unit's record paths as one pointer list in the spec; `init-manifest.md` and `batch-lane.ts` `reconcile --add` (which reads only the spec) both copy it into `source_paths` after the voice sources. `batch-lane.ts` create and rewrite forward manifest rows and need no change. `carrySpec` stops requiring `inputs.seo` as well as writing `h1`.
- No `meta-mapping.md` in `source_paths` and no fit criterion (C6, supersedes the 2026-11-22 leaf-review bullet that added them): after both leaves the writer page carries no H1, the spec holds no `seo.h1`, and `heroH1Issues` and rule 11 are gone, so the writer has no output that needs the H1 text, while `write-batch` Turn 1 reads every `source_paths` file whole (the fixture plan is 39,888 bytes). `batch-size-fit.ts` `fitSlot` measures rendered handoff bytes, not files read, so the fit criterion could not catch the read growth it was meant to bound.
- Model-facing instructions and tests that state the old contract join Owned (B6, B7): `writer-brief.md` §§ 5 and 7, `write-batch/SKILL.md` `## Work`, `targeted/{missing-sections,violations,rendered-review}.md`, `lanes/website.md` `## Input`; `capture-website.ts` `rewrite` case (reads `inputs.seo.title`), `website-rewrite.test.ts`, `website-writer-voice.test.ts`, `website-writer-context.test.ts`, and the `client-voice-spine.test.ts` stage 3 `source_paths` and `WEB_UNDECLARED` assertions (the negative read uses a business file outside `source_paths`).
- Captures (B8, C5): `capture-verify.ts` (`verify/website`) joins the re-record, since stage 6 requires `review/website`, `verify/website`, `website/refine` and `website/repair` recorded no earlier than `website/happy`. Every driver refuses a dirty worktree (`createReplayConsumer` `DirtyWorktreeError`) and writes its recording back, and refine, repair, review and verify read the new happy recording, so the captures run one after another in README order, each committed before the next: the independent cases, then the refine and repair inputs rebuilt from the new happy homepage, then refine+repair and the website review, then verify. "Side by side" is withdrawn.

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

Exclusions: the amend skill to record-amend-skill; review checks to review-edit-guards; the build's H1 read to h1-from-seo-plan.

### Signposts of the 2026-11-25 session (issues/chart/report-owner-sweep/forks/signposts.md, copy in issues/chart/one-home-per-fact/forks/signposts.md)

A's picks under full autopilot (operator words 2026-11-25 "Full autopilot mode"), not operator words: 1a, 2a, 3a, 4a, 5a, 6a, 7a. They govern this session; the 2026-11-22 picks above are kept as history. The ones that steer this leaf: 1a one home per fact, a test exists only as a done-criterion's proof and the leaf deletes tests it makes redundant, paid launches under the standing 3b answer; 2a check each parked draft against main and hand off what is now unblocked; 3a fix the earliest point that makes the bad state impossible and delete what it makes redundant, add only what removal cannot prevent; 6a a deterministic test at the real boundary over fixtures and recorded output. Operator words this session (report-owner-sweep/INTAKE.md `## Source: operator door message 2026-11-25 (switch-on)`): "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: which facts a page uses and how the writer words them are model choices and take no test; what the spec holds, what `source_paths` lists and what the read gate admits have one right answer and are proven at the prep scripts, `batch-lane.ts` and the PreToolUse read gate. Model-facing inputs change (`extract-unit-specs.md`, `kit/contracts.md`, unit templates, `write-batch/SKILL.md`, `lanes/website.md`), so the recorded prep, write and review stages are stale and are re-recorded once, the smallest fresh interaction through the real consumers, under this leaf's `by: standing` grant entry (readiness.yaml), every launch through `akrogon run-check` with its budget sized from `issues/timings.jsonl` (recorded green website captures 0.4 to 8.7 minutes; session timeout 30 minutes, `.claude/workflow/scripts/lib/session-trace.ts` `SESSION_TIMEOUT_MS`). The captures run one after another in README order, each recording committed before the next (every driver requires a clean committed worktree, and later captures read the new happy recording). page-data-by-script's `page-data-spine-rerecord` has landed, so its recordings are the base this leaf re-records from.

## Leaf architecture

Owned: `write-content/subroutines/prep/extract-unit-specs.md` (removed keys; the record path pointer list; the `check-purchase-facts.ts` caller line), `subroutines/prep/init-manifest.md` (`source_paths` gains the pointer list; `REWRITE_SOURCES_CHANGED` stops counting record paths as voice sources, prose only, read by the reviewing seat), `kit/contracts.md` (H1, legal and spec field lines), `libraries/writer-brief.md` §§ 4, 5 and 7, `subroutines/units/*.md` H1 lines and their `From Unit Spec`, `Forbidden Reads` ("Facts should be in the spec") and `Step 1` sections (`legal-page.md` verbatim signal), `subroutines/targeted/{missing-sections,violations,rendered-review}.md`, `scripts/carry-wireframe-briefs.ts` (`carrySpec`), `scripts/check-purchase-facts.ts` (deleted) with `capture-purchase-facts.test.ts` and the `repair-rule-text.test.ts` case, `test-verify/scripts/check-writing-pages.ts` (`heroH1Issues`) and its cases in `check-writing-pages.test.ts`, `write-review-copy/subroutines/lanes/website.md` (rules 10 and 11, `## Input`), `write-batch/SKILL.md` (`batch.reads.repair`, `## Work`), `_shared/scripts/batch-lane.ts` (`reconcile --add`), `hooks/tests/ia-spine.test.ts` stage 8, `client-voice-spine.test.ts` (`inputs.seo.h1`, spec fact keys, stage 3 `source_paths` and `WEB_UNDECLARED`), `website-rewrite.test.ts`, `website-writer-voice.test.ts`, `website-writer-context.test.ts`, `client-voice-spine/scripts/capture-website.ts` (`rewrite` case title source), and the client-voice-spine recordings with their capture inputs.

Changed state and consumers: specs lose keys read by the targeted repair routes, review rules 8 to 11, `check-writing-pages.ts` and the legal unit file; the read gate (`hook-state-tracking.ts` declared-output authority) builds `read_business_paths` from the work items' `source_paths`, so record files listed there become readable and nothing else does; `unit-outcomes.ts` `inputPathsOf` hashes `spec_path` and `context_paths` only, so record paths in `source_paths` do not change a unit's revision; `init-manifest.md` `REWRITE_SOURCES_CHANGED` compares `voice.sources` with `source_paths`.

Exclusions: the Buffalo client repo (signpost 6a); wireframe briefs (`facts/trust.yaml#disclosures` stays a required topic); `area_facts` and `reviews` carry scripts; IA display labels; the build's H1 read belongs to h1-from-seo-plan.

Open for the plan: which record files each unit type needs (office pages their location record, product pages their product record, legal pages their legal source and privacy context, every page the core business records), from the current prep text; the pointer list's key name; whether `trust_signals` entries are references (kept) or copies (removed), from the commerce template.

## Held disagreements

- Slot C (slots/leaves-review-C.md) wants #832 owned by one of h1-from-seo-plan and specs-hold-no-copies only, and #819 removed from h1-from-seo-plan. A's answer under autopilot: both leaves sit under one issue, `one-home-copies`, which is the completion owner, and `shapes.md` requires every leaf beneath an owner to carry its identities. So both carry #819 and #832, and neither identity closes until both leaves land. Slot B accepts this (slots/leaves-review-B.md).
