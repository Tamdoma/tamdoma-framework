# Brief: gate-status-path-doc

## What

rendered-review-verify.md names the paths the gate writes: `<network_root>/STATUS.html` and `<network_root>/08-review/logs/status-report.log.json`.

## Why

The subroutine's frontmatter says the pre-gate STATUS lands at `<network_root>/09-network/STATUS.html` with a `.status-report.json`, but the gate renders at the network root and no `.status-report.json` exists, so an operator or agent following the doc looks in the wrong folder before approving (Tamdoma/tamdoma-framework#727).

## Done-criteria

1. rendered-review-verify.md's `status_report` output and any path it states in `## Process` name `<network_root>/STATUS.html` and `<network_root>/08-review/logs/status-report.log.json`, matching verify-rendered-review.ts, and the file names neither `09-network/STATUS.html` nor `.status-report.json`. Proof: the reviewing seat reads the line against verify-rendered-review.ts and cast-satellite-status-report/scripts/lib/state-types.ts; the destination's `checks` pass.
