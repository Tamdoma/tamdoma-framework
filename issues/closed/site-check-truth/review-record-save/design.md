# Design: review-record-save

## Binding decisions, verbatim

### Signposts (issues/chart/site-check-truth/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-17, not operator words: 1a 2a 3a 4a 5a.

1a by the operator's word "consolidate". 2a by the evidence. 3a and 4a by the operator's words quoted in Q3. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a a full process for a half-fixed report; 2a evidence lost while small work lands; 3a one more exception per token; 4a a second path kept in step forever; 5a leftovers at an outside service.

Nothing dropped.

What they mean here: 3a, remove the cause with what the repo has and prefer deleting over adding. 5a, new runs only and free local proofs. 1a, 2a and 4a order or close other work and do not bind this leaf.

### review-record (issues/chart/site-check-truth/forks/review-record.md `## Taken`)

A's pick under Full autopilot, 2026-12-17, not operator words: 1a, by signpost 3a.

`gate-repairs.ts write-review <gate-handoff.json>` reads the review JSON on stdin and writes `<dirname(outputs.log_path)>/site-review/site-review.json`. It refuses when the review's `capture_id` differs from `capture/capture-manifest.json` beside it. `finished-site-review.md` saves once, on pass and on fail, after Step 4 settles the producers. It does not go through `run-dir`.

Rejected: 1b, 1c for the costs above.

### Standing design

/home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a recorded run of the command and one recapture prove criteria 1 to 3. At most one kept step, in `gate-repairs-adapter.test.ts`, for criterion 2. Keep reason: a later edit could save a review under a wrong ID with every kept test green, and reuse would stop without a message. Criterion 4 is read by the reviewing seat. Criterion 5 is today's behaviour with no hook change, shown once by a run.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/scripts/gate-repairs.ts`: a `writeReview` beside `writeFindings`, the `main` dispatch and the usage text. Reuse `readGateHandoff`, `resolveRepoPathField` and the stdin read. The path comes from `outputs.log_path`, not from `gateRunDir`, which points at a different folder.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`: Step 3 builds the document, Step 4 settles producers and then saves. The two lines that say "update the cause's producer in `site-review.json`" change the document before it is saved. The save comes before the epilogue, which stops on `NOT_REPAIRS_GATE`.

Consumers of the result:
- `findPriorRun` in `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` pairs the file with its manifest by `capture_id`. It looks in the run folder and its siblings and needs no change.
- Step 1 of the procedure reads the earlier causes before capture. The order stays.

Exclusions:
- `validate-spec-path.ts` does not change.
- The satellite review's own `site-review.json` writer (`satellite-review-records.ts`) is a different layout.
- A command that prints the earlier causes (map P7).
- Consent evidence, owned by `consent-per-visit`.
