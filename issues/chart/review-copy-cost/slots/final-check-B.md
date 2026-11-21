# Final check B: review-copy-cost, round "map picks 2026-11-19"

Slot B. Three findings and one note. Everything else in the eight Taken sections can be built as written.

## C1. a1 cannot be built as written: verify has no unit scope

forks/repeat-decider.md Taken says the rewrite step runs "content-writing-verify scoped to the rewritten units". Correction 2 says check-writing-pages.ts findings and exit codes stay as they are.

- `manifestFindings` reads every manifest unit and takes no selection (check-writing-pages.ts:112-127). No `--units` or `unit_ids` exists in test-verify/SKILL.md, content-writing-coverage.md or the script (grep, no match).
- The coverage subroutine fails on every script finding and maps each to a repair (content-writing-coverage.md, "FAIL threshold" and "Repairs mapping").

So a rewrite verify on a finished site fails on any finding on an untouched page and writes repairs for units outside the rewrite set. That breaks the rewrite rule that untouched rows are left alone (parallel.md, "Selected-page rewrite", closing paragraph, :114).

The leaf needs one of two things stated at charting:

- O1: `--units` on check-writing-pages.ts too, which contradicts correction 2's "stay as they are".
- O2: the rewrite step runs only the evidence CLI with `--units`, and the verify model decides repeats alone, with no coverage pass.

Pick O2. It adds no scope to a script that works today.

## C2. Missing blocked-by: repeats-move-to-verify on reviewed-pages-stay-complete

Both leaves change website-rewrite.test.ts and what the website/rewrite chain records.

- c2 runs a real `batch-lane create` on the recorded final pages and expects it to emit the review-edited units (website-rewrite.test.ts:243-263). After the supersede it emits none.
- The paid leaf re-records that whole chain (forks/review-process.md Taken). The capture runs skill-completion.ts, so the recorded outcome store differs depending on whether the supersede has landed.

If the chain is re-recorded first, the groundwork leaf must rewrite c2 against a recording made without its own change, and the recording is stale again on merge. forks/split.md lists blocked-by only on repeat-evidence-list. Add reviewed-pages-stay-complete.

## C3. reviewed-pages-stay-complete leaves parallel.md false

parallel.md:114 ends: "the writer outcome record is stale for pages the review edited, as after a full-run review." The supersede makes that sentence wrong for both run kinds. forks/writer-outcomes.md Taken does not list parallel.md. The same paragraph is edited by the paid leaf (a1), so name which leaf owns the sentence. The groundwork leaf should, since it creates the change.

## Note on review-pin

If the test picks a pin other than Opus medium, the oracle row cannot keep basis `operator-2026-10-07`: the frozen list holds Opus medium and a mismatch reports `unknown-operator-basis` (contracts-verify.ts:496, :670-674). forks/review-pin.md Taken does not say which basis the result lands under. `paired_check` with a record file passes today (:675-681). State it so the plan does not edit the frozen list.

## Dissent status

My writer-outcomes dissent stays recorded and needs no further action.
