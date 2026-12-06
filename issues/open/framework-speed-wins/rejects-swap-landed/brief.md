# Brief: rejects-swap-landed

## What

In the test files that the merged trim leaves kept: `deploy-trim-area` (including `dev-cf-workers-deploy/test/deploy-core.test.ts` and `dev-cf-pages-deploy/test/deploy-core.test.ts`), `satellite-content-trim-area`, `site-build-trim-area` and `site-build-trim-1` (each design's file list), plus any `.test.ts` that no `test-trim` leaf and `emdash-shared-setup` list, time every test that holds an `expect(<call>).rejects` around an async call. Where the test's solo time is 5 s or more, replace each such matcher with the captured-outcome form in the design (a unique no-rejection marker, then the original matcher and arguments on the captured value), so each assertion keeps its exact meaning. Keep a swap only where the test's solo time drops. `.resolves` and tests under 5 s are left alone.

## Why

Bun's async `expect().rejects` spins a nested loop while the promise runs (LESSONS.md:14). One matcher-only swap cut a kept heavy test from 26.2 to 3.4 s, three runs each (speed-set Charting proofs P1). There are 354 `.rejects` sites in 72 files (B). Heavy tests set the verify wall time that every merge and seat waits on.

## Done-criteria

1. A table in `implementation/report.md` lists every test of 5 s or more that holds a `.rejects`: file, title, and solo seconds before and after (median of three runs each, `bun test ./<file> -t '<title>'` with the file's own script flags and a nonzero pass count), and whether the swap was kept.
2. For each distinct matcher form in each changed file, a scratch copy shows the swapped assertion failing when its call resolves, and, where the original matcher names an error, failing on a different error, exactly as the original did (recorded).
3. Each changed file passes with the same test count as before.
4. The summed solo time of the changed tests, and the wall time of the verify stage holding them from one full `framework:verify` before and after, are recorded. There is no pass line.
5. No new check, lint rule or test file is added. One `Test-Change` line per changed file cites its table rows.
