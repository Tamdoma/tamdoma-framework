# Cut brief: how tests get cut (slots B and C)

You are a consultant seat for the chart-issues door (A). Slot letter is in your prompt. Work alone: do not read the other slot's return (`slots/cut-B.md`, `slots/cut-C.md`) until yours is written.

## Operator words (verbatim, 2026-12-04)

- Round 3: "1a | 2 - check them as well, we need a detailed test and removal of all the crap that's redundant | 3a |" (forks/flaky.md `## Taken`).
- Round 4: "1 - check with consultants on how to get that done. Always check with consultants when we're charting today | 2 - check with consultants |"

## The questions (forks/cut-rule.md `## Question`, read it and its Findings)

1. Pure classes approved once: wording pins, source-shape pins, byte-freeze pins, criterion-named one-leaf proofs, self-tests repeating a `bun test`, one-off `run-*-proof.ts` runners, tests of deleted parts, tests no script runs, double runs. A recommended: approve all nine at once with a ledger per class, a 10-file sample, a second reader for login and access, money and spend, data loss, outside contracts.
2. Mixed files (541 files, about 314k lines). A recommended: audit all now, area by area in parallel leaves, an agent per test asking whether a kept end-to-end test catches the same defect and reading its history, a second agent arguing against each delete. C earlier preferred cutting only where a kept end-to-end test replaces them.

## Task

The operator asks how to get this done. For each question give your concrete answer:
- the procedure, step by step: who does what (leaf seats, workers, scripts), in which leaves, in what order and what runs in parallel;
- how the class membership and the per-test verdict are decided (script, model, history) and how the operator approves once;
- the guards against cutting the only guard (ledger, sample, second reader, second agent, deliberate break) and which are objective checks versus judgment (signposts 4a);
- cost in tokens and wall time, with the basis for the estimate, under the operator's "Make the tests small but meaningful" and "you don't have to refix what's already been actually fixed";
- how this fits the taken forks: kept-set (spines trimmed plus a technical-SEO spine), regrowth (akrogon #187 proof order, still unlanded), flaky 1a (each rescued test deleted or fixed), emdash tests checked test by test, renderers 3a; the walk-control replays survive until lean-walk-control; the step-bench files stay;
- what it could break or invite later.
Add practitioner research from August to December 2026 only where it changes the procedure; A's sources are in `slots/research-regrowth.md` and `slots/seed-B.md`. Measure what you can on the repo (counts by class, by area, history of catches) and say how.

Say your recommendation for each question and whether you hold or change your earlier position.

## Limits

Read-only: change no file except your return file. No paid model calls. A single small `bun test <path>` is allowed to settle a fact; no lanes.

## Return

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/cut-<your slot letter>.md`, plain words, short sentences, a source for every claim, under about 2,500 words. Then run: `hc send t4vv "done <your slot letter>: <return path>"`
