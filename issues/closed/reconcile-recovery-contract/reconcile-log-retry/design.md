# Design: reconcile-log-retry

## Binding decisions, verbatim

### How does a reconciliation run that applied nothing leave the merge range retryable?
Operator 2026-09-12: "4a". A run that applied no mutations writes its log under a distinct identity suffix so the range's mutation slot stays free; a run that applied mutations stays write-once; nothing is overwritten. Reason: the audit record is kept and the retry the instruction asks for becomes legal. Foreclosed: documenting a manual move-aside.

### What makes a workspace live for reconciliation, and where is that defined?
Operator 2026-09-12: "3a". Liveness is defined once in `classifyLiveness`: live when `active_agent` is set or `workflow_state` is one of `phase_active`, `phase_review`, `blocked`. Root selection and the pending-handoff directory probe are removed from the disjunction. `awaiting_operator_resume` is not live and reconciliation repairs a parked workspace. SKILL.md and the hard-block instruction cite the definition, and the diagnostic names the blocking field and value. Reason: parked is a resting posture; `blocked` names unresolved in-flight work. Foreclosed: `blocked` repairable; handoff disposition via the spawn ledger (deleted by skill-lane-rebuild).

### Two standalone issues or one epic?
Operator 2026-09-12: "5a". Two standalone issues side by side, no epic: `fetchmerge-lockfile-recovery` (one leaf) and `reconcile-recovery-contract` (two leaves, log guard blocked by liveness). Reason: different skills, no shared file. Foreclosed: epic.

Excluded: the liveness code change is owned by `liveness-two-fields`, which this leaf depends on; this leaf only exercises it in the end-to-end fixture. The lockfile decisions belong to `fetchmerge-lockfile-recovery`.

### Standing creation-locked design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: the chunk terminology above refers to this leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned surfaces:
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`: `logIdentity` (:364), `findRangeCollision` (:369-375), the two halt sites (:549, :626), and the log write. The identity gains a suffix chosen by the implementer for runs whose applied-mutation count is zero; the mutation identity is unchanged. The legacy migration matcher must reject the suffixed form.
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`: fixtures named in the brief.
- `.claude/skills/admin-apply-framework-update/SKILL.md`: one sentence stating that blocked and clean runs log under the no-mutation identity and that a re-run of the range is expected after parking.

Verification command: `bun run test:apply-framework-update-reconcile`.

Exclusions: no overwrite, move-aside or delete of existing logs. No change to liveness beyond consuming the result of `liveness-two-fields`.

Dependencies: `liveness-two-fields` (the end-to-end fixture needs a parked workspace to be repairable).
