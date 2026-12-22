# How the finished review gets saved (#1080)

## Question

Q1. Who writes `site-review.json`?
Research: better-than-training, `validate-spec-path.ts` log patterns, `gate-repairs.ts` `writeFindings`, `site-capture.ts` `findPriorRun`, read 2026-12-17. JSON under `logs/` is already written by a script on stdin for `findings.json`.
- 1a. A `write-review` subcommand beside `write-findings` in `gate-repairs.ts`. Reason: the same pattern for the same folder. Cost: one subcommand.
- 1b. Let the path hook accept this file. Cost: two more patterns and an exception to "logs are Markdown".
- 1c. Move the file out of `logs/`. Cost: the reader moves too and old pairs are lost.

## Findings

- slots/merged/map.md P2 to P7, and its rebuttal section. No dissent on the pick.
- Dissent: B wanted the prior cause list printed by capture (P7). Dropped for the ground recorded there.

## Charting proofs

2026-12-17, local, free. `validateSpecPath` on `.spec/workspaces/website/logs/testing/test-verify/site-review/site-review.json` answers `allowed: false`, `spec-path-malformed`. The dated Markdown log beside it is allowed. Limits: the hook function, not a live Write.

## Taken

A's pick under Full autopilot, 2026-12-17, not operator words: 1a, by signpost 3a.

`gate-repairs.ts write-review <gate-handoff.json>` reads the review JSON on stdin and writes `<dirname(outputs.log_path)>/site-review/site-review.json`. It refuses when the review's `capture_id` differs from `capture/capture-manifest.json` beside it. `finished-site-review.md` saves once, on pass and on fail, after Step 4 settles the producers. It does not go through `run-dir`.

Rejected: 1b, 1c for the costs above.
