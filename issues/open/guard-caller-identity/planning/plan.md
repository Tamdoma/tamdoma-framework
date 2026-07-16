# Planning Brief

Imported seed: `issues/open/identity-blind-artifact-write-guard.md`

## User Intent Snapshot

- Requested change: Make the `orchestrator-write` guard identity-aware so spawned producer workers can write their own declared deliverable/log paths with the normal `Write`/`Edit` tools, while the orchestrator stays blocked from skill output paths.
- Outcome sought: Workers executing a validated handoff write `outputs.deliverable_path`/`log_path` (and staging beneath their run path) through the hook-observed tool lane instead of the process-write workaround.
- Why this matters now: Since the `mandated-artifact-lanes` update (2026-07-15), every producer worker in every consumer repo hits the block on its next artifact write and independently rediscovers the connector-lane workaround, which bypasses PreToolUse observability entirely.
- Constraints and exclusions: The orchestrator block on skill output paths must remain intact. No weakening of the guard for the orchestrator half. The accepted mechanism posture is a declared-handoff-path allowlist with a dispatch-to-completion window recorded in hook state — operator-accepted with the known caveat that the window is path-scoped, not true caller identity.
- Decision trigger: Two consecutive real runs (diffusion-curve phase 2026-07-16 and the curve re-issue amendment) had to land every markdown artifact through bun process writes.

## Observed Symptom

Since the `mandated-artifact-lanes` framework update (2026-07-15), the guard blocks the `Write` tool on workspace deliverable and log paths for ALL callers — including the spawned producer workers its own header names as the intended writers. Pre-update the guard never actually fired on hook stdin due to a `tool_name`/`toolName` field mismatch; the update fixed the plumbing and exposed the identity-blindness.

## Expected Behavior

The guard distinguishes caller identity: the orchestrator is blocked from skill output paths; a spawned worker executing a validated handoff is allowed to write its own `outputs.deliverable_path`/`log_path` (and staging beneath its run path) with the normal file tools.

## Violated Intent

The hook enforces the opposite of its documented ownership model for the worker half: the party that owns the write lane is blocked from it, and the sanctioned workaround (spawning bun processes to write markdown) bypasses the very hook layer that is supposed to observe artifact writes.

## Broken Systemic Contract

`validate-orchestrator-work.ts` (and the PreToolUse wiring in `.claude/hooks/index.ts` that invokes it) evaluates only the target path, not the caller identity (orchestrator vs spawned worker with a validated handoff naming that path in `outputs`). Repair: thread caller identity (or the active handoff's declared output paths) into the guard so declared worker outputs are writable through the normal tool lane, and keep the orchestrator block intact.

## Scope

- `.claude/hooks/validation/validate-orchestrator-work.ts` — the identity-blind classification (`decideSkillOutputPath`, `validateOrchestratorWork`).
- `.claude/hooks/index.ts` — the `preWriteValidation` wiring that invokes the guard for Write/Edit (note: it hardcodes `'Write'` as the tool name at the call site, so Edit is coerced into the same lane).
- Whatever spawn-side surface (Task pretool / hook state) must record the validated handoff's declared output paths for the guard to consult.
- Regression coverage in `.claude/hooks/tests/` for the new allow/block matrix.

## Non-Goals

- No weakening of the orchestrator block on deliverables/logs/qa/browser-automation paths.
- Open item 16 (registry category log segments `logs/administration/...` vs legacy `logs/admin/...`) is explicitly out of scope; it stays an open item and gets its own issue if needed.
- No pursuit of a true host-supplied caller-identity signal; the operator accepted the window-allowlist posture instead.
- No live end-to-end worker proof as an acceptance gate; fixture tests close the issue.

## Deliverables

- Declared-output-aware guard behavior with the orchestrator block intact: hook state records the validated handoff's declared output paths at Task dispatch, and the Write/Edit guard allows exactly those paths (plus staging beneath the run path) until the task completes.
- Regression tests covering: orchestrator blocked, worker-with-validated-handoff allowed on declared paths, worker blocked outside declared paths.
- Documentation updates retiring the connector-lane workaround and documenting the declared-path allow rule (operator scoped docs in).

## Inputs Reviewed

- Seed report: `issues/open/identity-blind-artifact-write-guard.md`.
- Worker-side evidence cited by the seed: lane notes in `.spec/workspaces/strategy/logs/test/test-audit-journey-strategy/2026-07-16-diffusion-curve.md` and `2026-07-16-curve-reissue-amendment.md` (not re-read this pass; workspace runtime artifacts).

## Findings

- `validateOrchestratorWork` early-returns `{ allowed: true }` for any `toolName !== 'Write'` (`validate-orchestrator-work.ts`), but the wiring in `.claude/hooks/index.ts` `preWriteValidation` invokes it with the literal `'Write'` for every routed call, so Edit is governed through the same lane.
- The guard's own comment concedes the gap: "This grants structural contract authority only; hook input carries no caller identity." (`validate-orchestrator-work.ts`, inside `decideSkillOutputPath`).
- The canonical-log carve-out (`parseCanonicalLogPath` + exact skill-name/category/output-type lookup) already allows some log writes structurally, for all callers — a precedent for path-contract-based allowance rather than identity.
- Hook state already tracks `last_task_artifact`/`last_task_time` (`hook-state-tracking.ts`), showing hook-state is the established channel for cross-hook signals; no structure currently records a dispatched handoff's declared `outputs` paths.
- PreToolUse hook stdin carries `toolName`/`toolInput` only (`.claude/hooks/index.ts` CLI entry); no caller-identity field arrives from the host.

## Decision Framing

- Mechanism fork: settled by the operator during the grill — a spawn-window allowlist of the validated handoff's declared output paths recorded in hook state at Task dispatch, accepted with the path-scoped-window (not true identity) caveat. Not re-opened; consultants plan within it.
- Remaining open forks for consultants: where the declared-output recording lives (Task dispatch pretool vs enforcement engine), the exact hook-state shape and its invalidation trigger (task completion posttool vs TTL vs both), and how staging-beneath-run-path is matched.

## Detailed Checklist

- [ ] Define the exact allow predicate: declared `outputs.deliverable_path`, `log_path`, and staging beneath the run path.
- [ ] Define where the declared outputs are recorded at Task dispatch and the hook-state shape used.
- [ ] Define lifetime/invalidation of the recorded allowance (dispatch → completion window; specify the completion signal and any TTL backstop).
- [ ] Keep orchestrator block behavior byte-compatible for undeclared paths.
- [ ] Regression tests in `.claude/hooks/tests/` for the allow/block matrix.
- [ ] Identify and update the documentation surfaces that must retire the connector-lane workaround and document the declared-path allow rule.
- [ ] Verify with `bun run hooks:typecheck` and `bun run hooks:verify`.

## Acceptance Criteria

- A spawned worker with a validated handoff can `Write`/`Edit` its declared `outputs.deliverable_path` and `log_path` (and staging beneath its run path) without the `orchestrator-write` block firing, for the duration of the dispatch-to-completion window.
- Outside any active window, and for all undeclared paths at all times, the block behavior is unchanged from today.
- The connector-lane (bun process) workaround is no longer required for producer markdown artifacts, and the documentation surfaces that would otherwise steer workers to it are updated to name the declared-path Write lane instead.
- Hook fixture tests in `.claude/hooks/tests/` cover the allow/block matrix and pass under `bun run hooks:verify`; no live end-to-end worker run is required to close.

## Done Means

A producer worker's next artifact write lands through the normal `Write` tool under hook observation, while an orchestrator attempt on the same path is still blocked.

## Grounding Anchors

- `.claude/docs/reference-index.md` — index lookup for hooks surfaces (read, partial: Skills section lines 1-115 and Hooks section lines 486-545; other sections not relevant to this issue).
- `.claude/hooks/validation/validate-orchestrator-work.ts` — live guard; carries the identity-blind classification and the "no caller identity" comment.
- `.claude/hooks/index.ts` — `preWriteValidation` wiring and hook stdin contract.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — existing hook-state tracking precedent (`setLastTaskArtifact`).
- `issues/.scripts/lifecycle.ts` — `parseIssuesConfig` / `createIssueState` used for this import.
- `issues/config.yaml` — grounding configuration.

## Doc/Code Tensions

- The guard's header documents an ownership model ("paths that should only be written by Task subagents") that its implementation cannot enforce directionally — it blocks all callers. This is the issue itself, but it is also a live doc-vs-code tension inside `validate-orchestrator-work.ts`.
- The seed says the guard is invoked "for Write/Edit"; live `validateOrchestratorWork` early-returns for non-`Write` tool names, but `.claude/hooks/index.ts` hardcodes `'Write'` at the call site, so Edit is governed anyway. Resolved vocabulary: the guard governs the Write/Edit hook lane via a coerced tool name, not via per-tool dispatch.
- The brief's expected behavior and done statement still describe same-path orchestrator blocking during worker execution, but the accepted mechanism has no host caller signal and therefore cannot distinguish the orchestrator from a worker while a declared path window is active. Resolved vocabulary: this issue can provide a `declared-output window`, not caller identity; same-path isolation inside that active window is not an enforceable acceptance claim.
- The brief names `outputs.deliverable_path` and `log_path`, while the live handoff contract also supports the mutually exclusive `outputs.deliverable_dir` form for batch and multi-file output. The planning path matrix must include exact file paths and segment-bounded directory descendants rather than treating every deliverable declaration as a file.
- `.claude/docs/reference-index.md` row for `validate-orchestrator-work.ts` matches live behavior (structural log authorization, no caller identity); no index drift observed.

## Addendum Log

- 2026-07-16: Imported from seed `issues/open/identity-blind-artifact-write-guard.md`; slug shortened to `guard-caller-identity` per the three-word slug rule.
- 2026-07-16: Planning grill round 1 — operator locked the window-allowlist mechanism posture, scoped item 16 out, scoped docs updates in, and set fixture-tests-only acceptance.
