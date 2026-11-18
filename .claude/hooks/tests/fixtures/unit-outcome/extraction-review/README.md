# extraction-review

Recorded live run of the **script-extraction review: reviews the script-extracted data file for a writer-content page (review_only unit)** unit-outcome kind: one real
`dev-extract-batch` worker dispatched through `meta-batch-slot-6` inside the acceptance
consumer, its batch log, and the evaluator dispositions that run recorded.

## Source

- Captured by: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind extraction-review` (operator lane)
- Source revision: _<git rev-parse of the lane HEAD at capture, recorded in evidence.json>_
- Captured: _<run date>_

## Contents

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
bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind extraction-review
```

Rebuilds the consumer at `.temp/proof-34b/consumer` from committed HEAD
(throws on a dirty worktree), launches one real `claude -p` session, and
overwrites this directory's evidence + files mirror. `README.md` is not
overwritten by the driver.

## Replay

`bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`
materializes the snapshot under a temp root, re-derives log facts and
evaluator dispositions, and asserts they match this evidence.
