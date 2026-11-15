# recording merged notes (Q1 to Q3)

Sources: recording-A.md, -B.md, -C.md, -D.md (blind, 2026-11-14). Tags name the slots that wrote the line.

## Q1 rewrite case

- O1 pick: re-record the whole rewrite case once through `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite` after `runRewrite` (`capture-website.ts:792-810`) gains the review session between writer sync (`:797`) and extraction rewrite (`:803`) (A,B,C,D). Built through `capture-review.ts` `reviewHandoff` with `unit_ids` in extra inputs and previous = this round's `website-writing-r2-b1.json` (C,D). Reason: writer handoff and rule change and a new model session; criterion is whole-run (A,B,C,D).
- Plant (B,C,D): after writer sync and before the review, copy one discretionary paragraph from untouched `pelvic-floor` (same `service` type) into selected `sports-injury`, recorded in `plants.json`; the paragraph holds no business-record value, so the lane exception does not cover it (D P1.1). Snapshot pages before the plant (D P1.2). Without a plant the review may edit nothing (B,C,D).
- Sessions: 7 parents at the script pin claude-sonnet-5-5 high; children prep, rewrite-prep and four batch slots at sonnet-5-5 high, review at write-review-copy's opus-5-5 medium; one session per emitted handoff (B). Cost about USD 3.7 to 3.8 (old 2.93 plus one review 0.6 to 0.9) (A,C,D).
- Run limit: 1 invocation, one more only for a failure outside the leaf's code named before it runs (B,D); at most 2 counting every invocation reaching a model session (A,C).
- Free preflight (B,C,D): `bun test` batch-lane-rewrite, output-dir-identity, check-review-edit-selection green; `validate-handoff.ts write-review-copy <driver-built review handoff>` VALID; `check-review-edit.ts record/check website <copy of recorded pages> --units <2 ids>` exit 0; `grep -rn sibling_heroes .claude/skills .claude/workflow` empty. Driver and test edits committed first, recording in a second commit (clean tree rule, D P1.4).
- Tests: c4 becomes rewrite items equal create items with no key stripped, plant gone from `sports-injury`, untouched pages hash-equal (D); client-voice-spine link 2 (`:1306-1319`) goes with the log section; link 1 type drops the key (C,D).
- Rejected: hand-edit (A,B,C,D); compare minus the key (A,B,C,D); re-record sessions 4 to 7 from seeded state (machinery, C,D).
- Added (D): removing `write-batch/SKILL.md:73` changes every recorded write-batch session's instructions, but the sentence applies only to units carrying `sibling_heroes`, which no other recorded handoff carries; keep them and say so. (C): the new frontmatter input is skill-wide; landing, pitch and satellite review recordings need a stated reason too.

## Q2 other website review recordings

- O2a re-record `review/website` only, keep the other five on a free check (D). `review/website` replays the `repeated_passage` plant (`review-plants.ts:114-120`, `client-voice-spine.test.ts:1878-1924`), the repeat rule itself. Command `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website`, 2 sessions (review and test-verify, both opus medium), USD 1.25 recorded.
- O2b also `ecommerce/equivalent-fact` (C), USD 1.59: its review must leave a reworded known fact untouched (`capture-purchase-facts.test.ts:274`).
- O2c refresh all six (B), about USD 15.7 plus Q1; B says this is not executable inside N1 and wants a smaller seeded-stage path first.
- O2d none, stated validity (A).
- Free check for kept recordings (D): classify each repeat-removal row in its review log; pass when none removed a required passage under the new sentence and no assertion reads a repeat row; a failure adds that case inside a ceiling (D: at most 2 ecommerce variant runs, else stop and ask). Local S6 cannot be re-recorded alone (`--from S6` needs an intact interrupted consumer, B,C), full local USD 8.57.
- Evidence of real effect (D): `review/website/log.md:27` removed "Self-pay is $145 per visit" as a sibling repeat and `:19` removed a record-sourced parking line repeated inside one page; under "record facts that page must state" either may now stay, and the plant `at_most_once` could fail (D P2.1, P2.2). A: the ecommerce/good review removed a pantry-pack Features list repeating the page's own sale quantity inside the page.
- Pitfall (C): `capture-review.ts:542` writes a `capture_command` without `--lanes`; the grant names the real command.

## Q3 c2

- O3 pick: split by checkpoint (B,D). The recorded `batch-lane create after rewrite` step stays right after the writer sync, before the review, and still prints nothing. The live replay `create` on the final recorded pages emits exactly the selected units whose page bytes differ from the post-writer-sync snapshot, and no untouched unit (D; B same with a page-hash comparison). Compare unit ids from `work.items` (D P3.1).
- C: move the recorded step after the review and derive the expected set from the outcome store hashes against final pages.
- A: expected set = review log's edited pages (C and D reject parsing a model-written table).
- Rejected: keep "emits nothing" (A,B,C,D); drop c2 (A,B,C,D); assert both ids re-emitted (B,C); refresh writer records (B,C).
- Observed (A, K9, 2026-11-14): in the 6-unit fixture, real `create` before any edit emits nothing; after appending one line to complete `pelvic-floor`, it emits exactly `["pelvic-floor"]`.

## Where slots differ

- Q1 run limit: 1 plus a named non-leaf retry (B,D) against 2 (A,C).
- Q2: review/website only (D), plus equivalent-fact (C), all six (B), none (A).
- Q3: recorded step before review with snapshot diff (B,D) against step after review with hash derivation (C).
- Sibling-owner wording (D): "record facts that page must state" is unclear and the exception must be cross-page only.
