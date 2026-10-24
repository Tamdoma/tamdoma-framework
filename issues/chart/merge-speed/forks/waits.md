# Fork: waits

Question: do mocked tests keep real sleeps?

## Findings

- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts` `sleepFor` calls `Bun.sleep` for 1-5 s per retry; five mocked retry cases in `index-urls-runner.test.ts` wait for real, about 13 s (B).
- The same test file already replaces `Bun.sleep` in one case and restores it after each test (`originalSleep`), so the fix reuses an existing pattern and removes no assertion.
- After lanes O2 the 13 s is spare room on its list rather than a merge-wall saving (A).

## Taken

O1 (operator, 2026-10-20, "o1"): the mocked retry cases stop sleeping for real, inside the lanes leaf. Reason: pure waste, a few lines, no effect on other tests.
