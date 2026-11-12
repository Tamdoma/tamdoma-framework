# Design: review-suffix-promise

## Binding decisions, verbatim

Source: chart review-metadata-suffix (issues/chart/review-metadata-suffix/). The fork was answered by slot A under autopilot, and its `## Taken` says so. Operator words are marked as the operator's. Slot tags inside a copied text name the slots that hold that point. A line of this design that ends in (A,B) was changed after slot B's review of the drafts. One disagreement is held: D1 below.

**forks/signposts.md, the operator's words and the recorded answers that bind this leaf:**

- Operator, 2026-11-09 (door pane t3k), verbatim: "1a | 2a | 3a | 4a | 5a - but you can spend money on tests if it's cheap | 7b | n1 what you recommend, I want to find those wins, do the tests | n2 yes, outside." Operator, 2026-11-10, verbatim: "1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed".
- 1a. Remove a whole class of repeat failures first, then run time, then tokens. Given up: ranking speed or tokens ahead of failure classes.
- 2a. This repo only. A finding that needs a change in akrogon is filed there as a seed and is never charted in this session.
- 3a. A fragile part may be replaced by a simpler one when its existing proofs still pass.
- 4a. A guard goes with the part it guarded, and the leaf names what still catches the failure.
- 5a with the operator's change: cheap paid tests are allowed, inside N1 (USD 15 for the session, each paid call named to the operator before it runs). This leaf makes no paid call.
- 6. A site still being built must be able to receive fixes. A live one stays as it is.
- Operator, 2026-11-11, verbatim: "Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time. I think we need to reduce the overall complexity of the framework because the new models are so good so that we don't constrain them too much by deterministic code that is pointless. What do you think?" Recorded direction: a rule a chart touches must first earn its place under the operator's check-retirement decision of 2026-10-16 (issues/chart/agent-latitude/forks/check-retirement.md, operator "1a | 2a | 3a |"): a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.

**forks/suffix-promise.md, `## Taken`, copied whole:**

A's pick under autopilot, 2026-11-11, not operator words: 1a 2a.

- Q1: 1a. `lanes/website.md` Process step 3 keeps "the single `<!-- METADATA -->` delimiter" and loses "and everything the brief places after it". No other file changes its instruction text. `check-review-edit.ts` accepts and refuses what it does today. Reason: the freeze was never decided (R4), protects text no step reads (R2) and keeps false notes (R3). Decided by the operator's direction of 2026-11-11 in the signposts (a rule that does not earn its place is deleted with its instruction text) and by removing over adding. No refusal is added, removed or changed, so the pick is A's to make. Rejected: 1b, a new refusal for text nothing reads, and a change to what blocks that only the operator can make. 1c, it keeps an undecided promise that keeps false notes.
- Q2: 2a. The lane says nothing about the notes. The leaf does not ban note edits and does not promise correct notes. Reason: no reader depends on the notes and 2b buys a paid capture for them. Rejected: 2b.
- Standing consultant dissent: D1 above (B wants the quickref's "proves it" removed in this leaf). Carried to framework-check-review with B's wording.

Binding avoidance mechanisms of the chosen options, carried into the leaf:

- The allowed case is stated as a result: a website review edit that changes only text after the delimiter passes the check with no finding. It is the answer to a later reader who would add the comparison.
- The delimiter guard stays: a page whose delimiter line is gone is still refused as `metadata_delimiter`.
- The proof of the text change is free: the real context builder's output for the website review route. It compares delivery with the source file and pins no sentence. No paid session runs.
- The leaf claims delivery only. It makes no claim about what a model does with notes.
- The leaf changes the one lane line. The quickref, SKILL.md, the other lanes, the writer brief and contracts keep their text.
- Approved spans stay protected wherever they sit, the notes included.

**Held disagreement, carried from the fork (D1):** `kit/quickref.md` Edit rules says "Keep the structure the lane names. `check-review-edit.ts check` proves it." Slot B wants "proves it" replaced by "Run `check-review-edit.ts check`" in this leaf, because the claim is false for the satellite lane. Slot A leaves the line alone here: it is shared by four lanes and is a recorded candidate for the chart framework-check-review. This leaf does not edit the quickref.

**Excluded binding decisions:** none. Every line of the copied `## Taken` belongs to this leaf.

**Lock kept from the leaf that built the review** (issues/closed/client-voice-writing/copy-review/copy-review-step/design.md, binding decisions): edits keep frontmatter, section markers and the METADATA delimiter, approved text is flagged and never edited, titles stay outside review. This leaf changes none of them.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How its rules apply here:

- No auth, backend, secret or outside call is involved. Those lines do not apply.
- Cheapest sufficient proof per criterion. Criteria 1 and 2 are a real invocation of the context builder, `bun .claude/skills/_shared/scripts/inject-context.ts write-review-copy <handoff> <route>`, for each of the five routes at the leaf's base and at its head, with the outputs compared. The report records the commands and what differed. No test file is added for them: a test that pins the lane's sentence would freeze prose, and the builder already has its own tests. Criterion 3 is the leaf's own test at the real boundary, the check's CLI, beside the existing website cases.
- Criterion 3 states behavior that already holds at the base, so it has no failing-before run. Its deliberate breaks: for the notes-only case, the text after the delimiter captured in `websitePage` and compared in `comparePage` turns it red, because `comparePage` receives only the stored record and the record holds no such text today. For the missing-delimiter case, the delimiter count removed from `comparePage` turns it red. Each break is shown once and reverted, and the leaf ends with no diff in `check-review-edit.ts`. (A,B)
- Recorded-output rule: the lane text is a model-facing input. This leaf makes no claim about model behavior, changes no script acceptance and reruns no model stage. The recorded reviews under `.claude/hooks/tests/fixtures/client-voice-spine/` stay as they are and are not re-recorded. Their replays check outputs and model pins and do not read the lane text. Session precedent: writer-checker-rule-source forks/paid-proof.md Findings C4. A fresh review session is not covered by any grant and must not run.
- Writer and checker share one rule definition: after this leaf the lane names four things and `comparePage` checks each. No second copy is added.
- No machinery is built. The leaf uses the repo's test runner and temporary folders only.

## Leaf architecture

Owned surfaces:

- `.claude/skills/write-review-copy/subroutines/lanes/website.md`, `## Process` step 3, the third list item only.
- `.claude/hooks/tests/review-copy-edit.test.ts`: the two website results of criterion 3, beside the existing website case, run through the check's CLI. The notes-only case changes an ordinary note value that no approved span covers: `websitePage` collects approved spans over the whole file, so an edit to an approved span below the delimiter is still refused as `approved_text_changed`, and the fork's Taken keeps that. The file is part of `hooks:selftest`. (A,B)

Literal interfaces, unchanged:

- `check-review-edit.ts record|check website <pages dir> <record.json> [--units ...]`, the `REVIEW_EDIT_FINDING <kind> <page> <detail>` line, exit 0 clean and exit 1 on a finding.
- The record shape (`WebsitePage` with `frontmatter`, `section_ids`, `metadata_delimiters`, `approved_spans`). Records saved before this leaf still check the same, because the script has no diff.
- The delimiter constant in `.claude/skills/_shared/constants/metadata-boundary.json`.

State the change alters, and who relies on it:

- The lane file's text. Its one consumer is the context builder, `.claude/skills/_shared/scripts/context-build.ts` `buildContext`, which reads the selected route's subroutine document and the kit quickref from their current files. Charting ran it for the website route on the recorded handoff `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/artifacts/workspaces/website/orchestrator/handoffs/review-website-001.json`: exit 0, the lane document present, the promise line present once. Decision: criteria 1 and 2 use this builder as it is.
- No test, gate or script reads the text of Process step 3 (searched `.claude/hooks/tests`, `.claude/workflow/scripts` and the skill tests for the lane path and the promise's words on 2026-11-11). The skill's `routes` map sends `default` and `website` to `lanes/website`, and `landing`, `pitch` and `satellite` to their own lane. Charting ran the builder for all five on recorded handoffs (the website handoff above for `website` and `default`, and `review/landing/01-review/handoff.json`, `review/pitch/01-review/handoff.json`, `review/satellite/01-review/handoff.json` under `.claude/hooks/tests/fixtures/client-voice-spine/`): exit 0 each, one lane document each, the `default` output byte-identical to the `website` output, the promise line absent from the other three. Decision: criterion 2 uses these three recorded handoffs as they are.

Exclusions, with their owners:

- `check-review-edit.ts`: no diff. The `metadata_delimiter` count stays. Whether it duplicates `test-verify/scripts/check-writing-pages.ts` `structureIssues` is a recorded candidate for the chart framework-check-review.
- `.claude/skills/write-review-copy/kit/quickref.md`, `SKILL.md`, `lanes/landing.md`, `lanes/pitch.md`, `lanes/satellite.md`: no edit. The quickref's "proves it" line (D1) and the sibling promises without a comparison (landing and pitch approved lines, satellite link targets and title bytes, meta-mapping titles) are recorded candidates for framework-check-review.
- `.claude/skills/write-content/` (writer brief, contracts, templates): no edit. The writer still places `## Handoff Notes` after the delimiter.
- The fixtures and recordings under `.claude/hooks/tests/fixtures/client-voice-spine/`: read as test input, never edited, never re-recorded.
- What the reviewer does with a writer note: no instruction is added and no behavior is promised (fork Taken, Q2 2a).

Dependencies: none. No `blocked-by`, no input, no grant.
