# Rebuttal · verify-speed · slot C

Disagreements only, against map-merged.md (read 2026-10-08).

1. Line 14, "`hooks:verify-mojibake` reads that ignored `node_modules`" and "the scanners must not overlap the e2e". The scanner skips `node_modules` by name: `.claude/hooks/tests/scan-mojibake.ts:44-46` (`if (entry.name === 'node_modules') continue;`) and it walks markdown files only (`walkMarkdownFiles`, line 36). The e2e touches `.wrangler`, `entry-ids.json` and `node_modules` under the site dir (`e2e.spec.ts:30,180,189`), none of them markdown. So the only emdash-kit lane constraint is install, unit, e2e in one lane in that order. No scanner ordering rule should enter the lanes leaf.

2. Line 16, variant-review "writes shared `self-test.log`" listed as a hazard. The log is written once, after every case has finished (`review-variants.mjs:338`, after the `for` loop ending at 320 and the missing-browser case). Concurrent cases only need unique `outDir`, which they already have (line 303, `join(SELF_TEST_OUT, c.name)`). Not a hazard, and no per-case log file is needed.

3. Line 39, A: "a ranked table at the end needs a wrapper that reads output, which is a new moving part." Half true. For every `bun test` folder suite, `--timings <file> --update-timings` is native and writes per-file durations with no wrapper (`bun test --help`, Bun 1.4.2; bun.com/docs/cli/test read 2026-10-08). The per-script ranking is a one-line sort over the `Done in` lines of the log that the merge driver already captures to its own file (observed in `ps` during the live merge); it belongs in the merge-review step, not in `framework:verify`. So Q4 can be "native `--timings` on folder suites, ranking pasted from the existing log", with no runtime wrapper. If the operator wants nothing added to the alias, I accept ranking from the log alone.

4. Line 31, "Changes production capture code (`unchanged-output.ts:623-637`)" stated as settled. The two 60 s negatives are unprofiled (my map, section 1 F2 and section 3). The 30 s `networkidle` timeouts are the plausible cause, but the test installs its own fetch (`deploy-core.test.ts:6276` `installJoinFetch()`), so the wait may sit in the fixture, not production code. The leaf should be "trace, then fix where the wait is", not pre-committed to a production change. A's point that it is off the critical path after lanes holds (330 s < 370 s), so I accept it out of L2 if the operator wants the smaller leaf.

No other disagreements. Facts, Q1, Q3, Q5 and Q6 state my map correctly.
