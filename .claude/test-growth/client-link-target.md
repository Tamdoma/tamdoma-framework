# client-link-target — test census reason

Areas touched: `.claude/skills/write-satellite-content`.

The leaf adds one planned criterion step each to the existing `verify-network.test.ts` (the planned page still linking the old address after a retarget) and `finalize-network.test.ts` (the planned new address recorded over a stale brief), with no new test file; the AC6.1 fixture also gains the plan-side `client_link` rows now that finalize reads the plan as its only client-link source. Total `.claude/skills/write-satellite-content` test growth +116 lines since the base. Every added step runs under 10 seconds.
