# Design: recording-consumers

## Binding decisions, verbatim

### disk-stock 1a (forks/disk-stock.md, Taken 2026-10-10)
Operator: "1a | 2a | 3a |".
- 1a: every capture, record and run-*-proof script builds its consumer through the one builder (composition-spine capture.ts switches from rsync), the archive excludes issues/, and the lane's consumer is deleted in finally while holding its flock. Fixed lane paths stay, so trust holds. Crash sweep acquires and holds the lane flock before removal. Done-criterion: each multi-stage driver's later stage runs from a removed consumer.

### Exclusions
- disk-stock 2a (sparse worktrees without issues/) belongs to akrogon worktree-store.
- disk-stock 3a (one root .temp sweep, including proof-34b-a-consumer and the four hand notes) is operator step S4, after this leaf merges.
- Moving consumers to a new path is foreclosed: trust is path-keyed and the builder never writes ~/.claude.json, so a new path needs a new operator trust approval per lane.
- Check-run scratch (outputs Taken) belongs to check-scratch.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Chain triggers: recordings are the chain's saved outputs. This leaf changes how the consumer is built, not the prompt, model, settings or output shape, so no re-recording is required. If a driver's output changes because the consumer content changed (issues/ removed), that driver runs one real capture and re-records, naming the property proved.
- A live-run criterion runs side by side: each lane is its own consumer path and flock, so drivers on different lanes run in parallel. Two drivers on one lane serialize on that lane's flock, which is the named shared resource.
- Cheapest sufficient test: criteria 1, 2 and 4 are proven by the builder's own tests with a scratch consumer root passed as `consumerRoot` and a scratch claude.json for trust. Criterion 3 is proven by a driver test over input-path resolution with a hand-written stage output and no session (no merge requires a live model run) (C). Criteria 6 and 7 use the builder's own tests with a forced install failure and a planted leftover under a free and a held flock (B).

## Leaf architecture
Owned surfaces:
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`: `git archive HEAD ':!issues'`, a disposer that removes the consumer while the lane flock is held, and a crash-sweep function that acquires the lane flock (non-blocking) before removing a leftover consumer.
- Every driver that builds or writes a proof-34b consumer: the capture and record scripts under `.claude/hooks/tests/fixtures/{composition-spine,csp-spine,declared-surfaces,finished-site-review,gate-route-binding,image-slot-assignment,motion-probe-judgment,schema-spine,video-intake,writer-proof}/scripts/` and the drivers in `.claude/workflow/scripts/` (`record-composition-spine.ts`, `run-*-proof.ts`, `run-context-acceptance.ts`, `run-shape-inline-trace.ts`, `run-variant-count-proofs.ts`, `check-variant-count-proofs.ts` as far as it builds a consumer). Tests that only match the proof-34b path as text (finished-site-review.test.ts, schema-spine.test.ts, operator-dispositions.test.ts, check-context-acceptance.test.ts) are not changed unless their fixture path changes.
- composition-spine `capture.ts`: replace syncConsumer's rsync with the builder, keeping the lane path, stage chaining through the recording dir (:208-229) and its lane scratch handling.
- Builder: removes partial construction under the held lane lock before rethrowing (B). Exports `sweepAbandonedLanes(parent)`: for each lane, `flock -n` style non-blocking lock; when acquired, empties the lane and releases; called at builder start and from `.claude/hooks/scripts/run-with-root-state-guard.ts` on every run (B).
Interfaces: builder returns the consumer root, env and a disposer. Drivers call the disposer in finally after writing evidence outside the consumer.
