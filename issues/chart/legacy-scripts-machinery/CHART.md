# Chart: legacy-scripts-machinery

## Destination
`issues/.scripts` is gone, no root script, hook test, doc index line or legacy config points at the old issue lifecycle, `framework:verify:core` and `quality:maintainer` still run green, and any job the old scripts still performed (index drift audit, quality maintainer) is either done by akrogon or removed on purpose.

## Decisions So Far
None. Operator lock carried from ../legacy-lifecycle-residue/decisions/disposition.md: everything moves to akrogon, nothing old is kept. Keep-in-place is foreclosed.

## Open Decisions
None yet. Drain pending.

## Not Yet Specified
- Which `.scripts` jobs akrogon already covers and which must be re-homed or dropped (index drift audit, quality maintainer, merge docs classification).
- Grouping into issues and leaves. Territory only.

## Out Of Scope
- Nothing ruled out yet.
