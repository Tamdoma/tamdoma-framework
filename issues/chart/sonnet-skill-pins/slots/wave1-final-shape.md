# Proposed Taken: batch-pool and skill-table (writing and design)

Operator 2026-09-29, verbatim, in order:
1. "Why don't we just simply use Sonnet 5.5 with things that are easy, like writing and design first?"
2. "We can use Sonnet 5 medium for writing website copy and designing, except for doing mockups. Even batches is good. How about that?"
3. "1a | 2a | 3a | 4a" answering: 1 Sonnet 5.5 (not Sonnet 5), 2 landing copy is not "website copy" and stays Opus high, 3 each skill still passes its paired check (D2, D5) before switching, 4 up to 5 per slot group with no extra cap.

## batch-pool Taken
- P1 (message 2 "Even batches is good", message 3 answer 4a): a batch worker moves alone through static slot groups, one group per exact `(model, effort)` pair. `meta-batch-slot-1..5` stay Opus 5.5/medium. A new group continues the numbering (Sonnet 5.5/medium = 6-10, Sonnet 5.5/high = 11-15) and is generated only when a worker's paired record passes at that pair. The pool configuration lists each group's pair and slot numbers, and `make-batch-slots.sh` generates from it (D1). A worker dispatches only to the lowest free slot of its own group. A full group waits, and a missing group is a configuration error with no fallback. contracts-verify replaces the all-to-all rule with "each batch worker has a group with its exact pair" and "each slot matches its group's pair". The runtime guard (`effort-guard.ts:99`) keeps exact worker/slot equality. Up to 5 active forks per group, no aggregate cap. Reopens X1-A for exact-pair groups only. Foreclosed: all batch workers stay Opus, whole pool moves only when all 12 pass, hard total cap of 5 per session, splitting the existing 5 slots.

## skill-table Taken, writing and design
- T1 Sonnet 5.5 at `medium` is the first trial pin for website copy writing: `write-content`, `write-batch`, `write-satellite-batch`, `write-satellite-content`, `write-draft-pitch-copy`, `cast-draft-changelog`.
- T2 Sonnet 5.5 at `medium` is the first trial pin for design work other than mockups: `design-create-design-system`, `design-create-components`, `design-create-compositions`, `design-compose-batch`, `design-shape-extraction-batch`, `design-bootstrap-image-slots`.
- T3 Each T1 and T2 skill switches only after its paired record passes under D2-D5. A skill that fails at medium is tried at high. A skill that also fails at high keeps its current Opus pin.
- T4 Stay on Opus 5.5 at current effort: `design-create-mockup` and `design-variant-batch` (mockups, operator exclusion), `write-draft-landing-copy` (Opus high, answer 2a).
- T5 Outside this answer and still open in skill-table: every other skill (script-backed commands, extraction, code, audits, lifecycle actions, architecture, `write-network-link-plan`, `write-satellite-publish-cadence`, `arch-template-build-batch`, `test-audit-design-impeccable`).
