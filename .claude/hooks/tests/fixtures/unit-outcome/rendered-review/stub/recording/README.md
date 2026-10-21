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
