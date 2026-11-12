# Suffix promise

## Question

Q1. What happens to the website lane's promise that everything after the `<!-- METADATA -->` line stays byte-identical in a review?

- 1a Narrow the text. `lanes/website.md` Process step 3 keeps "the single `<!-- METADATA -->` delimiter" and drops "and everything the brief places after it". `kit/quickref.md` Edit rules stops saying the check proves everything the lane names and says what the check compares. `check-review-edit.ts` is not touched. Nothing that blocks changes.
- 1b Enforce it. `websitePage` records the suffix and `comparePage` refuses a changed one. A new refusal, a new record field and a rule for older `before.json` files.
- 1c Change nothing. #597 is closed as recorded: the gap is real, nothing reads the suffix and no review ever changed one.

Q2. Under 1a, does the lane also tell the reviewer to correct a writer note that its own edit made false?

- 2a No. The lane says nothing about the notes. The review's existing rule decides (fix a concrete defect, remove a claim no record supports). The leaf promises no behavior about notes.
- 2b Yes. The lane tells the reviewer to bring the notes in line with its edits and to log each note edit. A new model behavior that a fresh paid review has to show.

1b changes what gets refused, so it is the operator's and A does not pick it under autopilot. 1a, 1c, 2a and 2b change no refusal.

### Carries

- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. A site still being built must be able to receive fixes and a live one stays as it is. This repo only. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks (issues/chart/agent-latitude/forks/check-retirement.md `## Taken`). A rule that does not earn its place is deleted with its check and its instruction text. Cheap paid tests need the operator's approval per call (Needs N1).
- Merged map: slots/map-merged.md, M1 to M10, O1 to O7, D1, D2.
- Lock from the leaf that built the review (issues/closed/client-voice-writing/copy-review/copy-review-step/design.md, binding decisions): edits keep frontmatter, section markers and the METADATA delimiter, approved text is flagged, titles stay outside review. It does not say the text after the delimiter is frozen.
- Lock from writer-checker-rule-source (its CHART.md Forks taken, Scope 1a): one owner per rule and no rule table.
- Recorded only, not part of this fork: the `metadata_delimiter` count against `test-verify/scripts/check-writing-pages.ts` `structureIssues`, and the sibling promises G5, G7, G9, G10, G12 of the merged map. They go to framework-check-review.

## Findings

Exchange: slots/map-A.md, slots/map-B.md, slots/map-merged.md, slots/suffix-promise-A.md, slots/suffix-promise-B.md, slots/suffix-promise-merged.md, slots/suffix-promise-rebuttal-B.md. One standing disagreement, D1 below.

Research, all tier better-than-training unless marked (inspected and run 2026-11-11 at `c4c0a819c9`):

- R1. The report holds. `check-review-edit.ts` `websitePage` stores a count of delimiter lines and `comparePage` refuses only a count other than 1. A's probe on a scratch copy of the recorded `review/website/before` tree: one note value changed, exit 0. Whole suffix deleted, exit 0. Delimiter line removed, exit 1 with `REVIEW_EDIT_FINDING metadata_delimiter core-pages/homepage.md count=0 expected=1`. Scratch folder deleted, checkout untouched (A,B). What it changed: the gap is confirmed and the question became what the promise is worth.
- R2. The text after the delimiter is the writer's `## Handoff Notes`. `write-content/kit/contracts.md` Required Sections calls it writer-internal and says it must not render. No title, description or meta mapping sits there (A,B). Every reader cuts the page at the delimiter (map-merged M3). What it changed: a comparison would protect text no step reads, so 1b lost its reason.
- R3. Six recorded reviews, 28 pages, 26 bodies edited, 0 suffixes changed (A,B). The freeze kept false notes: pantry-pack body says a case of 24 and the untouched note says 12 (B, checked by A), the local contact note describes an H1 the review replaced (B), and the website review log says a wrong writer note "is protected, so it was not changed" (A). What it changed: the promise has a cost, so 1c lost its reason.
- R4. operator tier: the leaf that built the review (issues/closed/client-voice-writing/copy-review/copy-review-step/design.md, binding decisions) keeps frontmatter, section markers and the METADATA delimiter. The freeze of the text after it appears only in `lanes/website.md` Process step 3 (B, checked by A). What it changed: 1a deletes text nobody decided.
- R5. The real context builder gives the website review worker the lane text: `bun .claude/skills/_shared/scripts/inject-context.ts write-review-copy .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/artifacts/workspaces/website/orchestrator/handoffs/review-website-001.json website`, exit 0, 7,250 bytes, `## Subroutine: lanes/website` present, the promise line present once (A). B's run on a temporary handoff: exit 0, 6,274 characters, same two documents. What it changed: the free proof of 1a is a render through this builder.
- R5b. The same builder for every route of `write-review-copy`, run by A on 2026-11-11 at `c4c0a819c9`, bun 1.4.4, outputs to the session scratchpad and deleted: `website` and `default` on the website handoff above, exit 0, 7,250 bytes each, byte-identical, promise line once. `landing` on `review/landing/01-review/handoff.json`, exit 0, 5,448 bytes. `pitch` on `review/pitch/01-review/handoff.json`, exit 0, 5,614 bytes. `satellite` on `review/satellite/01-review/handoff.json`, exit 0, 7,209 bytes. Each of those three holds its own one lane document and no promise line. A call with no route argument exits 1. SKILL.md `routes` sends `default` and `website` to `lanes/website`. What it changed: the leaf's first criterion names the default route too, and the unchanged-routes criterion rests on three recorded handoffs that exist.
- R6. `bun test .claude/hooks/tests/review-copy-edit.test.ts` from `/tmp`: 12 pass, 0 fail, bun 1.4.4 (A and B, separate runs). The file is part of `hooks:selftest`, which the merge check runs and the blocking `cheap` check does not.
- R7. Session precedent: writer-checker-rule-source forks/paid-proof.md Findings C4. A text change with no change in script acceptance gets a free proof on the real builder and no paid run (A,B). What it changed: 2b is the only option with a paid call.
- R8. practitioner tier, as cited in the check-retirement decision and not re-read: Google's Tricorder paper (2015), a blocking check should almost never block good work. What it changed: nothing new, it backs R2.

Results the leaf shows (slots/suffix-promise-merged.md L1 to L4):

- L1. The website lane keeps frontmatter, section markers in order, the single delimiter and approved spans, and no longer freezes the notes (A,B).
- L2. The changed text reaches the website review worker through the real context builder. The proof compares what is delivered with the source file, never a fixed sentence (B).
- L3. Acceptance is unchanged: a review that changes only notes passes, a missing delimiter is refused (A,B).
- L4. Records saved before the change check the same. No script diff (B).
- The leaf proves delivery, not that a model corrects notes (A,B).

Standing disagreement:

- D1. `kit/quickref.md` Edit rules says "Keep the structure the lane names. `check-review-edit.ts check` proves it." B's rebuttal: replace "proves it" with "Run `check-review-edit.ts check`" in this leaf, because the claim is false for the satellite lane whatever the website lane says. A: the line is shared by four lanes and the satellite gaps (map-merged G10, G12) are recorded for framework-check-review, where the line is judged for all lanes at once. Not in this leaf.

Attribution: the count of three false-note cases is A's. B wrote two of them (pantry-pack, local contact).

The round as printed in the door terminal on 2026-11-11, answered by A under autopilot:

1 · The review promises not to touch the writer's notes at the bottom of a page, and the check does not look at them. What do we do?

- 1a (recommended) Take the promise out of the instruction. The marker line stays protected. One line changes in one file, no check changes, free to prove. Cost: the recorded reviews were made with the old line.
- 1b Make the check compare the notes. A refusal for text nobody reads, blocks a reviewer who corrects a wrong note, ten saved records need a new rule. Changes what gets refused, so it is the operator's.
- 1c Change nothing and close the report. Cost: the review keeps leaving wrong notes.

2 · Should we also tell the review to fix a note that its own edit made wrong?

- 2a (recommended) No. The instruction says nothing about the notes. The reviewer's normal rule applies when it sees one. Free. Cost: a wrong note may stay wrong.
- 2b Yes. A new instruction plus one paid test review. A past review session cost $0.58 (fixtures/client-voice-spine/review/website/meta.json).

## Taken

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
