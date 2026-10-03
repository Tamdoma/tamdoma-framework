# package.json proposals — W1-U2

## I3-1 add test:data-led-pr-campaign

The 3 kept `.test.mjs` files under `.claude/workspaces/seo/data-led-pr-campaign/tests/`
run green under bun test but are not wired into any script (verdicts P2-1..P2-55, all keep).

Proposed new scripts line (addition only; no chain segment proposed — chain
membership is the wiring unit's call per D8):

    "test:data-led-pr-campaign": "bun test ./.claude/workspaces/seo/data-led-pr-campaign/tests/",

## No other package.json changes

- `test:content-prep-live-plan` is shared-owned (D2): judged, not edited. Its file passes.
- No script removals or renames proposed for this unit's surface.
