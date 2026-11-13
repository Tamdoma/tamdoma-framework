# rendered-review / photo-carry

Recorded live run of the rendered review with a carried photo verdict: one real
`test-rendered-satellite-batch` worker dispatched through `meta-batch-slot-1` inside the acceptance
consumer, its batch log, and the evaluator dispositions that run recorded.

## Case

`../case/` reuses the anonymized `distinct-15` trees for `site-1` (reviewed) and `site-2` (peer),
without `07-build/favicon-assignment.json`. `site-1` carries three photos made locally with
`magick` from hand-written SVG:

- entry 0 `index/reader-scene.webp` on `/`: a person reading at a kitchen table. The prior review
  holds its pass verdict, so the seeded `08-review/photo-carry.json` carries it.
- entry 1 `drain-clear/beach-runner.webp` on `/tucson-s1-jobs/drain-clear`: a runner on a beach,
  judged and expected to fail relevance with a `failure` and no `photo` finding.
- entry 2 `tucson-s1-jobs/pipe-wrench.webp` on `/tucson-s1-jobs`: an inline style positions it over
  the body text at every width, the page-level defect expected as a `photo` finding with a failing
  P1 entry.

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

`photo-carry.test.ts` (C7b) seeds the case, copies the recorded `site-review.json` in and checks
the carried verdict, the relevance fail, the broken-photo finding and `requirePhotoVerdicts`.
`check-unit-outcome-proof.test.ts` replays the evaluator dispositions.

Re-derivation (2026-11-13, label-lines): after label-lines D7 joined the rubric
(`broken_labels` meaning, the `label_lines` field and its P1 condition, the
line-77 reword), `re_derived` binds the combined rubric at 97d9a9ebb5. Every
header capture of both sites, measured with the label-lines code on the
committed dists, gives `label_lines: []` and unchanged `broken_labels`, so the
new condition cannot fire. The case and mirror header JSONs gained
`label_lines: []` and `seeded-files.json` hashes and byte counts were
re-derived; no model call ran.

Rubric pin (rubric-content-pin): the pin reads `rubric_blob` in
evidence.json — a content id (git blob id) of the rubric bytes — instead of
the commit bindings the notes above record; `source_revision` and
`re_derived` stay provenance. This recording carries the current rubric's
id, c3b6e4e18895dad26b9838b61fb03c225b0f9c43. An intentional rubric edit
fails the pin naming this recording until it is re-derived and `rubric_blob`
updated, or re-recorded live via the capture command above when the edit
changes the judgment.
