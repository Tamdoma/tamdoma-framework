# lens-round-keeps-all-comments — test census reason

Areas touched: `integrations`.

The leaf corrects the existing `lens pull` case in `integrations/tests/lens.test.ts` (+5 lines net, no new test file and no new case): the stub now filters its five fixtures by the requested status, the request expectation covers project, open, resolved, project, and the snapshot asserts `filters.status: all` plus the resolved row at the tail. A later pull edit that drops the resolved call would pass every other pull case green (the invalid `target_json` case fails on the open call first) while a round loses the client's closed comments and their uploads (#1061); the corrected case fails on count, request sequence and snapshot tail for that edit, shown by a deliberate-break run recorded in the leaf report. No other kept pull test reaches the two-status default sequence.
