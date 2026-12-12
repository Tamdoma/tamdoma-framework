# Design amendment merged into design.md after planning is dropped unless the plan is re-updated

## Case

gate-repairs check.review slot A, 2026-09-26. The design gained an approved
"Envelope boundary" section after planning (from satellite-network-simplify B
check): `repairs-envelope.ts` `parseRepairsEnvelope`, required-C3-field
validation, byte-identical passthrough of extra keys, and explicit removal of
the non-array `repairs` -> `[]` coercion in `batch-lane.ts`. The brief's
done-criterion 10 also requires it. The plan (`debate: no`, direct synthesis)
never named the module, so the implementation skipped it entirely: no
`repairs-envelope.ts`, the coercion remained at `batch-lane.ts` (which reads
`repairs: []` as acceptance), and none of the criterion-10 tests exist.

## Evidence

`issues/open/batch-and-bash-lane/gate-repairs/design.md` "Envelope boundary"
(approved, operator "Approved"); `brief.md` done-criterion 10; `plan.md` has no
checklist item for the module; worktree `batch-lane.ts` `Array.isArray(envelope.repairs) ? envelope.repairs : []` unchanged from base.

## Learning

When a design gains an approved amendment after the plan is written, the plan's
checklist must be re-checked against the design sections before implementation
starts, or the amended work silently falls out of scope. For reviewers: diff
design section dates/topics against plan coverage; a plan predating an approved
design boundary is a reliable place to look for missing work.

Report: https://github.com/Tamdoma/akrogon/issues/183

Transferred 2026-12-12 to /home/ivan/.akrogon/releases/7959d93afcc4827774a0f64c76de12c897bef8d0/skills/check-issue/SKILL.md § check.review "Start from `brief.md`, `design.md` and the `base..HEAD` diff." at release 7959d93afcc4827774a0f64c76de12c897bef8d0, approved by Ivan Juras
