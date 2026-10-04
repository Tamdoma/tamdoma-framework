# package.json proposals — W2-U4

## I3-1 add test:meta-content-coverage

The surviving meta-content checks (extract-meta-slice JSONL fields,
meta-mapping parser overlay, meta-plan-summary CLI) plus the D7
runner-aggregation proof were converted to bun:test under
`.claude/skills/test-verify/test/` (verdicts MC-1..MC-3, MC-11, all keep).
They run green under `bun test` but are not wired into any script.

Proposed new scripts line (addition only; chain membership is the wiring
unit's call per D8):

    "test:meta-content-coverage": "bun test ./.claude/skills/test-verify/test/",

## I3-2 optional — remove test:report-coverage from framework:verify:core

Not required. The step was rewritten as a contract check for the
agent-executed subroutine (verdicts RC-1..RC-3, merge-or-replace) and stays
green, so the default keep-wired applies (D8). Listed only so the wiring
unit sees the file's purpose changed: it now guards the declared contract in
`subroutines/verify/report-coverage.md`, not a fixture replay.

## No other package.json changes

- `test:redirect-continuity`, `test:ahrefs-client` — shared-owned (D2),
  judged not edited; both green at baseline and after.
- No script removals or renames; all three owned lines unchanged.
