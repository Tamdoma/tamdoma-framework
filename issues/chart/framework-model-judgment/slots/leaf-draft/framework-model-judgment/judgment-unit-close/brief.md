# Brief: judgment-unit-close

## What

`.claude/workflow/orchestrator/parallel.md` tells phase designers how a batch unit closes when its model makes a quality call: the unit reports `done` and writes its declared output; the choice, its reason and the evidence weighed sit in an artifact the unit already writes (the declared output when its format holds them, else the log body outside the `findings` key) (A,B,D). A fixture phase built that way closes through the real completion path and `advance-phase.ts`.

## Why

Phase designers believed a model's decision had no complete-outcome form, so quality calls went through failed units, gate-bound checker findings and per-item operator triage (serp-wireframing THIN_READ, stops-locks-trust.md:47). The form exists: `done` with a declared output that passes its domain check is `complete`, subject to current revisions and cleared obligations at close (unit-outcomes.ts, advance-phase.ts; log-facts contract "including a review with a negative judgment") (A,B). Nothing tells designers so.

## Done-criteria

1. parallel.md tells a phase designer (A,D): a unit whose model makes a choice reports `done` and writes its declared output; "nothing applies" is still a written output; the choice, reason and evidence weighed sit in an artifact the unit already writes, never only in log `findings`, and a model's choice never makes a unit `failed` or creates a gate finding or residue (A,C,D); review units keep reporting their findings as today (C); and a `done` unit never covers a real gate finding, which still refuses the close (C). Proof: model-choice form, the reviewing seat reads the passage as a phase designer would. No wording test.
2. In the phase-advance test harness (C), a fixture manifest phase closes through `advance-phase.ts --from <phase> --manifest <path>` with no residue acceptance recorded, where units report `done` with a declared output recording a choice and reason, including one `done` unit with non-empty `findings` in a dispatch with no failed unit, run through the completion path that opens leftover problems (D); the same fixture with one declared output missing is refused. Proof: an existing phase-advance case if the plan shows it covers all of this, else one new case in that harness.
3. The leaf report states whether a `done` unit with non-empty `findings` in a dispatch with no failed unit stops for an operator answer, from criterion 2's result, the completion and close code paths, and `.claude/workflow/orchestrator/residue-triage.md` (D), and the criterion 1 passage matches that answer (A,C).
