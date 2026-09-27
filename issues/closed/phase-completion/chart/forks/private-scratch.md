# Private scratch

## Question

### Q25 · Should the framework give every forked dispatch its own scratch subdirectory through injected context, or treat scratch isolation as harness-owned and only document it?

### Carries
- #51 seed: two forks of arch-discover-page-schema shared one scratchpad and one overwrote the other's file.
- learnings/history/2026-09-18-fork-concurrency.md: slots are distinct names.

## Findings
- (B) The framework can inject a per-dispatch scratch subdirectory through inject-context.ts:213. Distinct slot names do not isolate scratch (hooks/tests/fixtures/window-caller-identity/main-interactive.json:5, worker-interactive.json:5).
- (A, map round) The host assigns the scratchpad, so the framework can only steer paths. A moved toward B: one injected path removes the class for framework-driven writes.
- (F) Check whether distinct-name slot workers share scratch (lane-fable.md L3).
- Round 1 (A, B, F, B rebuttal D1-D6): slots/round1-merged.md.

## Taken
Operator 2026-09-26: "25a". At dispatch the framework allocates a scratch directory keyed by the dispatch identity (session_id plus tool_use_id), stores it on the dispatch record and delivers it to every supported fork. A fork's Write or Edit into the shared session scratchpad or another dispatch's directory is blocked. Bash writes are not covered, and the guarantee says so.
Reason: #51 shows forks do not coordinate, so steering alone leaves the class (A, B, F). Foreclosed: path-only injection (25b) and documentation only. The leaf measures on the installed host that the path reaches the fork before its first write.

Amended 2026-09-26 by Q28 "All a" (leaf-shape.md): the directory is keyed by agent_id under the session scratchpad and delivered by the block message. It is not stored on the dispatch record. The guarantee covers forks in the same session.
