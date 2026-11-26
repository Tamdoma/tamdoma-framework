# rendered-review / nav-wrap

Recorded live run of the rendered re-judgment unit-outcome kind (review_only unit). One real
`test-rendered-satellite-batch` worker was dispatched through `meta-batch-slot-1` (claude-opus-5-5
medium) inside the acceptance consumer, together with its batch log and the evaluator dispositions
that run recorded. It was seeded from the committed case at `../case`. That case's reviewed site,
`u7-judge`, wraps its inline bar labels and header CTA between words at 1024 (`header_fit.label_lines`
lists all four) and fits them on one line at 1440. The case expects `fail`.

## Source

- Captured on 2026-11-25 UTC under photo rule 1.1.0 by `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/case`.
- Capture revision and rubric blob are in [evidence.json](evidence.json).

## Result

The session failed only the home `header` P1 entry at 1024. It emitted one `design` finding naming
the `.site-nav a, .cta` max-width rule and each wrapped label.

## Contents

- `evidence.json`: session metadata, re-derived facts, evaluator dispositions and the slot pin.
- `handoff.json`: the exact handoff the driver dispatched.
- `log.md`: the worker's batch log.
- `seeded-files.json` + `files/`: post-run snapshot of every path the evaluator resolves.
- `agent-*.jsonl`: child transcript copy used for the tier check.

## Replay

`bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` replays this snapshot. It
checks the result against `../case/case.yaml` and checks that the 1024 header fail names every
`label_lines` entry in a `design` finding. An intentional rubric edit fails the
recording pin (`rubric_blob` in evidence.json) until the recording is
re-derived and `rubric_blob` updated, or re-recorded live via the capture
command above when the edit changes the judgment.

## Re-derivation note (2026-11-26, word-split-judged)

word-split-judged adds `broken_labels` to the phone header measure and judges it at every
width. The reviewed site's captures were re-derived through a real `captureSite` run
(`--case nav-wrap`, gate green) and read `broken_labels` 0 at all four widths; the inline
bar still wraps its labels between words at 1024, which is the fail the recording shows, and
the new count is 0 there because no word splits mid-word. The peer keeps its authored
`"stub": true` captures, the phone-width header captures gaining `"broken_labels": 0`
through the stub-copy the case inherits. No recorded judgment can change, so no model call
ran. The case's seed-time hash bindings, the mirror and `seeded-files.json` were re-derived
in place, and input_revision in unit-outcomes.json and the recorded dispositions was rewritten to the evaluator-computed revision over the re-derived capture manifests. `re_derived` in [evidence.json](evidence.json) binds the rubric at c085f6258b.


## Re-derivation note (2026-11-26, word-split-judged check.fix repair)

The F1 word-grouping measure repair changed measurementIdentity, so the reviewed site's captures
were re-derived through a real `captureSite` run again (`--case nav-wrap`, gate green) and read
`broken_labels` 0 at all four widths; the inline bar still wraps its labels between words at 1024,
which is the fail the recording shows, and the new count is 0 there because no word splits mid-word.
The peer keeps its authored `"stub": true` captures. The measured capture bytes came back
byte-identical except the manifest's measurement rebind. The F2 recorded-tuple reconciliation found
every fresh capture tuple already covered by a recorded P1 entry — this recording postdates the
nav-groups protocol — so zero captures dropped. The case's seed-time hash bindings, the mirror and
`seeded-files.json` were re-derived in place, and `input_revision` in unit-outcomes.json and the
recorded dispositions was rewritten to the evaluator-computed revision over the re-derived capture
manifest. No model call ran. `re_derived` in [evidence.json](evidence.json) binds the rubric at 228f972b28.

## Re-derivation note (2026-11-26, word-split-judged check.fix round 2 surgical refresh)

The F4 whitespace-boundary measure repair changed measurementIdentity. The reviewed site was
re-captured for real through the builder path purely as validation: broken_labels read 0 at all
four widths, the inline bar still wraps every label between words at 1024 (the case-shape fail
the recording shows), and every capture tuple byte-matched the committed bytes, PNGs included,
so zero capture files were copied back. Only the capture manifest measurement_hash moved,
rebound in place. The peer keeps its authored "stub": true captures. The seed-time hash bindings,
the mirror and `seeded-files.json` were re-derived in place, and `input_revision` in
unit-outcomes.json and the recorded dispositions was rewritten to the evaluator-computed
revision over the rebound capture manifest. No model call ran. `re_derived` in
[evidence.json](evidence.json) binds the rubric at 24061cb98a.
