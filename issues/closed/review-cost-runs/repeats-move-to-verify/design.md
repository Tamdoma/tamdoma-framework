# Design: repeats-move-to-verify

## Binding decisions, verbatim

Copied from the chart `issues/chart/review-copy-cost/`. A's picks are A's under the operator's full-autopilot grant (operator door message 2026-11-19), never operator words. #729 has no operator decision section.

### Who decides a cross-page repeat (forks/repeat-decider.md, Taken)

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

### Website review process and re-record scope (forks/review-process.md, Taken)

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: lanes/website.md only. The website review reads no other page for repeats (full and `--units` runs; within-page repeats stay its defect), reviews each page whole and sends that page's fixes as Edit calls in one message, and leaves a defect-free page untouched. parallel.md "Selected-page rewrite" gains the scoped evidence and verify step (repeat-decider a1).
- One paid leaf holds this change together with repeat-decider's verify text, so each affected recording is re-recorded once at the final text: review/website (review and verify pair), verify/website, and the website/rewrite chain, with r4 and r5 rewritten to the new rule; the plan lists any other recording holding a content-writing-verify or website-lane review session and re-records or states it. Blocked by the evidence-script leaf. Reason: both changes move one duty (cross-page repeats) from review to verify and stale the same recordings; two leaves would pay twice. Signposts: 4a, price.
- Rejected: SKILL.md Step 4 for all lanes (six stale recordings, unmeasured lanes); separate verify and process leaves (overlapping re-records, a chain of paid leaves, B R5).
- Standing dissent: C on moving the batching line to Step 4 if the pin flips.

Correction 2026-11-19 (A's, after the final-shape check slots/final-check-B.md, final-check-C.md):

- With repeat-decider a2, the paid leaf edits no parallel.md text; the website lane's `unit_ids` comparison step reads the evidence list instead of untouched pages. The website/rewrite chain is still re-recorded because the lane text changes; its planted cross-page repeat stays the `--units` review's to remove (C point 4 answered by a2).
- repeats-move-to-verify is also blocked-by reviewed-pages-stay-complete (B C2, C 2): the re-recorded chain runs skill-completion.ts, so it must record after the supersede lands; this leaf updates website-rewrite.test.ts c2 against the new recording.

Correction 2026-11-19 (A's, after the leaf review, slots/leaf-review-{B,C}.md): the captures of review/website and verify/website run one after another because capture-verify.ts places review/website/after as its input (:120) (C; B noted the earlier timestamp reason was wrong). The website review plant is already within-page (B D4), no plant change.

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped. Reason: locks are operator answers; whole consumer patches carry stale hunks (C).
- 3a at the point the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on. Reason: removing over adding; standing-design script-check line.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf. Reason: price and speed.
- 5a one leaf per independently checkable outcome; blocked-by only where a leaf consumes another's output.
- 6a consumer repos are read as evidence and never edited.
- 7a #734 lands verbatim; #729's pin-test removals are a fork in review-copy-cost, blocked by the #734 leaf where they share files.

Hard limits: no edit in any consumer repo; no live mutating outside call; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: review-pin, pin-tests, writer-outcomes, agent-launches, ledger-order, split (other leaves). SKILL.md Step 4 and the landing, pitch and satellite lanes are not changed.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the verify choice and the review's reading are model choices: their records get function checks and the reviewing seat reads them on the recordings this leaf makes anyway; no count or text match stands in. The text changes alter model-facing input, so each affected recording is re-recorded by one real run under this leaf's grant, never hand-patched; the rest of the spine replays.

## Held disagreements

- not a decision, the decision stands. C: move the batched-edit line to SKILL.md Step 4 for every lane if the pin moves (forks/review-process.md). State: settled by A's pick, dissent standing.

- not a decision, the decision stands. Against forks/repeat-decider.md leaf-review correction. C: prove verify's repair path on a separate planted verify case under the grant. State: settled by A's pick (price), dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`, `.claude/skills/write-review-copy/subroutines/lanes/website.md` (steps 1-5; keep main's `inputs.reviews` byte-identical line, 330a299bf), recordings review/website, verify/website, website/rewrite under `.claude/hooks/tests/fixtures/client-voice-spine/`, `website-rewrite.test.ts` (c2, r4, r5), `capture-website.ts` `plantRepeat` (:776-802, a planted sentence at or above the evidence floor) and any capture-script step the rewrite chain needs to pass the evidence to its `--units` review.

Capture commands: `capture-review.ts --case record --lanes website` (review and verify as a pair, capture-review.ts:113,422,574), capture-verify.ts for verify/website, `capture-website.ts` rewrite case (whole chain only, :876-891,1209-1211). Re-record review/website before verify/website: capture-verify.ts places review/website/after as verify's input (:120).

Exclusions: writer-brief (writers-write-full-unique-pages); check-writing-pages.ts; parallel.md; the review pin (review-pin-test).

