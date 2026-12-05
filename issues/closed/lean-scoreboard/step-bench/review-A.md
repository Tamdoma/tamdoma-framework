# Review A — step-bench initial review

Base reviewed: `6e98a3077e280d81e5dc5e35e1425b9b303200dc`
Head reviewed: `747a59e973` (branch tip at review time; the two trailing commits are empty citation carriers)

## Verification evidence

- Full diff `6e98a3077e..HEAD` read file by file: capture flags (capture-website/capture-shared/capture-seo-planning/phase-capture), scan.ts version extension, bench-pin/bench-tally/bench/bench-parallel, all four test files, prep-input tree, results.jsonl, baseline.md.
- Live evidence re-read, not trusted from the report: `results.jsonl` 16 rows, every row `claude_version` 2.1.334, overlap pass with fanout 2.5–2.76 on all six parallel rows; `~/.cache/tamdoma/step-bench/session-markers.log` carries exactly 17 lines (16 trials + the failed first proof), matching C1's one-marker-per-session proof. `bench.ts report` sequencing ok. Trial transcripts of a parallel baseline row inspected directly: three heavy slot agents (34k–44k output tokens each) plus three small task wrappers, page Write calls for all three units present — the committed baseline rows are real measurements.
- Median/range figures in baseline.md recomputed from the rows: correct.
- Test-Change trailers in range listed and judged: the T9 correction cites the fixture's own arithmetic (260+228+289 = 777s — verified against the test's timestamps); the capture-script and prep-input citations name the brief lines. The prep-input "verbatim copy" wording covers the D7 pruning correctly.
- Report cross-checks: planned proof commands were run (test files through run-check, `akrogon verify` green receipt `check-cheap-1796360294497`); the capture scripts assert their own outputs (prep publish check in capture-website, output checks in capture-seo-planning), so jobs (a) and (b) cannot pass vacuously.
- Paid sessions match the record: 16 trials + failed proof + the ~$0.10 probe, all explained in report.md with budgets.

## Findings

### F1 — Fix: a parallel-pages trial is accepted without any proof the three pages were written

`bench-parallel.ts` `run-trial` accepts a trial on exactly three conditions: preflight ok, exactly 3 slot dispatches, `checkSideBySide` pass. Nothing asserts the job's output exists. The brief defines job (c) as "a parallel job writing 3 pages, one per agent"; a trial in which the pages are never written is not a trial of that job, yet it produces a valid-looking tally row (overlap passes trivially for failed-fast agents: all three start within seconds of each other by background dispatch construction, so first-assistant timestamps necessarily overlap even when each agent dies in seconds).

Realistic source: model non-completion — a write-batch worker ending early without writing its page is a real, observed behavior class of this lane (no hook fires, so nothing appears even in the row's stop counts), and any future lane regression (hook refusals, broken worker instructions) reaches the same state. Consequence today: the row enters `results.jsonl` indistinguishable from real measurements; because the bench's entire purpose is trustworthy before/after comparison (design S1/S3: results inside the baseline range are reported as "no change"), one vacuous row silently corrupts every comparison a later chart makes against it — the exact failure the bench exists to prevent, and the same failure class the design already treats as loud-failure-worthy for serialization. Note the parallel: the design fails serialized trials loudly because they do not measure the parallel behavior they set out to measure; a trial that writes no pages does not measure the writing job it set out to measure.

Criterion hit: done-criterion 4 (the trial must be the named job) and the leaf's purpose in the design's Why.

The repair is small: before accepting, assert the three unit page files exist under the consumer's deliverables pages dir (the paths the manifest/handoffs already name), failing loudly otherwise. All 16 real trials wrote their pages (verified in the transcripts), so no baseline row is invalidated by this finding.

## Nits

### N1 — D9's `parent_model`/`parent_effort` dropped without a plan note

Plan D9 puts `parent_model`/`parent_effort` in the tally row; the implementation omits them (U2 judged the brief's field list binding over the plan's addition). The brief does not name these fields, so the reading itself is defensible — the parent pin is a constant and carries no comparative information — but the deviation is unrecorded in plan.md's implementation notes, leaving the plan and the shipped row shape disagreeing. Concern only: no consequence today, no test would change, promoted to a Fix only if a later consumer of results.jsonl actually reads those fields.

## Doc and index check

No AREA.md in the diff. The only doc surfaces touched are the two capture scripts' own usage headers, edited in the same diff; verified they match the implemented flags. No other documented behavior changed. `docs/reference-index.md` correctly untouched — the scoreboard is not an operator surface.

## Verdict

**fix** — one Fix (F1), one Nit (N1). Everything else verified clean: measurement correctness, cap logic, pin/marker proof, sequencing, prep-input shape, baseline arithmetic, test quality (smallest meaningful boundaries, no wording-matching, no model-choice proxies), trailer citations, paid-session accounting.
