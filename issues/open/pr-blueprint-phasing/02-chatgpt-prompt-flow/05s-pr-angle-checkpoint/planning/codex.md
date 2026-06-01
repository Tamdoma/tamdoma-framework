# Position

The angle phase should be a hard checkpoint, not a soft note. A ChatGPT virality score helps rank ideas, but the framework should block research until the operator approves one subject and any constraints are written to `selected-angle.md` (`.claude/docs/framework-overview.md`).

# Recommended Direction

Make the ideation phase produce `angle-options.md` and the manual review phase produce `selected-angle.md`. The selected-angle artifact should include the exact operator wording when the approval includes a constraint like "different, non-crowded angle." This prevents downstream research from drifting back to a generic version of the idea.

The browser worker should poll for completion and should never use a stop action during active ChatGPT thinking. If the response appears interrupted, the workflow should prompt ChatGPT to resume and keep watching.

# Risks

- If the workflow saves only the option letter, downstream phases will miss the operator's qualitative constraint.
- If "more ideas" is not supported, the operator will have to restart the workflow.
- If the browser automation treats slow thinking as failure, it can repeat the prior accidental stop problem.

# Simpler Alternative

Let ChatGPT pick the best idea itself and continue. I reject this because the operator explicitly wants the checkpoint and because editorial judgment is the campaign's highest-leverage decision.

# Checklist

- [ ] Save `angle-options.md`.
- [ ] Save `selected-angle.md`.
- [ ] Include virality, crowding risk, data needs, and client fit.
- [ ] Require operator approval before research.
- [ ] Preserve no-stop invariant.

## Detailed Planning Notes

This phase is where the workflow should let human editorial judgment lead. ChatGPT can score virality, but the operator decides whether the story is worth pursuing. The Good Gene run demonstrated that the best option was not merely "option C"; it was "option C, but from a different, less crowded angle." That nuance must be captured as data, not left in chat memory.

The `angle-options.md` artifact should be richer than a ranked list. For each idea, it should include the proposed headline/subject, virality score, why-now hook, client fit, likely journalist category, data requirements, estimated difficulty, crowding risk, and why the angle is not a generic retread. A "high virality" idea that requires unavailable data should not outrank a slightly less flashy idea with accessible sources and a sharper client fit.

The `selected-angle.md` artifact is the blocking contract. It should record the approved idea, the exact operator constraint, rejected directions, and any required tone or subject boundary. That artifact should become the controlling input for research. If later research discovers the angle is weak, the research QA phase can block or request revision, but the writing phases should not drift into a different story on their own.

The "more ideas" branch should be first-class. The operator may reject all three, and the blueprint should ask ChatGPT for another set without losing the run. This is not a failure; it is part of editorial selection. The browser log should record that the operator requested more ideas and why, if the reason is given.

The browser behavior is safety-critical. The workflow should poll for completion and never use `stop` during active thinking. If ChatGPT stops prematurely or the UI appears idle with incomplete output, the correct action is to prompt it to resume and continue watching. The operator explicitly corrected this behavior, so it should be part of the phase contract rather than an informal reminder.

This issue should come after prompt intake because it depends on a filled prompt and browser preflight, but before any research/calculation work. It is the first meaningful operator checkpoint in the blueprint.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
