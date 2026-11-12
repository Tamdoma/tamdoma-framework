# Fork notes A: suffix-promise

Slot A, 2026-11-11. Written before reading B's notes.

## Q1

Pick: 1a, narrowed further. One line changes: `lanes/website.md` Process step 3 keeps "the single `<!-- METADATA -->` delimiter" and loses "and everything the brief places after it". `kit/quickref.md` is not touched: once the lane names only frontmatter, markers in order, the single delimiter and approved spans, the check compares each, so "the check proves it" is true for the website lane. Reason: the freeze was never decided (map M7), protects text no step reads (M3) and keeps false notes (M6). The session's direction deletes a rule that does not earn its place with its instruction text. Cost: one model-facing line changes, and the recorded reviews were made with the old line.

Rejected: 1b adds a refusal for text nothing reads, refuses a true correction, and needs a rule for ten stored records (M9). It also changes what blocks, so it is not A's to pick. 1c keeps a promise nobody decided and leaves the report open in substance.

Evidence, all better-than-training, 2026-11-11 at `c4c0a819c9`:
- `lanes/website.md` Process step 3 is the only place the promise is written (grep of `.claude`, fixtures and transcripts excluded).
- Free run of the real context builder: `bun .claude/skills/_shared/scripts/inject-context.ts write-review-copy <ecommerce/good review-website-001.json> website` exits 0, 7,250 bytes, holds `## Subroutine: lanes/website` and the promise line once, and the quickref line. So the lane text is what the worker gets.
- Probe P1 to P4 (map-A): a changed or deleted suffix passes today, a removed delimiter is refused.
- operator tier: signposts Taken, direction of 2026-11-11, and check-retirement Taken 1.3 and 2.

Pitfalls:
- A later reader "fixes" #597 by adding the comparison. Removed by a done-criterion that states the allowed case as a result: a review that changes only notes after the delimiter passes the check.
- The delimiter guard goes by accident. Removed by a done-criterion: a removed delimiter is still refused.
- Paid re-record asked for by habit. The change alters no script acceptance. Precedent C4 in writer-checker-rule-source: free proof on the real builder, no paid run. The leaf promises no model behavior.

## Q2

Pick: 2a. The lane says nothing about the notes. Reason: no reader depends on them, a promise of new behavior needs a paid review to show it, and the reviewer's existing rule already covers a false statement it notices. Cost: a note the review makes false may stay false, as today.

Rejected: 2b adds instruction text and a paid capture for text nothing reads.

Question the fork does not ask: none. The delimiter count and the sibling promises are recorded for framework-check-review.
