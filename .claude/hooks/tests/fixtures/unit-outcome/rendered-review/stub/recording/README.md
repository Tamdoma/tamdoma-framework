# rendered-review / stub

Recorded live run of the **rendered re-judgment: re-judges a site with an existing site-review.json against peer capture sets (review_only unit)** unit-outcome kind: one real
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
hashes and byte counts were re-derived, and `re_derived` now binds the rubric
at 300a8c2e63; no model call ran.

Merge re-derivation (2026-11-13): after the rebase onto main's photo-carry rubric
text (258bc65a48), `re_derived` binds the combined rubric at 97d9a9ebb5. This
case has no photos.json entries, no carry file, an empty `photos` array and no
`photo` finding, so the photo-carry lines cannot change its judgment. No other
file changed and no model call ran.

Rubric pin (rubric-content-pin): the pin reads `rubric_blob` in
evidence.json — a content id (git blob id) of the rubric bytes — instead of
the commit bindings the notes above record; `source_revision` and
`re_derived` stay provenance. This recording carries the current rubric's
id, c3b6e4e18895dad26b9838b61fb03c225b0f9c43. An intentional rubric edit
fails the pin naming this recording until it is re-derived and `rubric_blob`
updated, or re-recorded live via the capture command above when the edit
changes the judgment.
