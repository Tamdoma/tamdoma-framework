# Closed writer list drift

## Case

walk-rewind review A Nit 1 on head `9a8139477f` identified a pre-existing
omission in `.claude/workflow/orchestrator/parallel.md`. The leaf added
`rewind-phase.ts` to a list saying the tuple moves "only through" the listed
scripts, while that list still omitted `reconcile-phase.ts`.

## Evidence

The authoritative leaf review is
`issues/open/walk-rewind/walk-rewind/review-A.md`, Nit 1. The invoke contract
and `.claude/hooks/validation/validate-progression-tuple.ts` both name
`reconcile-phase.ts`. No observed run was misdirected by the omission.
The guard's diagnostic and invoke contract provide the correct list, so the
Nit remains deferred. Evidence of an agent being misdirected would promote
it to a Fix.

## Learning

When editing a closed list of permitted operations, compare its full set
with the owning contract rather than checking only the new entry. This is
a documentation judgment, not a fixed-pattern check or a gate refusing valid
work. No seed is filed. The related derived-list-duplication lesson concerns
inlining a computed set beside its cited source, a different mechanism.
