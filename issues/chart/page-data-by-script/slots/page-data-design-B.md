# Blind notes, slot B: page-data-design

All evidence is tier `better-than-training` (inspected code on framework main `154753429c`, or a measured result), read 2026-11-22. S = `.claude/skills`, W = `.claude/workflow`. Facts on `approved-page-data.js`, `parallel.md`, `batch-lane.ts`, `unit-outcomes.ts`, `generate-status-pages.mjs` and `finished-site-review.md` come from Haiku read passes with path and symbol. I read `extract-template-family.ts`, `kit/section-content.ts` and `_shared/libraries/binding-resolution/index.js` myself.

## Measurement (M)

Main's `extract-template-family.ts` run on Buffalo's writer pages and compositions, output to a temp folder, nothing written to either repo. Members taken from each template file's `pages[]`. No `--meta-lookup` passed.

- M1. 5 of 10 families pass, 82 of 123 members written. 29 pages take 0.17 s.
- M2. 5 families halt (41 members): `location-sanborn`, `industry`, `home`, `location`, `service-location-bed-bugs-sanborn`. Every halt is `SECTION_FIELD_EMPTY ... shown:items` or `shown:steps`. Buffalo's own copy of the script passes `location-sanborn` and `industry`. The two repos differ in `lib/composition/section-contract.js` (`shownFieldErrors`: Buffalo has a `bodyCovered` rule, main has `blankShownCovered`).
- M3. The first halt is not a thin page. `east-amherst` `services-grid` holds 12 linked list items. The composition says `"shape": "child-listing"`, and `applyRoleProjection` case `child-listing` reads `tableRows` only, so `items` stays empty. The agent filled `items` from the list.
- M4. That section's binding binds five props (`heading`, `intro`, `items`, `groups`, `outro`) to the same bare ref `services-grid`. The binding does not say which writer unit feeds which prop.
- M5. `service-location` (29 pages, 522 shared sections) against Buffalo `_approved`: 422 sections hold the same word set, and 476 hold at least 95 percent of the approved words. The lowest are heroes (58 to 71 percent), where approved data holds `ctaText`, `secondaryCtaText`, `formTitle`, `submitLabel`.
- M6. Approved pages carry `meta`, `route`, `slug`, `pageType` at top level. Script pages carry none.
- M7. Entry fields differ. Approved: `heading` on all 522, `content` 234, `intro` 168. Script: `heading` 87, `body` 58, `subheadline` 29, no `content` or `intro`.
- M8. Double storage: in 426 of 522 approved sections more than half of the block words repeat in typed fields. In script output 122 of 522.
- M9. Approved block keys include `items` (32), `ordered` (20), `attribution` (4). `toBlock` in `kit/section-content.ts` reads only `heading`, `content`, `shape`.
- M10. The script stops at the first misfit. `location-sanborn` wrote 0 of 6 and `service-location-bed-bugs-sanborn` wrote 4 of 6.
- M11. The Buffalo walk was writing files during the run (render-verify captures, hook state). Any fixture needs a named commit.

## Q1 Shape

Pick: (c), built as typed props. The composition `binding.props` is the declared shape of a section. One schema module owns the rule from writer unit to prop. The extractor writes only those props and components read only those props. Prose is one typed prop. `blocks[]` is not stored beside typed props for the same unit.

- Reason: the binding already names the props a component takes (M4), and `resolvePropValues` in `binding-resolution/index.js` is already shared by the composer check (`S/design-create-compositions/scripts/lib/candidate-binding.js`) and the extraction check (`section-contract.js`). The missing piece is the unit-to-prop rule, which today is the agent's choice (`content-extraction.md`: "The agent chooses the entry structure its content needs") and in the script is a role table that fits one markdown form (M3).
- Cost: a closed set of prop kinds (heading, lead prose, collection, ordered steps, trailing prose, links, quote) declared once. `applyRoleProjection` is rewritten to accept a list, a table or H3 units for a collection prop. `S/dev-build-astro/kit/contracts.md` section D "render all blocks" and the block helpers in `section-content.ts` go. Component guidance changes, which is model-facing (paid re-record, N2).

Rejected:
- (a) typed fields with no shared module: three key lists exist today (`applyRoleProjection`, the key lists in `section-content.ts`, `section-contract.js`) and they would keep drifting.
- (b) blocks only: components need typed collections for cards and steps, free block keys are what dropped content (M9, #821), and the walk's own data moved to typed fields (M7).
- (d) both with a no-repeat rule: it keeps two homes and adds a check on top, which the #826 lock rules out. The script itself repeats today (M8).

Pitfalls:
- A collection prop that accepts list, table and H3 can guess wrong on mixed sections. Removed by a halt that names the section when two forms are present.
- Props named per component drift from the closed kind set. Removed by the component map declaring each prop's kind, read by the same module.

## Q2 Where derivation runs

Pick: (b). The script runs as the first step of every framework build and rewrites the family folders under `src/data` in full. No `_approved`. The files stay on disk so the Astro project builds alone.

- Reason: `post-build-gate.md` builds with `npm run build` inside the project, `S/dev-build-emdash/scripts/build-seed.ts`, `lib/route-families.ts` and `fill-local.ts` read data files, and a handed-over site must build without `.spec/` and `.claude/`. Run time is not a factor (M1).
- Cost: a hand edit to a family data file is overwritten by the next build. That is intended, and git shows it.

Rejected:
- (a) no stored file (Astro loader or prebuild reading `.spec/`): the site's build would depend on framework paths and bun, which breaks handover and the EmDash readers.

Pitfalls:
- A phase that calls `npm run build` directly builds on old data (#823 again). Removed by one build entry command (script, then build) that every phase and gate calls, with no other documented build command.
- Stale files of removed members stay in the folder. Removed by deleting the family folder before writing.

## Q3 Custom and secondary pages

Pick: (a), as a second leaf after family pages land.

- Reason: keeping agents for 11 pages keeps the whole second path alive: `dev-extract-batch`, the extraction manifest and `batch-lane.ts` rewrite and sync on it, extraction unit outcomes, `check-extracted-entries.js`, `data-extraction-finalize`, the "Selected-page rewrite" steps and the review's producer routing.
- Evidence: per-page compositions already exist (`custom/<slug>.json`, 6 on Buffalo). The script already imports `lib/composition/n1-source.js` and has `resolveSharedSourceSlices`. Its header says "CUSTOM N:1 slicing is out of scope".
- Cost: N:1 slicing in the script and a proof on Buffalo's 6 custom pages. Effort is low confidence, I did not run it.

Rejected:
- (b) custom pages stay on agents: 8 percent of pages would keep 100 percent of the machinery and #834's lost-record path.

Pitfalls:
- A custom page whose mockup splits one writer section across several components in a way no rule covers. Removed by the composer stating the split in the binding (`ref` with a fragment, which `parseRef` already supports), never by an agent at extraction.

## Q4 A writer page that does not fit its binding

Pick: (a) always, plus (b) only for edits made after compositions exist, using the same script in a no-write check mode.

- Reason: compositions are made from written content, so at first writing there is no binding to check against. The misfit cases in the seeds (#817) are copy edits after composition. Running the one script in check mode at the end of `write-review-copy` and a rewrite is the owning step's boundary, and it lets the extraction agent stage and its finalize checker be deleted (the signposts' reading of "simplify").
- Cost: the script must report every misfit of every page in one run with file and line. Today it exits at the first (M10).

Rejected:
- (a) alone: a copy edit would fail only at the next build, after the review step closed, which is the late catch the lock asks to remove.
- (b) as a separate parser in `write-content`: a second parser would drift from the script.

Pitfalls:
- "Empty shown prop" is today's only halt on Buffalo and the two repos disagree on the rule (M2). Removed by settling one shown rule with the thin-state chart before this leaf's criteria are written.

## Q5 Status pages

Pick: (a). `/thank-you` and `/form-error` data come from their writer pages through the same script, and `STATUS_COPY` seeding is deleted.

- Evidence: Buffalo has `custom-pages/thank-you.md` and `custom-pages/form-error.md`. `S/write-content/subroutines/units/custom-page.md` has a "Status pages" block. `generate-status-pages.mjs` seeds from `STATUS_COPY` only when the file is absent and never rewrites it.
- Cost: status pages have no composition on Buffalo (`custom/` holds 6 other pages), so a fixed framework binding for the status archetype is needed. The generator keeps its non-copy work (schema graph, the `STATUS_PANEL_MISSING` halt).

Rejected:
- (b) the generator refreshes from the writer file: a second extractor with its own parse.

Pitfalls:
- A site with no writer status page loses its fallback copy. Removed by halting with the missing unit named, not by keeping the constant.
- Whether `/404` has a writer page is unchecked (low confidence).

## Q6 What else goes

Pick:
- Delete: `approved-page-data.js`, `verify-approved-page-data-fixtures.ts`, the save step in `S/dev-build-astro/subroutines/finalize/coverage.md`, steps 3 to 5 of "Selected-page rewrite" in `W/orchestrator/parallel.md`, family units in `compute-content-batch-assignments.md`, the extraction manifest and its unit-outcome records (all of them once Q3 lands), the `dev-extract-batch` producer in `finished-site-review.md` and its "select all template members for extraction" step (`479887b09b`), and the agent-output checks in `check-extracted-entries.js`.
- Repoint to `src/data`: the import in `page-assembly.md`, `render-paragraph-coverage` (`scripts/lib/route-pairing.ts`, `INDEX.md`), the three EmDash scripts and `convert.md`, `test/offer-privacy/run-fixtures.ts`.
- Keep: `unit-outcomes.ts` and `batch-lane.ts` for writer units.
- Owner of findings afterwards: a script misfit names the writer page or the composition, so the producer is the writer or the composer. A rendered finding on text goes to the writer, on layout to the composer or component. A wrong script result is a framework defect and goes to the operator path. No extraction producer remains.

- Reason: approval belongs to the home. Writer pages already carry approved markers (`APPROVED_MARKER` in the script) and review outcome records, so a second approved copy of derived data has no job.

Pitfalls:
- A reader of `_approved` missed by grep breaks silently. Removed by deleting the folder in the fixture site and running the EmDash and coverage tests.
- Recorded fixtures that hold agent JSON keep the old shape alive in tests. Removed by regenerating them with the script in the same leaf.

## Q7 Proof

Pick: a committed snapshot of Buffalo writer pages, compositions and manifest at a named commit for three families (`service-location`, `location-sanborn`, `service-location-bed-bugs-sanborn`), with two script-only assertions.

- A1. Completeness against the writer page: every text unit of a bound writer section appears in that page's data once. No drop (#821) and no repeat (#806). The oracle is the writer page, not agent data.
- A2. Render: build the framework's fixture site from script data and run the existing `render-paragraph-coverage` check from data to dist.
- A one-time diff against `_approved` (as in M5 to M7) lists what components still need. It is a report, not a gate.
- Cost: no model run. A paid end-to-end happens on the next real walk, not as a Buffalo re-record.

Rejected:
- Byte equality with `_approved`: that data holds the agent defects #826 lists, plus composition labels and a site-local shape (M5, M7).
- A browser review as proof: paid, and it re-tests rendering, not derivation.
- Rendering Buffalo's own site from script data: its components read fields the script does not write (M7), so it would need component edits in a repo that must not change.

Pitfalls:
- A fixture cut while the walk is running mixes revisions (M11). Removed by cutting from one Buffalo commit.
- Today the fixture would be red on 2 of the 3 families (M2). That is the leaf's first failing test, by design.

## Questions the fork does not ask

- U1. Which rule maps a writer unit to a prop when a binding binds several props to one bare ref (M4)? This is the work the agent does today, and Q1 cannot land without it.
- U2. Which shown rule is canonical, Buffalo's `bodyCovered` or main's `blankShownCovered` (M2)? It decides whether 41 of 123 members pass, and it is tied to #805 and need N3.
- U3. Who supplies `route`, `slug`, `pageType` and `meta` (M6)? The page map and `--meta-lookup` can, but the components' reads need checking.
- U4. Hero and form labels (`ctaText`, `secondaryCtaText`, `formTitle`, `submitLabel`) come from the composition, not the writer (M5). Is the composition their one home, or are they copy that the writer and review should own?
- U5. Is the family key the template file stem? Buffalo's uncommitted diff makes it so (`S/_shared/scripts/family-membership.ts`), and Buffalo has several template files per page type. I bypassed the resolver, so main's behavior here is unmeasured.
