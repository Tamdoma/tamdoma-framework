# Human gate approval owner

## Question

Q1. How does network-human-gate refuse a generic approve or skip and send the operator to /admin-satellite-approve (#515)?

### Carries

- Purchase already refuses without approval and caps; the harm is the consumed gate.

## Findings

See ../slots/map-merged.md Forks: gate-owner.

## Taken

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: a blueprint phase field naming the skill that owns approval, set on satellite-network-v2 network-human-gate as admin-satellite-approve. handleCheckpoint checks it before resolveCheckpointGate (userprompt-controls.ts:162), and the skip path checks it at :237. A generic approve or skip on such a phase leaves the gate armed and tells the operator to run the owning skill. Other replies and phases are unchanged.

Reason: the check must sit before the gate is consumed (C). A phase field keeps the generic hook free of satellite names, and the blueprint already declares phase facts (skill, actor, checkpoint).

Rejected: hard-coding the blueprint and phase in the hook (C's fallback), which breaks silently on rename. Enforcing at resolution or later (too late, resolve-gate.ts:191).

Standing dissent: none on placement. B asks that aliases and override callers be covered too: any path through handleCheckpoint and the skip path is covered.

Correction 2026-11-01 after the focused check (slots/final-check-B.md, slots/final-check-C.md), A's pick under autopilot:
- Field path: ParsedPhase gains the optional field approval_skill (phase-actor.ts:47-61,315-316). Arming the checkpoint gate copies it onto the gate record (hook-state-checkpoint.ts:237-247). handleCheckpoint and the skip path read it from that record (userprompt-controls.ts:141,162,237). A gate armed before this change has no field and behaves as today (C).

Correction 2026-11-01 after leaf review (slots/leaf-review-B.md, slots/leaf-review-C.md), A's pick under autopilot: the transient skip target built by transientSkipTarget (hook-state-checkpoint.ts:266-288), which CHECKPOINT OVERRIDE: SKIP uses on an unrun phase (userprompt-controls.ts:224), also carries approval_skill and gets the same refusal (B, C).
