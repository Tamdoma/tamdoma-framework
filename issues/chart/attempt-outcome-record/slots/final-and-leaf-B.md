# Seat B

Part 1:
- `recheck-completion.ts` `stillWaiting` must supply phase freshness to `attemptEvidenceClear`: `residue-triage.ts` `residueDisposition` otherwise treats an acceptance from an earlier phase entry as current. Replace 3a's `and stillWaiting` with `and stillWaiting, using readResidueFreshness() so an acceptance from a different current phase entry remains void`.
- `residue-triage.ts` `attemptEvidenceClear` has no `completed_at` input, while `candidateClear` supplies the completion guard. Replace 1a's `a finished attempt with stored evidence` with `an attempt with stored evidence; callers requiring a finished attempt must separately require completed_at`.

Part 2:
- Brief criterion 4 contradicts preserved accepted-residue behavior in `attemptEvidenceClear`: a blocked attempt with attributed, accepted-current non-hard-break evidence may be clear. Replace `an attempt whose outcome is blocked` with `a blocked attempt without evidence or with unaccepted evidence`.
- Brief criterion 3 cannot prove the rechecked attempt itself is removed from `stillWaiting`: `recheck-completion.ts` `stillWaiting` excludes `exceptKey`. Replace `and recheck-completion no longer lists it as waiting` with `and a later recheck of another dispatch in the phase does not list that passed attempt as waiting`.
- Design owned surfaces omit the freshness source needed for correct `stillWaiting`; replace its recheck entry with `.claude/hooks/scripts/recheck-completion.ts (stillWaiting, passing current phase freshness to the shared verdict)`.
