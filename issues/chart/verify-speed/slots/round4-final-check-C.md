# Final-shape check · verify-speed · round 4 · slot C

Checked as an implementer against round4-final-shape.md (read 2026-10-08).

S1
1. Per-case child timeouts are sized for sequential runs: `review-variants.mjs:386` gives each case `timeout: 120000` and the missing-browser case `60000` (line 416). Alone, 13 cases take about 469 s, roughly 36 s each; with a cap of 4 beside site-nav's 10 Chromes a slow case can cross 120 s and report as a timeout, which the leaf would read as a suite that "fails only beside another". The leaf must state the per-case timeout it keeps under concurrency and record the slowest case time in the 2a run. Concurrency itself is safe: plan, out dir and env are per case (`casePlanPath` writes `SELF_TEST_OUT/<name>.plan.yaml`, line 366; `outDir` line 381; env only on the missing-browser spawn, line 418).
2. The write-path overlap check from 3a covers lanes, not files inside one lane. render-satellite has three fixed roots that `bun test --parallel` will run at once: `.temp/frozen-tight-list` (`render-frozen-tight-list.test.ts:26`), `.temp/render-sites-tests` (`run-render-sites.test.ts:24`), `.temp/variant-geometry` (`variant-geometry.test.ts:331`). They are distinct today, so no defect, but S1's done line should carry the same overlap check at file level, or a new test file reusing one of those roots collides silently.
3. `process.chdir(REPO)` in `photo-gate.test.ts:59` and `render-frozen-tight-list.test.ts:183` and the `process.env` writes in `chrome-copy-e2e-run.ts:103-107` are safe only under `--isolate`; S1 line 8 relies on `--parallel` implying it. State that reliance, since a later `--parallel` without `--isolate` (LESSONS.md:85) would leak them.

S2
4. No akrogon code reads `checks` or `merge_checks` beyond the config map (`src/config.ts:46-47,239-240`); the merge prose in `merge-issue/SKILL.md:41` is the only consumer. So `merge_covers` is a schema change plus a prose change, and the "refuses" rules in line 13 need a zod refine in `config.ts`, not a runtime check; the leaf should name both files.
5. Line 15 lists `test` and `test_changed` as covered. Their commands are only parity and contracts again (`issues/config.yaml` at HEAD), so coverage holds. But `test_changed` is the check whose command asserts `AKROGON_BASE`; after the config step the merge pass no longer evaluates that assertion. Harmless today (SKILL.md:41 refreshes the base anyway), worth one sentence in the operator step so nobody reads it as lost coverage.

No other disagreements.
