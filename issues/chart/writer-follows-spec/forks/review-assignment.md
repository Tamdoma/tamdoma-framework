# #720 how page-assigned reviews reach the page

## Question

Q1. Who turns a review row's page label into a spec route, and in what record shape? Q2. What happens to pool rows, note and exclusion rows, duplicates, an unmatched label, a page with no rows and an absent record? Q3. Where does the writer place carried reviews, and how does a verbatim quote pass `proper-noun-source`?

### Carries

Lock: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-720.md`. Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/signposts.md` (2a identity written once and carried, missing stays missing; 3a no new gate; 7a consumer files are evidence only). Related: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-721.md` (writer-brief § 4 rewrite). Operator late message 2026-11-19: holes in decisions may be fought.

## Findings

Opening map merged in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-merged.md` section K1, with each slot's evidence in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-{A,B,C,D}.md`.

Rebuttals: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-rebuttal-B.md`, `-C.md`, `-D.md`. Buffalo agent answers: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/buffalo-answers-1.md` (questions `buffalo-questions-1.md`).

- Buffalo Q3: an IA existed before the record (IA log 2026-11-10, record 2026-11-11), and route labels are workable when the record is refreshed after an IA change. The record's one routed label is stale after #704 (B R2, D X1).
- Labels are free text that names two services or none (`Pool Rodents, species not named (fallback for rat or mouse pages)`, `Pool Other pests (not on the list)`), so no stated grammar fits them (B R2). Page-plan `office` exists only on town and geo entries (B R2, `plan-units.ts:76`).
- Pools: 127 pool texts duplicate a page-labelled text by design (D X3). Pool supply is far below page count (cockroaches 4 usable reviews, 25 planned town pages) so record-order allocation hands reviews to whichever pages come first (B R3).
- `proper-noun-core.ts` flags titled names and "at/from <Name> Studio|Clinic|..." affiliations in authored pages, with no shelter for a verbatim quote (C, D X4). Plain reviewer names are not candidates.
- 116 of 129 Buffalo specs hold a review or testimonial section (B R5).

## Taken

A's pick under full autopilot, 2026-11-19 (signposts 2a identity written once by the stage that knows it, 3a no new gate, 7a fail loud, no fallback; operator values: removing over adding).

1. Record shape. `admin-add-business-records` declares it once: a row assigned to a page carries the page's route as its label; `Pool <service>` rows are the record author's reserve; `Note:` rows are notes. The person who writes the record decides which review sits on which page, by listing it under that route. No script allocates pools.
2. Carriage. One script in `write-content/scripts/`, called by a new prep step after Step 5c, copies each route's rows byte for byte into that spec's `inputs.reviews[]` (reviewer, stars, quote, source path). The step always runs and every spec gets `inputs.reviews`, `[]` when the record is absent or assigns nothing, so a missing key only ever means the step did not run. Pool and note rows never enter a spec. `inputs.reviews` joins the Step 2.6b allowlist and `kit/contracts.md`, and `_shared/business-data-discovery.md` lists the record.
3. A route label no planned page has is named in prep Step 7 gaps and in the prep result, with the record path to fix. Prep does not halt over it (Step 5b precedent). A page with rows but no section whose brief asks for reviews is named in Step 7 gaps. Nothing is filled from a sibling, a pool, testimonials or VOC.
4. Writer rule, `writer-brief.md` § 2 (customer words, B, C, D): every `inputs.reviews` row is quoted word for word, once, with its reviewer as given, in the section whose brief asks for reviews or testimonials. A `voc/research.md` quote is never presented as this client's review.
5. `check-writing-pages.ts` allows a proper-noun surface that sits inside one of the page's own `inputs.reviews` quotes. The same surface elsewhere on the page still fails.

Rejected: a model label match at prep (A's map; misplaces silently and differently per run); a label grammar or `{office, area, service}` selectors (the labels follow no grammar, and selectors need page-plan fields only the local-page-plan chart adds); record-order pool allocation with a held set (gives reviews to whichever pages come first, and is the set-level choice the record author already makes); a duplicate-quote halt (pool rows repeat page rows by design, and a halt is a new gate); halting prep on a stale label (one row would block every spec).
Standing dissent: D holds that page-rows-only empties the lock for pest-by-town pages (D X2) and that stale labels should resolve through place and service. C holds selectors are needed for pre-IA records. Both answered by point 1: the author assigns by route, and Buffalo confirms the plan exists first.
Consequence recorded for the operator: the Buffalo record must be relabelled to routes in the consumer repo before its reviews reach pages (signpost 7a, outside the charts).

### Correction 2026-11-19 (A's, after the final-shape check; Final-shape checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/final-check-B.md`, `-C.md`, `-D.md` (brief `final-check-brief-<X>.md`).)

Replaces points 1, 3 and 5; points 2 and 4 stand with the change to the no-section case below.
1. The record shape declares the row body too: `- <label>: <reviewer>, <stars> stars: "<quote>" (source: <source>)`. A label starting with `/` is a route; `Pool <service>` is reserve; `Note:` is a note and covers do-not-quote and caution lines. Any other label is unrecognised (D D1, B X2, C).
3. An unrecognised label or a route no spec has halts the step with the label and the record path, as Step 5b halts on a bad key (`allocate-area-facts.ts` `UNIT_UNKNOWN`; B X1). The halt names the fix: correct the record with `admin-add-business-records` and rerun the step. This corrects the earlier "report, do not halt", whose Step 5b precedent was wrong.
4a. When no section's brief asks for reviews or testimonials, the writer quotes none of the rows and names them under Open (D D2). Prep keeps no gap list for it.
5. `check-writing-pages.ts` removes each carried quote and reviewer text, matched exactly, from the page text it scans for proper nouns before the evidence pre-check and the validation run, so neither sees them (C, D D3, B X3). The landing lane is unchanged. `write-content/SKILL.md`'s customer data categories list the record (C).
Rejected: report-only for a bad label (Buffalo's 34 page labels would all give `[]` silently, B X1).

### Charting observations 2026-11-19 (A, framework 1b553644e, free)

- `bun test ./.claude/hooks/tests/check-writing-pages.test.ts`: 40 pass, 0 fail. Reaches the `proper-noun-source` finding on an authored page naming "Dr. Alan Reyes, MD" with no evidence record, and on the landing path a missing evidence folder gives a finding, not an input error. Limits: no carried-quote case; whether the website path with no evidence records reaches `loadEvidenceRecords`' `MISSING_INPUT` is the leaf's own done-criterion 5.
- `bun test ./.claude/hooks/tests/inject-context.test.ts`: 46 pass, 0 fail (write-batch render).

### Correction 2026-11-19, after the leaf review (A's; reviews `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-review-B.md`, `-D.md`)

1. Row grammar: a `/` label and a `Pool <service>` label take the body `<reviewer>, <stars> stars: "<quote>" (source: <source>)`; a `Note:` row is free text. A `/` or `Pool` row whose body does not match, or any other label, stops with exit 1 (D R2).
2. The stop names the record path and says to edit that file by hand; `admin-add-business-records` is create-only (B R1).
3. Labels are checked against every spec under `spec_output_path`, and in Rewrite Mode only the selected specs are written, as Step 5b does (B R2).
4. The record's line in `write-content/SKILL.md` data categories and `_shared/business-data-discovery.md` says it is read by the reviews script only and prep never copies from it (B R3).
5. `proper-noun-core.ts` is owned: its candidate scan reads the page text with the carried quote and reviewer text left out, so a page whose only names sit in carried text needs no evidence records and builds no allowlist (D R1, R3). Its direct consumer `.claude/hooks/tests/client-voice-spine.test.ts` (`validateProperNounSources`) keeps passing. Open for the plan: the interface (page text in place of a path, or the carried strings as an argument).
6. The website review lane's byte-identical list gains carried review quotes, so review never edits one (B R4). One line in `write-review-copy/subroutines/lanes/website.md`.
7. `check-writing-pages.ts` reads `inputs.reviews` when present; an absent key leaves nothing out of the scan, which is stricter, never looser, so committed specs and recordings without the key keep passing unchanged (C; `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-review-C.md`).
