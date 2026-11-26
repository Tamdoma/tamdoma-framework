# rendered-review / distinct-15

Recorded live run of the **rendered review of a 15-site batch with one differing site** unit-outcome kind: one real
`test-rendered-satellite-batch` worker dispatched through `meta-batch-slot-1` inside the acceptance
consumer, its batch log, and the evaluator dispositions that run recorded. It was seeded from the
committed case at `../case`, whose seeding reproduces the original code-built seed's pre-launch
model-facing input bytes, so this recording stays valid without a new model call.

## Source

- Captured by: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review` (operator lane)
- Source revision: _<git rev-parse of the lane HEAD at capture, recorded in evidence.json>_
- Captured: _<run date>_

## Contents

- `../case/` — the committed case input: `case.yaml` (name, network_id, reviewed site, expected
  result), `review-manifest.yaml`, `_batch-assignments.yaml`, `network-config.json`, and
  `sites/<id>/` carrying dist pages, `07-build/build-record.json`, `08-review/capture/` PNGs and
  measured JSONs with their manifest, and the reviewed site's `08-review/prior-review.json`.
  Stored hash fields are seed-time recomputed, never trusted.
- `evidence.json` — session metadata (argv, cwd, session_id, dispatch record,
  timestamps), `log_path`/`log_sha256`, re-derived `facts`, evaluator
  `dispositions`, slot pin, and the capture command.
- `handoff.json` — the exact handoff JSON the driver dispatched.
- `log.md` — the worker's batch log (byte copy of `evidence.log_path`).
- `seeded-files.json` + `files/` — post-run snapshot of every repo-relative
  path the evaluator resolves (seeded inputs, worker outputs, the log, and
  `unit-outcomes.json`), with sha256 + byte length per entry.
- `agent-*.jsonl` — child transcript copy used for the tier check.

## Re-record

```
bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case <case-dir>
```

Rebuilds the consumer at `.temp/proof-34b/consumer` from committed HEAD
(throws on a dirty worktree), launches one real `claude -p` session, and
overwrites `<kind>/<case-name>/recording/` evidence + files mirror. `README.md` is not
overwritten by the driver.

## Replay

`bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts`
materializes the snapshot under a temp root, re-derives log facts and
evaluator dispositions, asserts they match this evidence, and checks the
recorded `site-review.json` against `../case/case.yaml`'s expected result.

## Re-derivation note (2026-10-27, all-kind-design-review check.fix)

This recording was captured under the retired two-pass review contract —
`source_revision` in evidence.json stays the capture-time consumer revision,
which is provenance of the October model session, not this artifact's
contract binding. When that leaf deleted the P2 stage, `files/` and
`seeded-files.json` were re-derived in place to the P1-only record shape so
the evaluator replays the current schema; no new model call ran (the leaf
grants no model lanes). The re-derivation is recorded as `re_derived` in
evidence.json, and the rubric pin binds `rubric_blob` — the git blob id of
the `rendered-satellite-review.md` bytes the artifact stands under — to the
current rubric file by content.

## Re-derivation note (2026-11-13, label-lines)

label-lines D7 changed the rendered-review rubric: the broken_labels code
meaning, the new `label_lines` field with its P1 condition, and the line-77
reword. Every header capture in this case measures `label_lines: []`, so the
new condition cannot fire and the other changed lines read the same values.
The case and mirror header JSONs gained `label_lines`, `seeded-files.json`
hashes and byte counts were re-derived, and `re_derived` bound the rubric
at 300a8c2e63; no model call ran.

Merge re-derivation (2026-11-13): after the rebase onto main's photo-carry rubric
text (258bc65a48), `re_derived` bound the combined rubric at 97d9a9ebb5. This
case has no photos.json entries, no carry file, an empty `photos` array and no
`photo` finding, so the photo-carry lines cannot change its judgment. No other
file changed and no model call ran.

## Re-derivation note (2026-11-25, photo-rule-judges-anatomy)

The case has no photo entries to judge. The existing recording was rebound to
the rubric with photo rule 1.1.0. The pin compares `rubric_blob` in
[evidence.json](evidence.json) with the Git blob ID of the current rubric.
The same file records capture provenance in `source_revision` and binding
provenance in `re_derived`.

## Re-derivation note (2026-11-26, word-split-judged)

word-split-judged adds `broken_labels` to the phone header measure and judges it at every
width. All fifteen sites were re-captured scripted through a real `captureSite` run against
their committed dist trees and read `broken_labels` 0 at all four widths, verified before
copy-back (the leaf replaced the builder regeneration with the scripted per-site capture
mechanism: the builder's `renderSites` path no longer accepts its own authored inputs, and
the design's locked result is capture of the committed dist trees, which scripting preserves).
The re-capture follows the current capture protocol: `nav-groups` tuples are added,
duplicate-kind pages leave the default capture set, and scrolled captures move to the current
longest pages. No recorded judgment can change, so no model call ran. The case's seed-time
hash bindings, the mirror and `seeded-files.json` were re-derived in place, and input_revision in unit-outcomes.json and the recorded dispositions
was rewritten to the evaluator-computed revision over the re-derived capture manifests `re_derived` in
[evidence.json](evidence.json) binds the rubric at c085f6258b.

## Re-derivation note (2026-11-26, word-split-judged repair)

The case and seeded mirror carry exactly the 360 tuples judged by the original recording.
All fifteen sites were re-captured through `captureSite` on the committed dist trees for
the word-grouping repair. The 60 header captures measured zero broken labels at all four
widths before copy-back. The 65 historical default and scrolled captures omitted by the
current page selector retain the original measured PNG and JSON bytes from the recording,
which match the original case bytes. The original dist trees and recorded judgments are
unchanged.

The seeder regenerated the capture manifest bindings and the mirror. The evaluator's
`input_revision` and the `seeded-files.json` hashes and byte counts reflect that mirror.
No model call ran. The rubric binding and capture provenance are in
[evidence.json](evidence.json).

## Re-derivation note (2026-11-26, word-split-judged check.fix round 2 surgical refresh)

The F4 whitespace-boundary measure repair changed measurementIdentity. All fifteen sites were
re-captured through a real captureSite run against their committed dist trees purely as
validation: broken_labels read 0 at all four widths, and every shared capture tuple byte-matched
the committed bytes, PNGs included. The 65 restored historical default and scrolled captures the
current capture protocol no longer produces stayed untouched byte-for-byte, and the fresh-only
nav-groups and re-picked scrolled tuples were never copied back, so zero capture files changed.
Only the capture manifest measurement_hash moved, rebound in place on all fifteen sites. The
seed-time hash bindings, the mirror and `seeded-files.json` were re-derived in place, and
`input_revision` in unit-outcomes.json and the recorded dispositions was rewritten to the
evaluator-computed revision over the rebound capture manifests. No model call ran. `re_derived`
in [evidence.json](evidence.json) binds the rubric at 24061cb98a.
