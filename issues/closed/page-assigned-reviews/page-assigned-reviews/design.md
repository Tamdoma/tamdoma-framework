# Design: page-assigned-reviews

## Binding decisions, verbatim

Copied from the chart `issues/chart/writer-follows-spec/`. Seed-decision Taken sections are copied whole; A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #720 (forks/seed-decision-720.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

The reviews `customers/google-reviews-by-page.md` assigns to a page appear on that page.

seed decision from Tamdoma/tamdoma-framework#720, taken at import on 2026-11-19, not asked, decided by ivanjuras

### 720 how page-assigned reviews reach the page (forks/review-assignment.md, Taken)

A's pick under full autopilot, 2026-11-19 (signposts 2a identity written once by the stage that knows it, 3a no new gate, 7a fail loud, no fallback; operator values: removing over adding).

1. Record shape. `admin-add-business-records` declares it once: a row assigned to a page carries the page's route as its label; `Pool <service>` rows are the record author's reserve; `Note:` rows are notes. The person who writes the record decides which review sits on which page, by listing it under that route. No script allocates pools.
2. Carriage. One script in `write-content/scripts/`, called by a new prep step after Step 5c, copies each route's rows byte for byte into that spec's `inputs.reviews[]` (reviewer, stars, quote, source path). The step always runs and every spec gets `inputs.reviews`, `[]` when the record is absent or assigns nothing, so a missing key only ever means the step did not run. Pool and note rows never enter a spec. `inputs.reviews` joins the Step 2.6b allowlist and `kit/contracts.md`, and `_shared/business-data-discovery.md` lists the record.
3. A route label no planned page has is named in prep Step 7 gaps and in the prep result, with the record path to fix. Prep does not halt over it (Step 5b precedent). A page with rows but no section whose brief asks for reviews is named in Step 7 gaps. Nothing is filled from a sibling, a pool, testimonials or VOC.
4. Writer rule, `writer-brief.md` § 2 (customer words, B, C, D): every `inputs.reviews` row is quoted word for word, once, with its reviewer as given, in the section whose brief asks for reviews or testimonials. A `voc/research.md` quote is never presented as this client's review.
5. `check-writing-pages.ts` allows a proper-noun surface that sits inside one of the page's own `inputs.reviews` quotes. The same surface elsewhere on the page still fails.

Rejected: a model label match at prep (A's map; misplaces silently and differently per run); a label grammar or `{office, area, service}` selectors (the labels follow no grammar, and selectors need page-plan fields only the local-page-plan chart adds); record-order pool allocation with a held set (gives reviews to whichever pages come first, and is the set-level choice the record author already makes); a duplicate-quote halt (pool rows repeat page rows by design, and a halt is a new gate); halting prep on a stale label (one row would block every spec).
Standing dissent: D holds that page-rows-only empties the lock for pest-by-town pages (D X2) and that stale labels should resolve through place and service. C holds selectors are needed for pre-IA records. Both answered by point 1: the author assigns by route, and Buffalo confirms the plan exists first.
Consequence recorded for the operator: the Buffalo record must be relabelled to routes in the consumer repo before its reviews reach pages (signpost 7a, outside the charts).

#### Correction 2026-11-19 (A's, after the final-shape check; Final-shape checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/final-check-B.md`, `-C.md`, `-D.md` (brief `final-check-brief-<X>.md`).)

Replaces points 1, 3 and 5; points 2 and 4 stand with the change to the no-section case below.
1. The record shape declares the row body too: `- <label>: <reviewer>, <stars> stars: "<quote>" (source: <source>)`. A label starting with `/` is a route; `Pool <service>` is reserve; `Note:` is a note and covers do-not-quote and caution lines. Any other label is unrecognised (D D1, B X2, C).
3. An unrecognised label or a route no spec has halts the step with the label and the record path, as Step 5b halts on a bad key (`allocate-area-facts.ts` `UNIT_UNKNOWN`; B X1). The halt names the fix: correct the record with `admin-add-business-records` and rerun the step. This corrects the earlier "report, do not halt", whose Step 5b precedent was wrong.
4a. When no section's brief asks for reviews or testimonials, the writer quotes none of the rows and names them under Open (D D2). Prep keeps no gap list for it.
5. `check-writing-pages.ts` removes each carried quote and reviewer text, matched exactly, from the page text it scans for proper nouns before the evidence pre-check and the validation run, so neither sees them (C, D D3, B X3). The landing lane is unchanged. `write-content/SKILL.md`'s customer data categories list the record (C).
Rejected: report-only for a bad label (Buffalo's 34 page labels would all give `[]` silently, B X1).

### Exclusions

- forks/writer-spec-lock-findings.md and seed #721 belong to the writers-write-the-spec-sections leaf (handed later).
- forks/claim-rule.md, forks/town-pages.md and seed #722 belong to the writers-write-full-unique-pages leaf, which words the website review lane on `inputs.reviews`; this leaf edits only the lane's byte-identical list there.
- forks/status-page-order.md and seed #718 belong to status-pages-get-a-writer.
- forks/write-batch-budget.md is Off route.
- Not built: pool allocation, a duplicate-quote check, any writer path for `customers/google-reviews-by-service.md`, relabelling Buffalo's record (consumer repo, signpost 7a; recorded for the operator).

/home/ivan/.akrogon/releases/f0f853a5974e0214db353ee44d2e846ad2e5c67c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the copy step has one right answer per row (route, byte-exact quote) and is a script proven by its own CLI test on synthetic records and specs, with a one-character deliberate break; an unknown label or route stops loud (exit 1) with no fallback (signpost 7a). The checker change is mechanical and proven by the checker's own CLI test. Whether the writer quotes the right review in the right section is the model's choice: writer-brief § 2 states the rule, the reviewing seat reads the rendered worker, and no paid call is bought for it; what stays unproven is a written page quoting a carried review, which a later real run shows. All review text and reviewer names in fixtures are synthetic (signpost hard limit).

## Leaf architecture

Owned surfaces: `.claude/skills/admin-add-business-records/SKILL.md` (record row shape for `customers/google-reviews-by-page.md`), `.claude/skills/_shared/business-data-discovery.md` and `.claude/skills/write-content/SKILL.md` customer data categories (list the record), a new script in `.claude/skills/write-content/scripts/` with its CLI test, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (new step after Step 5c, Step 2.6b allowlist), `.claude/skills/write-content/kit/contracts.md` (`inputs.reviews`), `.claude/skills/write-content/libraries/writer-brief.md` § 2 (review rule), `.claude/skills/test-verify/scripts/check-writing-pages.ts`, `.claude/skills/test-verify/scripts/proper-noun-core.ts`, and one line of `.claude/skills/write-review-copy/subroutines/lanes/website.md` (carried review quotes kept byte-identical).

Interfaces: a `/`-leading label (route) and a `Pool <service>` label (reserve) take the body `<reviewer>, <stars> stars: "<quote>" (source: <source>)`; a `Note:` row is free text; any other label, a non-matching route or pool body, or a route no spec under `spec_output_path` has: exit 1 naming the label and the record path to edit by hand (`admin-add-business-records` is create-only). Labels are checked against every spec; in Rewrite Mode only the selected specs are written, as Step 5b's `allocate-area-facts.ts` does. Output: every spec gets `inputs.reviews: [{reviewer, stars, quote, source}]`, `[]` when the record is absent or assigns nothing; quotes are the record's exact bytes. Follows the request-to-script pattern of Step 5b (`allocate-area-facts.ts`).

State changes and consumers: `check-writing-pages.ts` builds the proper-noun allowlist only when `requiresProperNounEvidence` finds candidates, and `loadEvidenceRecords` stops with `MISSING_INPUT` when no evidence records exist, and both read the page from its file path (`extractCandidatesFromMarkdown`, `validateProperNounSources`), so `proper-noun-core.ts` changes to scan page text with the carried quote and reviewer text left out; a page whose only names sit in carried text then builds no allowlist and needs no evidence records. Its consumers keep passing: the landing-copy path in `check-writing-pages.ts` and `.claude/hooks/tests/client-voice-spine.test.ts` (`validateProperNounSources`). Open for the plan: the interface (page text in place of a path, or the carried strings as an argument). The checker reads `inputs.reviews` when present; an absent key leaves nothing out, so committed specs and recordings without the key pass unchanged. The website review lane's Step 12 restores dropped sourced quotes as brief misses; with this leaf, carried reviews are the sourced quotes (writers-write-full-unique-pages leaf words the lane).

The record's lines in `_shared/business-data-discovery.md` and `write-content/SKILL.md` data categories say it is read by the reviews script only and prep never copies from it, so pool and note rows cannot reach a section brief.

Exclusions: no pool allocation, no duplicate-quote check, no Buffalo record migration (consumer repo, signpost 7a); `customers/google-reviews-by-service.md` gets no writer path.

Open for the plan: the exact match unit for removing carried text from the proper-noun scan (whole quote string or per line).
