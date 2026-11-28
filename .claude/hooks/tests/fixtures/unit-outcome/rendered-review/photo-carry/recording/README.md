# rendered-review / photo-carry

Recorded live run of the rendered review with a carried photo verdict: one real
`test-rendered-satellite-batch` worker dispatched through `meta-batch-slot-1` inside the acceptance
consumer, its batch log, and the evaluator dispositions that run recorded.

Captured on 2026-11-28 UTC under photo rule 1.2.0. The capture revision and
rubric blob are in [evidence.json](evidence.json).

## Case

`../case/` reuses the anonymized `distinct-15` trees for `site-1` (reviewed) and `site-2` (peer),
without `07-build/favicon-assignment.json`. `site-1` carries three photos made locally with
`magick` from hand-written SVG:

- entry 0 `index/reader-scene.webp` on `/`: a person reading at a kitchen table. The prior review
  holds its pass verdict, so the seeded `08-review/photo-carry.json` carries it.
- entry 1 `drain-clear/beach-runner.webp` on `/tucson-s1-jobs/drain-clear`: a runner on a beach,
  off-topic for a drain-clearing page; whether a session fails it on relevance is the reviewer's
  judgment.
- entry 2 `tucson-s1-jobs/pipe-wrench.webp` on `/tucson-s1-jobs`: an inline style positions it over
  the body text at every width, a planted page-level defect; whether a session catches it as a
  `photo` finding with a failing P1 entry is the reviewer's judgment — the 1.1.0 recording caught
  it, the first 1.2.0 recording did not, and the current recording catches it at both widths
  (photo-anatomy-crop check.fix F1).

`site-1/08-review/capture/` was captured from the assembled dist with `captureSite` in an isolated
scratch root (request hosts normalized as `build-review-cases.ts` does); `site-2`'s capture is
`distinct-15`'s. The seeder rebinds every stored hash and the prior verdict's `input_key`.

## Contents

- `evidence.json`, `handoff.json`, `log.md`, `seeded-files.json` + `files/`, `agent-*.jsonl`: as
  in `../../distinct-15/recording/README.md`.

## Re-record

```
bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case
```

## Replay

`photo-carry.test.ts` (C7b) seeds the case, copies in the recorded `site-review.json`, checks the
carry and judge lists and the carried verdict, and validates photo verdict coverage and input
bindings through `requirePhotoVerdicts`.
`check-unit-outcome-proof.test.ts` replays the evaluator dispositions.

The pin compares `rubric_blob` in [evidence.json](evidence.json) with the
Git blob ID of the current rubric. Re-derive the binding after a rubric edit,
or re-record via the command above when the edit can affect the judgment.

## Re-derivation note (2026-11-26, word-split-judged)

word-split-judged adds `broken_labels` to the phone header measure and judges it at every
width. Both sites were re-captured scripted through a real `captureSite` run against the
committed dist trees (the photo-carry mechanism this case was built with) and read
`broken_labels` 0 at all four widths, verified before copy-back. The re-capture follows the
current capture protocol: `nav-groups` tuples are added, the duplicate-kind `/mesa-s2-areas`
page leaves the default capture set, and the scrolled capture moves to the current longest
page. No recorded judgment can change, so no model call ran. The case's seed-time hash
bindings, the mirror and `seeded-files.json` were re-derived in place, and input_revision in unit-outcomes.json and the recorded dispositions
was rewritten to the evaluator-computed revision over the re-derived capture manifests `re_derived` in
[evidence.json](evidence.json) binds the rubric at c085f6258b.


## Re-derivation note (2026-11-26, word-split-judged check.fix repair)

The F1 word-grouping measure repair changed measurementIdentity, so both sites were re-captured
scripted through a real `captureSite` run against their committed dist trees and read
`broken_labels` 0 at all four widths, verified before copy-back. The measured capture bytes came
back byte-identical except the manifest's measurement rebind. The F2 recorded-tuple reconciliation
found every fresh capture tuple already covered by a recorded P1 entry — this recording postdates
the nav-groups protocol — so zero captures dropped on either site. The case's seed-time hash
bindings, the mirror and `seeded-files.json` were re-derived in place, and `input_revision` in
unit-outcomes.json and the recorded dispositions was rewritten to the evaluator-computed revision
over the re-derived capture manifests. No model call ran. `re_derived` in
[evidence.json](evidence.json) binds the rubric at 228f972b28.

## Re-derivation note (2026-11-26, word-split-judged check.fix round 2 surgical refresh)

The F4 whitespace-boundary measure repair changed measurementIdentity. Both sites were
re-captured through a real captureSite run against their committed dist trees purely as
validation: broken_labels read 0 at all four widths, and every capture tuple byte-matched the
committed bytes, PNGs included, so zero capture files were copied back. Only the capture
manifest measurement_hash moved, rebound in place. The seed-time hash bindings, the mirror and
`seeded-files.json` were re-derived in place, and `input_revision` in unit-outcomes.json and the
recorded dispositions was rewritten to the evaluator-computed revision over the rebound capture
manifests. No model call ran. `re_derived` in [evidence.json](evidence.json) binds the rubric at
24061cb98a.
