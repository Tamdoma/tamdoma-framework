# keyword-order-and-names — test census reason

Areas touched: `.claude/hooks`.

The leaf adds four small steps to the existing stage 2 tests in `ia-spine.test.ts` (no new test file): the cut tie-break by place counted against the answer's seed count (criterion 1), the local multi-record `KEYWORD_REFUSED` refusal and its national and e-commerce routes (criterion 3), and the valid-names pass (criterion 4). The implement commit also relaxes `replayCase` to ask that the recorded candidates cover today's cut, and adds the stage 2 header lines naming both behaviors. Total `.claude/hooks` test growth +165 lines since the base. Every added step runs under 10 seconds.
