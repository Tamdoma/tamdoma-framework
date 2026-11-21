# Design: repeat-evidence-list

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

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped. Reason: locks are operator answers; whole consumer patches carry stale hunks (C).
- 3a at the point the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on. Reason: removing over adding; standing-design script-check line.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf. Reason: price and speed.
- 5a one leaf per independently checkable outcome; blocked-by only where a leaf consumes another's output.
- 6a consumer repos are read as evidence and never edited.
- 7a #734 lands verbatim; #729's pin-test removals are a fork in review-copy-cost, blocked by the #734 leaf where they share files.

Hard limits: no edit in any consumer repo; no live mutating outside call; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: review-pin, pin-tests, review-process, writer-outcomes, agent-launches, ledger-order, split (other leaves). The verify text, lane text and recordings belong to repeats-move-to-verify.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the script has one right answer per input given its selection rule, so its own CLI test on synthetic pages proves it, red first. Threshold numbers (sentence length floor, run length, overlap share) are evidence tuning the plan picks; no test pins a border value, and no check fails on them, since a model decides each candidate (standing design script line). No model stage, no paid call.

## Leaf architecture

Owned surfaces: `.claude/skills/test-verify/scripts/find-repeated-passages.ts` (new) and any helper it needs beside it; its CLI test under `.claude/hooks/tests/`.

Interface: `find-repeated-passages.ts <manifest.yaml> [--units <ids>]` prints `{"candidates":[{"passage": string, "keep": {"page": string, "unit_id": string}, "change": [{"page": string, "unit_id": string, "text": string}]}]}` (field names are the plan's if it keeps this shape's content: kept page, pages to change with unit ids and their text). Page list and paths come from manifest `units[].path` beside the manifest; `route` from manifest `units[].route` (as check-writing-pages.ts reads it, :44,123), `page_type` from page frontmatter.

Reference, evidence only (signpost 2a): the consumer's `repeated-passage-core.ts` in INTAKE.md (12+ word sentences, 5-word runs, half shared, parent-first, skips legal/custom, approved spans, quotes, headings, tables). Adopt its mechanism where it fits; tables are now included; its findings-and-gate wiring into check-writing-pages.ts is not adopted. B: keep its sentence splitter; a frontmatter YAML guard duplicates check-writing-pages' `structure` check (C held a stricter splitter and a guard; not adopted).

Exclusions: check-writing-pages.ts and its JSON contract (other readers, content-writing-coverage.md); any verify, review or writer text (repeats-move-to-verify); writer-brief §4/§7 (writers-write-full-unique-pages).

Consumers: repeats-move-to-verify runs this CLI from content-writing-coverage.md and the website lane's `--units` review; it is blocked-by this leaf.

