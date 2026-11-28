# Brief: unit-verdict-blocks

## What

A unit dispatch's completion verdict agrees with its unit outcomes (Tamdoma/tamdoma-framework#875):
- in `.claude/skills/_shared/scripts/unit-outcomes.ts`, every read of a declared output in `evaluateUnits` (the revision read, `domainCheck`'s empty-file read and the pinned page-unit reads of the unit path and evidence path) treats a path that is a directory as not delivered: the unit's `missing` names the path as a directory with "list its files", nothing is raised, and every other unit of the dispatch is recorded; `fileBytes` keeps raising every error other than ENOENT;
- in `.claude/hooks/posttool/skill-completion.ts`, an `evaluateAttempt` throw and every dispatched unit the log marks `done` whose returned outcome is not `complete` enter the completion's failure evidence ahead of the gate classes, without a hard break: the verdict is blocked with the units and their `missing` entries (or the thrown message) as evidence, `evaluateSkillCompletion` is not run, nothing is step-committed or progressed, and `gateExcused` cannot clear it;
- in `recordOutcomes`: re-evaluating the same `attempt_id` and `log_fingerprint` records a new attempt only when no stored attempt of that key is `complete` and the new disposition differs from the latest stored one; a unit an attempt of that key already completed is never re-recorded, so post-completion drift still voids it through `revisionsMatch`. An output delivered after a blocked verdict, with the log unchanged, therefore lands in the store;
- the separate `recordDispatchSkillFailure(..., 'unit-outcomes eval error: ...', true)` call is deleted.

`recheck-completion.ts`, `pretool-skill.ts` and `advance-phase.ts` are not changed.

## Why

A design repair log listed two font directories as outputs. `fileBytes` raised EISDIR with no path, no unit outcome was recorded, and the hook stamped `completion_outcome: passed` while writing `failure_evidence` beside it. Recheck refused "completion already passed", `advance-phase` refused the unsuperseded failed record, and log-collision blocked a re-dispatch. The only way out was editing the log and hand-copying the handoff under a new id. The same dead state follows any log-`done` unit whose output is missing or empty.

## Done-criteria

1. A unit dispatch whose DONE log lists a directory among a done unit's outputs completes blocked: the dispatch record reads `completion_outcome: blocked`, its failure evidence names the unit and the directory path, the outcome store holds that unit `unresolved` and every other dispatched unit with its own disposition, and no hard break is recorded for the dispatch. Proof: the completion hook's own test on a fixture dispatch, red first.
2. After that log is corrected to list the files, `recheck-completion.ts` for the same attempt prints `completed`, the unit reads `complete` and `advance-phase` closes the phase, and that recheck's step commit holds the outputs of every dispatched unit; on the uncorrected blocked record, a re-dispatch of the same handoff is admitted. Proof: the same test.
3. A dispatch whose DONE log marks a unit `done` while one of its declared outputs is missing completes blocked naming the unit and the missing path, with no step commit and no progression. Proof: the same test, red first.
4. A dispatch whose unit evaluation throws for another reason (a declared output path that runs through a regular file) completes blocked with the thrown message in its failure evidence and no hard break. Proof: the same test, red first.
5. A unit the log marks `failed` whose outputs list a directory is recorded `failed`, and the other units of the dispatch are recorded, with nothing raised. Proof: the evaluator's own test.
6. After the missing output of criterion 3 is delivered with the log unchanged, `recheck-completion.ts` for the same attempt prints `completed` and the outcome store reads that unit `complete`. Proof: the completion hook's own test, red first.
