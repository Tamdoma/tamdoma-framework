# Map A: outcome-dir-output

Read 2026-11-24 at 5351fc6f3f.

## Root cause

Two defects, one stuck state.

1. A directory in `units[].outputs` throws. `fileBytes` (`.claude/skills/_shared/scripts/unit-outcomes.ts`, `fileBytes`) maps only `ENOENT` to `null`. `readFileSync` on a directory throws `EISDIR`, and the message carries no path (observed with Bun 1.4.5: `"EISDIR: illegal operation on a directory, read"`, `e.path` undefined). The read happens in `evaluateUnits` through `domainCheck` and `artifactRevisionFor`, outside the log-read `try`, so it escapes `evaluateAttempt` and nothing is recorded for any unit of that dispatch.

2. The evaluator error is written but no verdict reads it. `skill-completion.ts` catches it and calls `recordDispatchSkillFailure(dispatch, 'unit-outcomes eval error: ...', true)`, which sets `failure_evidence` on the dispatch record (`hook-state-tracking.ts`, `recordDispatchFailure`). The verdict chain below builds its own `failureEvidence` from delivery, skill failure, log failure, signal and gates only. The eval error is not among them, so the verdict is `passed` and `finalizeDispatch` writes `completion_outcome: passed`. The record now holds two outcome facts that disagree. `recheck-completion.ts` `eligibility` reads `completion_outcome === 'passed'` and refuses. `advance-phase.ts` reads `failure_evidence !== undefined` and refuses `failed record ... is not superseded`. `pretool-skill.ts` log-collision lets a re-dispatch through only when `completion_outcome === 'blocked'`, so the same handoff cannot rerun either. Every exit is closed.

The pattern to copy already sits in the same file: `supersedeReviewedPages` ("Any error blocks the pass instead of hiding behind it") records the failure and returns `blockedResult(..., 'SKILL_FAILURE', ...)`.

Contributing: the design skill's log section (`design-satellite-homepage/subroutines/units/site-design.md` and `repairs/site-design-repair.md`, `## Log`) already says "Never list the package directory" and "List every file". The worker listed `fonts/<family>` directories anyway. Prose alone did not hold.

## Forks

F1. What happens to a directory listed as an output?
- a (pick) The evaluator treats a non-file output as not delivered: the unit records `unresolved` with the path under `missing` and a finding naming it ("is a directory; list its files"). One home: the evaluator already owns "declared artifact is missing". Cost: none beyond the case. Invites nothing.
- b Expand the directory into its files and hash them. Accepts what the prose forbids, and a later stray file in the folder changes the revision. Rejected: more code, hides the worker error.
- c Reject at log parse (`log-facts.ts` `parseLogFacts`). The parser is text-only today; adding filesystem reads there gives it a second job. Rejected.

F2. What does the completion say when unit evaluation throws or a dispatched unit is not complete?
- a (pick) An evaluator throw blocks the completion with its message (and the path) as evidence, like `supersedeReviewedPages`. The record then reads `blocked` everywhere, so re-dispatch passes log-collision and recheck is eligible. Removes the class "passed with failure_evidence" for this writer.
- b Make `finalizeDispatchRecord` derive `blocked` whenever the record already carries `failure_evidence`. Removes the class for every writer, but changes who decides the verdict for paths that set evidence on purpose before a pass (needs an audit of every `recordDispatchFailure` caller).
- c Teach recheck to read `failure_evidence` too. Keeps two homes. Rejected.

F3. Should a `passed` verdict also require every dispatched unit to read `complete` in the outcome store? Today an `unresolved` unit (missing file, F1a's directory) with a clean log may still pass, and then advance-phase refuses coverage while recheck and re-dispatch are closed, the same trap by a second road. Pick: yes, the store is the one home for unit status, and the verdict reads it (`PROGRESSION_BLOCKED`-style blocked result naming the units and their findings). Open for B and C: whether a gate already covers this for design dispatches.

## Practitioner questions

- Does the recheck replay then succeed after the worker fixes the log, or must the dispatch rerun? (Blocked records fall through log-collision; the retry supersedes.)
- Which other evaluator reads can throw besides EISDIR (`EACCES`, `ELOOP`)? F1a should map every non-file errno, not only EISDIR.
- What do the many `failure_evidence` readers in `advance-phase.ts` do with a blocked record after a later clean retry? (They already handle superseded blocked records.)

## Pitfalls

- An error message with no path: the worker cannot fix it. Removed by F1a naming the path in the finding.
- Fixing only EISDIR leaves the "passed with failure_evidence" state for the next evaluator throw. Removed by F2a.
- Adding a recheck special case for this record: a second home. Removed by choosing F2a over F2c.
- A test per errno: signpost 5a. One done-criterion proof per outcome.

## Earlier decisions touched

- `learnings/LESSONS.md` 2026-10-18 lines (outcome store idempotent per attempt_id; DONE log blocks re-dispatch): the blocked verdict is the existing escape; not contradicted.
- #413 (closed, charted in `issues/chart/satellite-design-lane` / `satellite-generated-design`): missing output, different mechanism.
- Open leaf `issues/open/lost-stop-hook/close-lost-stop` changes `recheck-completion.ts` replay routes, not `eligibility` or `skill-completion.ts`. Landing contact only, no blocked-by.

## Free observations to prove before handoff

1. A unit dispatch fixture whose log lists a directory: today `evaluateAttempt` throws EISDIR (reproduces the report).
2. The same fixture through the completion hook today yields `completion_outcome: passed` plus `failure_evidence` on one record (the two-homes state).
3. A record with `completion_outcome: blocked` and a DONE log passes `pretool-skill.ts` log-collision and is eligible in `recheck-completion.ts` (existing tests may already show it).
