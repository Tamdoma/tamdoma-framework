# Late failure supersession

## Question

Q2. When a failed record's units are all proven complete at the current revision by a later clean run, does that run supersede the failure even if the failed record closed after the run opened, and by which identity are records matched?

### Carries

- #314 expected behavior: "A failed record left over from a run whose units a later clean round completed does not block phase close forever."
- [slot-identity](slot-identity.md) Taken: worker identity is the handoff's `skill`.

## Findings

- better-than-training · `.claude/workflow/scripts/advance-phase.ts` `recordSuperseded` requires `other.record.opened_at > entry.record.completed_at` and `other.record.skill === entry.record.skill`; introduced by a05b6973a (2026-10-17) "one same-skill failure path". Callers: `unitsProvenComplete` and the gate, manifest and triage paths.
- For slot dispatches `record.skill` is the invoked slot name, so a rerun through a different slot never matches.
- `unitsProvenComplete` already requires every unit `complete` at the current revision through `unitOutcomes()` before supersession is consulted.

## Taken

A's pick (autopilot, 2026-10-21): 2a. On the units path, a failed record is superseded by a clean completion of the same worker (matched by `handoff.skill`, same blueprint and phase) opened after the failed record opened, when every unit of the failed record is proven complete at the current revision. Gate records with no units keep the opened-after-closed rule. Reason: the current-revision unit proof is the property the closed-after rule protected; a late stale write breaks that proof and keeps the block. Rejected: 2b leave and use manual acceptance (hand step every time). No consultant dissent (consultants dropped).
