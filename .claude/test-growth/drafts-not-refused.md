# drafts-not-refused — test census reason

Areas touched: `.claude/hooks`.

The drafts-not-refused plan steps grow `.claude/hooks` test lines: criterion 3 adds one CLI-draft test (given-empty lists, filled-wins, ungiven-missing) and criterion 4 adds blueprint-draft zone_id steps in `handoff-resolver.test.ts`, plus zone_id asserts beside the existing join_stage asserts in `extension-selection-flow.test.ts`. Criteria 1–2 flip false expectations inside the existing `walk-gates-carry-phase.test.ts` cases (net near zero). No new test file. Every case runs under 10 seconds.
