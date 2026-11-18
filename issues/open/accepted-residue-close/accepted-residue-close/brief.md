# Brief: accepted-residue-close

## What

Skill completion excuses a `LOG_RESIDUE` veto only when every residue obligation of that attempt is accepted and current, so `recheck-completion.ts --step <phase>` then runs the gates the veto skipped, shared promotion and the step commit. `record-residue-acceptance.ts` prints that exact recheck command. The `advance-phase.ts` header, `residue-triage.md` and `invoke-contract.md` describe the same close.

## Why

Seed #680. After an operator accepts a coverage residue, recheck still exits `LOG_RESIDUE` because completion excuses only accepted gate findings and skips gates whenever the log vetoes, so the phase cannot close through the walk. The bare `advance-phase.ts --from` close skips route-bound gates and promotion, and the runbooks and header disagree about it.

## Done-criteria

1. On an ordinary phase (no checkpoint, not parallel or repair) with shared outputs and step commits, whose PARTIAL log lists residue that is all accepted and current for that attempt, the recheck command in acceptance's JSON output runs the route's skipped gates, promotes the shared output, commits the step and advances the walk, and the original PARTIAL log is unchanged (#680). (B)
2. The same recheck still blocks when any residue obligation is not accepted, when the acceptance belongs to another attempt or is stale, when the result is failed, or when a required artifact is missing.
3. A gate that fails during that recheck blocks the close even though the residue is accepted.
4. The `advance-phase.ts` header, `residue-triage.md` and `invoke-contract.md` name the recheck command as the close after acceptance and state that bare `--from` runs no route-bound gates and no promotion.
