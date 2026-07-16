# Seeded Issue

## User Intent Snapshot

The `orchestrator-write` guard exists to stop the orchestrator (main instance) from writing skill-owned artifact paths — its own header says workspace deliverables/logs are "paths that should only be written by Task subagents (skill outputs)". Spawned producer workers are the intended writers and expect the `Write`/`Edit` tools to work on their own deliverable paths.

## Observed Symptom

Since the `mandated-artifact-lanes` framework update (2026-07-15), the guard blocks the `Write` tool on workspace deliverable and log paths for ALL callers — including the spawned producer workers it names as the intended writers. Both the tamdoma diffusion-curve phase (2026-07-16) and the subsequent curve re-issue amendment had to land every markdown artifact through the framework connector lane (bun process writes, the same lane the runner/scorer use) instead of the Write tool. Pre-update the guard never actually fired on hook stdin due to a `tool_name`/`toolName` field mismatch, which is why the 2026-07-07 run could write parts directly — the update fixed the plumbing and exposed the identity-blindness.

## Expected Behavior

The guard distinguishes caller identity: the orchestrator is blocked from skill output paths; a spawned worker executing a validated handoff is allowed to write its own `outputs.deliverable_path`/`log_path` (and staging beneath its run path) with the normal file tools.

## Violated Intent

The hook enforces the opposite of its documented ownership model for the worker half: the party that owns the write lane is blocked from it, and the sanctioned workaround (spawning bun processes to write markdown) bypasses the very hook layer that is supposed to observe artifact writes.

## Why This Is Systemic

- Every producer skill in every consumer repo hits this on its next artifact write; each worker independently rediscovers the connector-lane workaround.
- Process-level writes are invisible to PreToolUse enforcement, so the guard's fix pushes exactly the writes it wants to govern outside its own observability.
- The related log-path divergence (registry category segments `logs/administration/...` vs legacy prefix segments `logs/admin/...`) was registered as open item 16 of the strategy workspace's 2026-07-16 resume state and shares the same root: path policy evaluated without caller/lane context.

## Broken Systemic Contract

`validate-orchestrator-work.ts` (and the PreToolUse wiring that invokes it) evaluates only the target path, not the caller identity (orchestrator vs spawned worker with a validated handoff naming that path in `outputs`). Repair: thread caller identity (or the active handoff's declared output paths) into the guard so declared worker outputs are writable through the normal tool lane, and keep the orchestrator block intact.

## Scope Of The Problem

- `.claude/hooks/validation/validate-orchestrator-work.ts` and its PreToolUse invocation for Write/Edit.
- Worker-side evidence: lane notes in `.spec/workspaces/strategy/logs/test/test-audit-journey-strategy/2026-07-16-diffusion-curve.md` and `2026-07-16-curve-reissue-amendment.md`.
- Until repaired, every producer worker must use process-lane writes for markdown artifacts, which framework docs do not currently instruct.
