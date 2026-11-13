# Rebuttal D: library-wiring

## Changed my mind

- Q4: repair. "Wire unchanged (D)" is misattributed. My map never weighed this question, because my one run passed on a quiet machine and I did not read the helper. I checked now: `page-measure-runtime.test.ts` line 39 `tmpPmEntries` reads all of `/tmp` for `page-measure-*`, and two tests compare before and after (lines 43 and 98, 237 and 267). Any other page-measure process on the machine breaks that. Core runs other browser suites beside it, so wiring it unchanged would add a known flake to merge. I join A, B and C. This also retires my F1 line "nothing needs fixing".
- Q2: I yield to appending to `test:audit-satellite-network`, if Q1 lands on names. My `&&` point is weak: a fixture failure blocks the merge either way, and the hidden library results only cost one more round. The wall-time argument is void, as the notes say.

## Disagreements

- Q2 line "serial after `run-fixtures.ts`, so no extra browser concurrency in core" is wrong as a difference between the options. In both homes the five browser files run beside every other core entry. Appending only avoids overlap with `run-fixtures.ts` itself, and that script launches no browser: `grep -nE 'launchIsolatedBrowser' .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` returns nothing, and its `captureSite` calls pass `null` (lines 2002 and 2474, comment at 1874 "writes deterministic stub captures"). So this is not a reason to prefer either home.
- Q1: I hold the glob. A's post-map note is the deciding fact: `hooks:selftest` and every skill `test/` directory argument already admit new files on arrival, so the glob is the repo's norm. Names repeat the cause of this chart: a new top-level file goes unrun until someone remembers. If the glob wins, Q2 and Q3 change with it: all 16 match, so the five move out of their scripts (my F3) and a `test:shared-libraries` name fits better than the audit script. If names win, leave the five where they are. I agree with B and C on that.
- Wider class line "a census of the rest (D) is a new change to what blocks" is misattributed. My F5 asked only to put the numbers on the needs sheet as an optional row. That records and blocks nothing.
- Wider class count: "108 unreached by any script chain" mixes two of my numbers. 108 are unreached from `framework:verify`. 51 are named by no script at all.
