# Who decides a cross-page repeat

## Question

Q1. Once the website review stops reading sibling pages, who decides that a passage repeated across pages is a defect, and who fixes it? Includes the selected-page rewrite path (parallel.md "Selected-page rewrite", which runs a `--units` review and no verify), the evidence scope, and observation 4 (repeated line after every link in a table).

### Carries

- Signposts 3a (a script may compute evidence such as repeated passages that a model decides on; no new script gate unless a decision names it or it checks text with one right answer), 4a, 5a, 6a.
- Standing design script-check line (a similarity score never stands in for a model's choice without the operator's words for this outcome or an outside standard).
- #729 has no decision section; its "Operator decisions" line is the reporter's account of the consumer run.
- writers-write-full-unique-pages (#722, waiting in writer-follows-spec) owns writer-brief §4, §5, §7 and makes town-page uniqueness the reviewing seat's verdict with a shared-sentence count as evidence only.

## Findings

Merged notes: slots/map-merged.md Q1, Q7; rebuttals slots/map-rebuttal-B.md R2, R6; slots/map-rebuttal-C.md.

- Research: better-than-training · check-writing-pages.ts:10 (four checks, no repeat), content-writing-coverage.md "Repairs mapping" (test-verify, a model skill pinned Opus medium, turns script findings into write-batch repairs), local-business-website.md:77-82 repairs_with write-batch, read 2026-11-19 · verify already has a model decider and a writer repair loop · moved A from "review decides" to "verify decides".
- Research: operator/practitioner · INTAKE.md Observation 4 and 5 (consumer run 2026-11-19): the gate's 12-word floor and table skip missed a 25-row repeated link line; credential lines reworded into one short form and were re-flagged · a numeric gate both misses and loops · removed the gate option.
- Research: practitioner · #505 (closed): cross-site copy judgment never converged, precedent for script-found repeats; issues/chart/copy-judgment-convergence · a script finding candidates is the shared part; the verdict stays a model's.
- Sub-question picks: a1 (A,B,C). B R2: scoped evidence must always land on the selected page, never the untouched one (one right answer). C: the evidence script takes `--units`.
- Evidence scope: B R6: keep the consumer's splitter, add table rows and passage grouping; the frontmatter guard duplicates the `structure` check (check-writing-pages.ts:123); precision items (abbreviation splitting) buy little since a model filters. C preferred sentence-splitter and a YAML guard.
- Observation 4: caught by the evidence once table rows are included (B P5); no writer-brief edit here (A,B; C first proposed a §7 line, then accepted). Brief-side cause (the wireframe asks "one line each") is recorded only.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- Q1 a: a script lists cross-page repeat candidates as evidence, never as findings and never changing the exit code; the content-writing-verify model decides each candidate, records its choice and reason in the verify log, and for each defect writes a `violations` repair telling the writer to cut the passage or fold its fact into a sentence only that page carries, never to reword it; the writer fixes through the existing write-batch repair loop. Reason: signpost 3a and the standing-design script line (the decision is a model's, the numbers are evidence tuning and need no source); fixes the repeat where it is created; observation 5's loop goes because the model can pass a true credential line. Signpost that decided it: 3a.
- Selected-page rewrite a1: parallel.md "Selected-page rewrite" runs the evidence script with `--units` and content-writing-verify scoped to the rewritten units, so one decider covers full runs and rewrites. Evidence for a selected run always sits on a selected page.
- Evidence scope: same `page_type` siblings, parent-first, the consumer's sentence split plus table rows, candidates grouped by passage; legal and custom pages, approved spans, review quotes and headings are skipped. Threshold numbers are the plan's evidence tuning.
- Observation 4: no writer-brief text in this chart; the evidence includes table rows so verify sees the repeated link line.
- Rejected: review decides from the evidence (keeps review edits on repeats, writer never fixes, more outcome voiding); the consumer gate (a similarity number decides with no operator words; observation 4 and 5 harms); a2 two deciders; a3 no repeat check on rewrites; a writer-brief §7 line (file owned by the waiting #722 leaf, and "even when a brief asks" tells the writer to override its spec, against #721).
- Standing dissent: C on evidence precision (sentence-splitter, YAML guard), not adopted.

Correction 2026-11-19 (A's, after the final-shape check slots/final-check-B.md, final-check-C.md):

- Selected-page rewrite changes from a1 to a2. Finding (B C1): content-writing-verify has no unit scope (check-writing-pages.ts:112-127 reads every manifest unit; no `--units` in test-verify) and fails on every finding, so a scoped rewrite verify would write repairs for untouched units, against parallel.md "Selected-page rewrite" (:114). Now: the `--units` website review keeps deciding cross-page repeats for the selected pages, from `find-repeated-passages.ts --units` evidence instead of reading untouched pages, and applies the same cut-or-fold rule. parallel.md's rewrite step is unchanged. Both deciders are models judging the same evidence by the same rule. Rejected: verify scoping (new mode in a working script); no repeat check on rewrites.

Correction 2026-11-19 (A's, after the leaf review, slots/leaf-review-{B,C}.md): the evidence script reads each page's route from manifest `units[].route`, as check-writing-pages.ts does (:44,123) (C). The rewrite chain's planted sentence (website/rewrite/plants.json:5, 8 words, planted by capture-website.ts `plantRepeat` :776-802) is below the evidence floor, so repeats-move-to-verify plants a sentence at or above the script's floor before re-recording that chain (C). The verify decider is read on the clean verify/website case, which stays PASS (client-voice-spine.test.ts:2020-2021): the reviewing seat reads the verify log's choice and reason for each listed candidate; the verify repair path for a true cross-page repeat stays unproven by recording, and the rewrite chain proves the review side (A's; C held a separate planted verify case under the grant, rejected for price: it adds a capture case and a paid session).
