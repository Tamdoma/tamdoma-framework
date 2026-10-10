# Brief: hot-suite-concurrency

## What
Inside their lanes, variant-review's self-test cases run as up to four concurrent child processes, and `test:render-satellite` runs its files with `bun test --parallel=<N>`. If the recorded run after those two changes shows `framework:verify:rest` as the longest lane, rest splits into two lanes by measured halves. One recorded full run compares lane by lane with verify-lanes' run.

## Why
Consumes verify-lanes' output: the five-lane `framework:verify:core`, its `framework:verify:rest` alias, its alias assertions and its recorded run (the baseline here). Consumes verify-pile-rules' output: the self-test case list without `otf-asset` and the rest list without the four removed names, so any split of rest is measured on the final list (C). Historical serial times (2026-10-07 logs, 13 cases then; the current case set differs) project variant-review (469 s) as the longest lane, then rest (431 s) and render-satellite (409 s, of which site-nav is one 368-371 s test). The lanes run decides; compare against its revision and cases (B). The operator chose to do this now (round 4 1b).

## Done-criteria
1. variant-review's self-test runs at most four cases at once, each with its own plan, output directory and environment; every case result is awaited and every failing case is listed with a non-zero exit; expected-failure and missing-browser cases keep their meaning.
2. Each case keeps a per-case deadline; the design states the value kept under concurrency, and a failed or timed-out case leaves no server or browser it started running after the self-test exits, including a Chrome launched as a grandchild through `page-measure.mjs` (C).
3. `test:render-satellite` runs its files in parallel worker processes with an explicit worker count, and its fixed `.temp` roots stay distinct per file.
4. If rest is split, emdash-kit install, unit and e2e stay in one lane in order, no two lanes write the same fixed path, and every core script is still reached once.
5. The implementation report holds one recorded full `bun run framework:verify` on the leaf head in verify-lanes' format (wall time, lane times, sorted per-script times, host load, revision, Bun version, exit status, slowest variant case), compared lane by lane with verify-lanes' run; if rest was split, that split is in the recorded run. This is a live run: only a whole run shows lane times under real load.
