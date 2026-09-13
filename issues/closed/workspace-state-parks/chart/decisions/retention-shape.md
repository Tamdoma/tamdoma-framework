# How is the resume-state artifact kept bounded across parks?

## Question
Archival sidecar `resume-state-archive.md` with digests pinned in the live artifact, live artifact holding only open items and boundary-touching decisions, migration from 1.2.0, and which rule retires an entry (supersession, closure, or park count)?

### Carries
- Report constraint: relocate history, never drop or summarize it. No change to dispatch-gating semantics.

## Findings
See ../slots/map-merged.md F5.
- (both) Sidecar preserves the anti-laundering invariant; the read path already only touches the live artifact. Delta chain rewrites the predicates; register scoping leaves `decisions_register` unbounded.
- (B) The retirement rule must be decided before the sidecar format.
- (A) Predicates must never read the archive. "Park wall-clock roughly flat" is not checkable in a leaf; use an artifact-size bound on a fixture.

## Resolution
Operator 2026-09-12: "3a". Archival sidecar `resume-state-archive.md` next to the live artifact, digest pinned in the live artifact, entries retire on supersession or closure, never by age or park count; live artifact keeps open items, unsuperseded verdicts and authorizations, and boundary-touching decisions; migration from 1.2.0 artifacts; predicates never read the archive. Reason: nothing still active is ever archived. Foreclosed: retire after N parks; delta chain; register scoping alone.
