# Slot B leaf review

L1. Some done-criteria specify test counts or preserved assertions,
contrary to this review's criterion rule.

- `capture-observation-order/brief.md`, criterion 7, is a list of existing
  cases and expectations, including the under-1800 assertion. It is a
  preservation requirement, not a separate observable repair outcome.
- `kit-fixture-dispose/brief.md`, criterion 2, specifies "the three
  local-dev tests" following a code shape. Criterion 5 specifies existing
  expectations and two other test files with their guard passing unchanged.
  These are test-count/shape/preservation requirements.

Their restrictions must remain binding, but treating them as done-criteria
conflicts with the explicit rule that criteria name observable outcomes
and their proofs are own tests, never test counts or named assertions.
Evidence: the cited briefs' Done-criteria; leaves-brief-B Rules.

L2. Font browser selection is still left as an implementation decision.
`font-check-private-browser/design.md`, Leaf architecture, leaves the
expected binary when CDP_BROWSER_BINARY and CHROME_PATH differ open for
the plan. This affects which browser produces the font evidence and the
manifest's recorded Chrome version, not just how a page is opened.

`capture-chain-evidence.ts::main` sets CHROME_PATH to Playwright's installed
Chromium. `page-measure.mjs::resolveBrowserBinary` instead gives
CDP_BROWSER_BINARY precedence. `assertLighthouseChromium` compares
Lighthouse against installedChromium, so retaining that refusal does not
settle which binary the font check must use under conflicting variables.

The chart must specify the accepted selection/provenance contract, or
explicitly bind callers to the selected helper's existing precedence.
The plan cannot be allowed to choose whether an override wins, is ignored
or causes refusal while also claiming no browser/version drift.
Evidence: those functions, inspected Nov 11; design's browser-binary
consumer paragraph; repairs Findings Later finding C2. P4 tested neither
variable set and does not answer the conflict.

L3. Capture readiness labels P5 as "the witness of criterion 1", but that
probe does not run the capture or exercise that criterion.

`capture-observation-order/readiness.yaml`, first proof, invokes a
Playwright probe that starts requests and a marker while its private
network process is stopped. It demonstrates the delayed observation and
measured marker order. It does not invoke captureRoute/captureSite, compare
old/new settle behavior, record both widths, or exercise /loaded.txt.
Those are the observable parts of criterion 1 in brief.md.

Its limits correctly describe candidate feasibility. That evidence cannot
also stand as the criterion-1 witness. The leaf still owes its own test
through the production capture with red-before and green-after evidence.
Evidence: readiness's operation/command/limits; brief criterion 1;
repairs Findings P5's command, result and limits, dated Nov 11.
