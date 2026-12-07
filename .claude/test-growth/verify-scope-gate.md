# verify-scope-gate — test census reason

Areas touched: `.claude/hooks`.

The leaf adds the log-only scope gate: `run-verify-stages.ts` computes which
core lane units the diff from `AKROGON_BASE` reaches and prints the lanes it
would skip, skipping nothing, then records per land the would-skip lanes,
their exits and `wrong_skip` for the 50-land measurement. The brief's
criteria 2-6 require the fallback, edge and record cases as small cases in
`verify-aliases.test.ts` (the file the collapse left for staged-runner
behavior), each shown red under a plant, so the hooks area's line count rises
once. No new test file is added.
