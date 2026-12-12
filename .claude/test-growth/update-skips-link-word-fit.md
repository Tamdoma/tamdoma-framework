# update-skips-link-word-fit — test census reason

Areas touched: `.claude/skills/arch-discover-providers`.

The leaf adds one kept step to `.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` (+64 lines, no new test file): the live update-cycle preview lists no client-link sites, judged words refuse as unlisted, a word-less freeze writes no `client_links` key, and `--check` passes. Reverting the update guard passes every existing test (criterion 6 and 2/4 run ledger-less fresh; the seed test's cycled ledger is non-live and asserts seeds only), yet the update preview would list sites again, network-research would judge words `network-plan.ts` never reads, and both checks would exit `MISSING_WORDS` on an update run. No searched kept test reaches a live cycled preview.
