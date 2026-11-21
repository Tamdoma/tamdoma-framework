# #727 which side is right

## Question

1. The gate doc says STATUS.html lands under `09-network/` with a `.status-report.json`; the gate writes `<network_root>/STATUS.html` and `<network_root>/08-review/logs/status-report.log.json`. 1a fix the doc line; 1b move the render.
2. Does the fix add a test?

### Carries

Signpost 3a. Seed #727 has no decision section.

## Findings

- rendered-review-verify.md frontmatter `outputs.status_report` names `<network_root>/09-network/STATUS.html plus .status-report.json` (A,B,C).
- verify-rendered-review.ts:1307-1327 calls `runPerNetwork` with no `output_path` and a log at `08-review/logs/status-report.log.json`; default output state-types.ts:149 (A,B,C). No `.status-report.json` writer exists (A,B,C). Moving the render breaks run-network.ts:250, fixture and replay consumers (B,C).
- test-audit-satellite-network/test/run-fixtures.ts:5283 already asserts the root path (B); it does not assert the log path (C).

## Taken

A's picks under full autopilot, 2026-11-19, not operator words:

- **1a.** Reason: the code, fixtures and status skill agree; the doc is the stale side. Rejected 1b.
- **2: no new test.** Reason: standing-design "no vanity tests"; the render path is already asserted and the log path is the code's own literal; a test that the doc contains a path is a prose pin (B). Proof is the reviewing seat's reading of the line against verify-rendered-review.ts. Standing dissent: C would extend run-fixtures.ts:5283 by the log path.
