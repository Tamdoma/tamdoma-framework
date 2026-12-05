# Rebuttal B: re-open cut rule, merged notes

Slot B, 2026-12-05. Disagreements only.

## Agreed facts and picks

- D1 · Dropped: what a red test costs at merge. My M4: of 313 decided merge reds since 2026-10-14, 66 were followed by a source fix and 247 were not, across 115 files (`slots/split-B-scripts/history.py` over `issues/verify-runs.jsonl`). My M8: tests are 26% of changed test and source lines in 30 days. They are the reason to want the cut at all. Change: add them as a fact.
- D2 · Dropped: my limit on the risk set. The 296 risk-flagged files are found by a path and text match, and they hold 57% of free lines. Change: add a pitfall under Q1 that "critical path" needs a real list, from N3, before that set is audited.
- The rest: none.

## X1 · How deep

- My example: `.claude/hooks/tests/validate-body-blocks.test.ts`, case "image-only section is allowed". Ten real cases, each the only test of its branch, never red in 52 days of runs. Under D's rule every case names a wrong result (a write wrongly refused), so all ten stay. Under mine the file goes, because the failure is loud: the next real run stops on the refusal message and gets fixed forward.
- What I accept from D: per-case judging inside files that hold a keep reason (the risk-flagged set and the catchers), and D's test as the wording of "critical path": a case stays when the wrong result is silent and reaches a deliverable or an outside effect. A failure that stops the next run with a message is not a keep reason.

## X2 · Catchers

- D3 · I move to D's position. The run record names the failing case, not only the file (`issues/verify-runs.jsonl`, `commands[].failures` holds titles). So "keep the case that caught, audit its siblings" is script-decidable. Against C: a helper that broke once in a refactor and got a source fix is a catch. Change: record B with D.

## X3 · Walk-control replays

- D4 · C's two examples are not under lock 2a by my partition. `design-satellite-homepage/test/replay-no-design.test.ts` (88 lines, 2 cases) sorts into the satellite-render area, and `hooks/tests/satellite-replay-fetch-trap.test.ts` (127 lines, 5 cases) into hooks-cli. Neither is one of the 153 locked walk-control files (`slots/split-B-scripts/areas.py` on `3b481fb0de`). Change: judge them under the new rule in their own areas. X3 is then not an operator question.

## X4 · Renderer sweep

- D5 · I withdraw "audit if it sits in a slow lane". I did not measure it. Change: record B with C and D.

## X5 · Merged areas

None.

## X6 · Suite goal

- D6 · C's "verify median at most 90 s" cannot hold with the agreed Q3. Single tests take longer than that in the last green merge run: 121 s, 104 s, 101 s and 91 s (`issues/verify-runs.jsonl`, last merge row, `durations`). The 101 s one is the four-stage outcome spine, which Q3 keeps. C's own X1 estimate is 150 to 190 s. Change: drop the 90 s number. Six minutes is reachable by handling two lanes. Lower needs the spine trims first.
- D7 · C's "at most 200 files" is a quota. I side with D: no size target. The first step I measured stops at 540 files, and everything below that is estimate.

## X7 · hook-guard-test-audit

- D8 · With F6 my hold reason is answered. The operator started the leaf after the lean-check-classes hold. Change: record B as "operator's call".

## Sources

None.
