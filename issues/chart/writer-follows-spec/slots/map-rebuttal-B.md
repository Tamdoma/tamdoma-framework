# Rebuttal, chart writer-follows-spec, slot B

Evidence dated 2026-11-19. "Buffalo" is `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/`. Points I agree with are skipped.

## K1 #720

R1. Line 11, "Model match at prep, script copies bytes (A)". Wrong option.
- A model matching "Alden" or "Sanborn office" to a route fails silently. A review on the wrong town page passes every gate, because the quote is real and sourced.
- Consequence: the one defect this report exists to remove (reviews on the wrong page) moves from "missing" to "misplaced and invisible".

R2. Line 11, route keys (B) against selectors or label grammar (C, D). A fact that cuts against my own pick, so the door has it.
- The only routed label in the Buffalo record is already stale: `Location page Buffalo office (/locations/buffalo-ny/)` (`.spec/shared/business/customers/google-reviews-by-page.md`, first Location rows). That route is now a redirect and the office landing is `/` (Buffalo `ia/buffalo-exterminators.md:204`, #704).
- So route keys will halt after an IA redo, as predicted. The halt names one label and the repair is one edit. A selector or grammar survives the redo, but it needs name rules the record does not follow.
- Evidence against a label grammar (D): the labels are free text. `Pool Rodents, species not named (fallback for rat or mouse pages)`, `Pool Bed bugs (explicit first, then implied)`, `Pool Commercial and landlord`, `Pool Other pests (not on the list)` (same file, label list). One label covers two services, and others name none.
- Evidence against selectors now (C): page-plan `office` exists only on town and geo entries today (#710 intake, `plan-units.ts:76`). Selectors depend on the local-page-plan chart.

R3. Line 12, pool allocation in record order with a held set (D). Not defensible on this supply.
- Buffalo "Gaps" row: cockroaches have 4 usable reviews, fleas 2, flies 1. Buffalo plans 25 cockroach town pages.
- Consequence: the first 1 to 4 pages in tree order get reviews and the other 21 get none. Which towns win is an accident of page order. That is the #719 allocator defect built again in a second script.

R4. Line 15, "Page with no rows: `[]` ... Absent record: step skipped". These two together give "no reviews" two shapes: `[]` when the record exists and no key when it does not.
- Consequence: the writer rule and any later reader must handle both. Pick one. I now defend: the script always runs and always writes `reviews: []` or rows, so a missing key means prep did not run the step.

R5. Line 17, "Assigned reviews but no review-hosting section: Step 7 gap report" (D). Agree, with a size: 116 of 129 Buffalo specs have a testimonial or review section (grep of `context/writing/buffalo-exterminators/unit-specs/*.yaml`). The 13 without are 8 service pages, 4 custom, 2 legal and contact. Location pages have one (`alden.yaml` sections). The gap is small, so a report is enough.

## K2 #718 with #721

R6. Line 23, "No edge, #721 keep-list names the block (C, D)". The #721 leaf would then either write #718's block itself or name a block that does not exist yet.
- Consequence, first case: #718 edit 2 is delivered inside the #721 leaf, so the #718 identity closes on a leaf that never touched it. Second case: the keep-list points at missing text until the other leaf lands.
- Both leaves edit the same step of one 240-line file. The edge costs one wait and removes a certain merge conflict.

## K3 #721 lock

R7. Line 33, `word_ceiling`. Stronger than stated: the lock quotes text that is no longer the reviewed local text.
- Lock D1 says "The text applied locally" and quotes "stays within `word_ceiling` words when that is a number" (`forks/seed-decision-721.md`, D1).
- The text applied in Buffalo now reads: "A section has no paragraph limit and no word limit. `word_ceiling` is the usual length under one competitor heading. It is never a cap" (Buffalo `git diff -- .claude/skills/write-content/libraries/writer-brief.md`, § 4 second paragraph).
- Consequence if built as locked: a section with a 30-word ceiling and 12 required links (A's b4 fact) gets an instruction it cannot satisfy. The writer drops links or breaks the ceiling, and the Buffalo patch diverges from the framework on the day it lands.
- Defend: land the "usual length, never a cap" sentence. It is the operator's later reviewed wording of the same rule.

R8. Line 34, "§ 5 claim rules belong to #712 ... Neither is copied here". Mostly right, but one clause is part of D1's own sentence.
- Local § 4 reads "covers every `required_topics` entry as far as § 5 allows" (same diff, first added line). The lock's quote lacks the last five words.
- Consequence without them: until #712 lands, D1 orders the writer to cover a competitor claim, and § 5 forbids it. Two rules in one file disagree.
- Defend: carry those five words here. Leave the "section brief is not a record" paragraph and the claim definition to #712, and the town-page block (it names Buffalo-only `inputs.serving_office` and `inputs.pest_town_facts`) to place-pages.

R9. Line 35, D3. Not in the merged file: local § 7 also replaces "Proper nouns only from the records" with "Names of people, businesses, credentials and institutions only from the records. Place names follow § 5" (same diff, § 7). The lock's D3 lists two bullets only. It matters for K1: a carried reviewer name is a record under that wording. Decide whether the leaf lands the lock's two bullets or the applied three.

## K4 batch size

R10. Line 43, "the Buffalo run already measured and decided it". It was decided, not measured as a failure.
- Buffalo prep-2 log: 17 batches of up to 8 units, with 14-18 section specs already carried, and "`batch-lane.ts fit` exited 0". The caps came after, as operator point 11 (prep-3 log `:180`, prep-4 log `:166`: 8 units, 100 sections, 10,000 words, 26 batches).
- So the framework's own guard (`_shared/scripts/batch-lane.ts:16`, "fit checks each emitted batch against the real slot") did not object. The caps are a quality choice made in a consumer session, not a seed lock.
- Consequence for line 42: my probe is moot and I withdraw it. "Off route" (A) leaves every other consumer on count-only packing after #721 ships (`extract-unit-specs.md:898`, `units_per_batch = ceil(total_units / total_batches)`).

## What I defend now

- K1: route-keyed record, script parser, halt on unknown route and on a duplicate quote, page rows only, pools reported to place-pages, `reviews` always written (R4). Add selectors later, when page-plan carries office, area and service on every entry.
- K2: status block under #721's single step, status leaf blocked by the #721 leaf, hero held to H1 plus outcome lines, `seo.keywords` used-when-present.
- K3: one #721 leaf that lands the applied wording for `word_ceiling` (R7) and "as far as § 5 allows" (R8), fixes the core-contact field names, and keeps G1 with the legal Step 2.
- K4: a separate packing leaf (C) carrying operator point 11's three caps, not blocking #721. Confirm point 11 with the Buffalo agent first, because it is not in any seed.
