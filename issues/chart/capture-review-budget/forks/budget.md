# Fork: budget

## Question

What timeout does the capture-review satellite overwrite test get?

## Findings

- Its comment says it builds a full replay consumer like capture-failure-mode.test.ts and takes the same budget; that file's replay-consumer test is 480_000 (origin/main, 2026-11-22).
- Loaded runtimes since 2026-11-21T20:03Z: 106-171 s (agy report table, spot-checked at 136.7 s in check-verify-1795303721306-2347232.log).

## Taken

300_000 ms (A, 2026-11-22). Reason: about 1.75 times the slowest observed loaded run, below the sibling's 480_000; a hung run still fails within 5 minutes.
