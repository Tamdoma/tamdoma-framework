# review-outcome: A view (HEAD 09f8b8047, read 2026-10-06)

Evidence
- Two retry filters always re-emit review_only units: batch-size-fit.ts:89-93 (createBatchItems) and write-satellite-content/scripts/prepare-briefs.ts:711-713. Same rule duplicated.
- sync marks a unit complete from file existence (batch-lane.ts:482-505). Close coverage is file existence too (advance-phase.ts:185-205). A review unit's file exists before the review, so neither can tell reviewed from not reviewed.
- review_only covers two meanings:
  M-a review a script- or earlier-produced artifact (dev-extract-batch SKILL.md:55 representative unit, log `reviewed <unit_id>: PASS | CORRECTED | FAIL <reason>`; write-satellite-content refresh prepare-briefs.ts:293).
  M-b re-judge a prior review and overwrite it (prepare-rendered-review.ts:158, rendered-satellite-review.md:135, test-rendered-satellite-batch SKILL.md:54).
  In both, the output path holds a file before the work starts.
- Close-rule Taken already requires a per-unit complete outcome from the shared evaluator, bound to the artifact revision.

Options
- 1a (recommended) A review unit is done when the shared evaluator records a complete per-unit outcome for it, bound to the reviewed artifact revision and review inputs. Every retry builder (both filters, merged into one helper) emits units with no current complete outcome, review or not. File existence decides only for create units' missing outputs, never for done-ness. A review that ran and found problems is a complete review whose findings go to triage (accepted-residue); a review that did not run or did not report is unresolved.
- 1b Stopsol: emit review units only in round 1, later only if the file is missing. Cost: a review that failed or never reported in round 1 is never retried, and close still counts it done from file existence.
- 1c Per-unit review receipt file written by the worker. Cost: a second evidence channel beside the evaluator; a receipt file is still a file a worker or orchestrator can leave behind.

Pitfalls
- A changed artifact after a PASS voids the outcome and the review reruns.
- Review verdict "fail" (content judgment, M-b) is not the same as review not done.
- Excluded units (selection retirement) are not emitted and are never recorded as reviewed.
