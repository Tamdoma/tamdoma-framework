# Report scope B

Evidence-timing 1a/2a stays taken. No peer position files read.

## Q1 · Who owns #85?

- **Option A, recommended:** the anonymizer chart coordinates #85 through one shared completion owner, preferably an epic containing separate anonymizer and hook issues. This chart supplies the hook contracts beneath that same owner.
- **Option B:** this chart coordinates the same combined owner and takes responsibility for gathering the anonymizer contracts before handoff.

Recommend A because five of #85's items concern anonymizer correctness, including falsely successful output. Hook completion alone cannot close the report. Keep implementation responsibilities separate without splitting report completion.

**Pitfalls:** a chart is not itself a completion owner. A cross-link to an unrelated hook issue does not satisfy the rule. Every leaf beneath the shared epic must carry `Tamdoma/tamdoma-framework#85` in `sources`, including its hook leaves. Do not emit the hook leaf elsewhere and duplicate it later. Give #67 and #71 one owner each as well. Shared ownership does not require serial implementation when there is no actual dependency.

**Sources:** `INTAKE.md`, Scope and Source #85, identifies the distinct work. `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, Leaf files, requires exactly one issue/epic completion owner and the report identity on every descendant leaf. Its Handoff tree allows independent outcomes to run in parallel.

## Q2 · What action belongs here for `logs/dev/`?

- **Option A, recommended:** disposition it here as a consumer handoff correction owned by the operator. Use canonical `logs/development/`, record verification under #85's completion owner, and create no framework code leaf for this item.
- **Option B:** mark it off route for this chart and transfer the consumer correction explicitly to #85's completion owner.

Recommend A because the intake includes this item, while Carries now establishes that the producer is a consumer-side author and no origin skill or document supplies the bad path. That removes the basis for my earlier proposal to repair a framework producer. A recorded consumer correction resolves the report without changing a correct validator.

**Pitfalls:** do not add a `dev` alias, widen this into admission-validation work, or call the item fixed merely because the validator is correct. The operator must correct the actual handoff and verify its log write succeeds. If that cannot be done yet, record it as outstanding with that owner. This round neither authorizes nor performs consumer edits.

**Sources:** `forks/report-scope.md`, Question and Carries, establishes the producer and canonical category. `INTAKE.md`, Source #85, reports the rejected handoff. `shapes.md`, Leaf files and Preflight and validation, requires named ownership for human prerequisites and places issue-record changes outside code leaves.
