# Design: bounded-lane-ownership

## Binding decisions, verbatim
### Always floor (issues/chart/test-cost/forks/always-floor.md)
2026-10-13, operator, verbatim: "1a | 2a |"
1a: keep the breadth lock (a leaf never quietly skips a test its change can break; merge keeps one full framework:verify). Make the slow lanes cheap, in order: (1) fix the resolver crash (test-changed-reads.ts:860) and path-own the six lanes that already resolve bounded; (2) rework test:cf-workers-deploy setup/capture, keeping a real integration case per distinct behavior; (3) make the expensive always-lanes' reads resolvable, top cost first; (4) bounded parallel pool last (subset-speed), sized by the akrogon sweep. Reason: 10 lanes are 77-90% of the time; skipping the fast ones saves under a minute.
Foreclosed: 1b slow lanes only at merge; selection by failure history or agent guess; folder-guess maps.

### Leaf gate (issues/chart/test-cost/forks/leaf-gate.md)
2026-10-13, operator, verbatim: "1a | 2a |"
Answered by always-floor 1a: the leaf keeps its changed-tests check with honest selection, merge keeps one full framework:verify. Foreclosed: affected tests only with full suite on main before release; merge queue on batches.

### Test selection (issues/chart/test-cost/forks/test-selection.md)
2026-10-13, operator, verbatim: "1a | 2a |"
Answered by always-floor 1a and the leaf-speed breadth lock: the framework-owned selection command (run-test-changed.ts with the read resolver and reference check) decides. Foreclosed: agents per diff, a build-graph tool.

### Excluded
Browser cost: browser leaves own launch and ports.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: each done-criterion is proven by the cheapest test at the real boundary (a real browser launch, a real lane run through the package script); no wording tests; one deliberate break per new behavior turns its test red; a removed or merged test names the test that still catches the same bug; browser flows stay Playwright or the existing page-measure path, headless, and trace only where a test asserts it (browser-cost step 4 narrows the standing "trace on" line for passing runs, operator 2026-10-13). No new proof machinery: a leaf that needs a runner or pool it lacks gets a prerequisite leaf.

## Leaf architecture
Owned (B): the six lanes' entries in .claude/workflow/scripts/test-changed-ownership.json and test-changed-paths.json, test-changed-reads.ts:540-870 and necessary tests; run-test-changed.ts keeps conservative unknown-path selection (:323/:342/:378). Selection stays the framework command (test-selection Taken). Excluded: parallel pool (subset speed, parked).
