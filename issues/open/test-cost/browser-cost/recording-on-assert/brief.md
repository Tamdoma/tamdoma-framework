# Brief: recording-on-assert

## What
Default runs of browser lanes start no diagnostic trace, video or screenshot that no assertion or capture contract reads: site-nav (:654/:687), the `--trace=on` package scripts (package.json:23-27) and test callers of measureOnce that need no PNG; an explicit diagnostic rerun records (A,B,C).

## Why
Diagnostic recording on every passing run costs CPU, disk and memory in every leaf check (forks/browser-cost.md Findings).

## Done-criteria
1. Default runs of each named lane do not start diagnostic tracing, video or screenshots that no assertion reads (not merely delete them after capture); screenshots an assertion reads and PNGs a capture contract consumes stay. (B,C)
2. An explicitly enabled diagnostic rerun of a failing case records and retains its trace or screenshot, and its result is reported apart from the original failure. (B,C)
3. hero-small-h1 and action-activation runners, which assert trace.zip on success (hero-small-h1/run.js:101-114, action-activation/run.js:96-124), are owned here with those assertions moved to the diagnostic rerun. (C)
4. The `test_changed` and `cheap` checks pass.
