# Position

Codex's implementation position is that the current `implementation/plan.md` is not yet an execution contract: every operative section still says "Pending planning approval." The implementation phase can still move forward, but the first synthesis must rewrite that brief from the now-synthesized planning decision before `implement-issue` is allowed to execute.

The implementation should keep the planning architecture, but make the executable split sharper. The lowest-net-complexity path is to add one user-facing `admin-factory-update` entrypoint, factor only the deterministic mechanics that must be shared, and retarget `admin-apply-framework-update` around workspace runtime states instead of the root sentinel. Root state stores only the active `workspace:` selector, while workspace runtime state owns `phase`, `workflow_state`, handoffs, and resume posture. `.claude/workflow/orchestrator/state-and-modes.md`; `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/workflow/orchestrator/startup.md`

I would not implement this as a docs-only wrapper around the existing skills. `admin-fetchmerge` currently ends after reporting changed files and reminding the user to push, and `commands.md` exposes no required reconciliation step; leaving those surfaces unchanged would preserve the same skip path that caused the issue. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/docs/commands.md`

I would also not let `admin-factory-update` duplicate all merge logic inline. The existing admin units are independently invocable, and the planning brief explicitly wants them kept separable. If the entrypoint needs a deterministic exact merge range, the implementation should extract or add a small fetch/merge core that both `/admin-fetchmerge` and `/admin-factory-update` can use, rather than maintaining two separate merge procedures. `.claude/docs/llm-context.md`; `.claude/skills/admin-fetchmerge/SKILL.md`; `package.json`

# Recommended Direction

Implement in this order:

1. Rewrite `implementation/plan.md` during synthesis before execution, inheriting the planning decision and explicitly naming the files, scripts, tests, and non-goals. This is a process blocker, not an architecture fork.
2. Add a deterministic merge/delta handoff surface so the exact pre/post merge refs and changed framework paths are available to the entrypoint and reconciliation. The current `admin-apply-framework-update` default of `HEAD~10..HEAD` is too imprecise for a contract-bearing update. `.claude/skills/admin-apply-framework-update/SKILL.md`
3. Retarget `admin-apply-framework-update` from required `state_path: /.spec/orchestrator/state.md` to a workspace-state read set under `/.spec/workspaces/*/orchestrator/state.md`, while treating the root sentinel only as the active-workspace selector. `.claude/skills/admin-apply-framework-update/SKILL.md`; `.claude/schemas/state-root.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`
4. Put the mechanical reconciliation logic in a Bun-run TypeScript core under the relevant admin skill scripts area, using strict typed boundaries and the existing project dependency surface (`js-yaml`, Bun, TypeScript) instead of model reasoning for deterministic rename/classification work. `package.json`; `.claude/docs/reference-index.md`
5. Add `admin-factory-update` as the user-facing command skill that runs pre-update check, merge, structural delta classification, conditional schema sync, conditional reconciliation, and a consolidated report. Keep the existing skills independently invocable. `.claude/skills/admin-pre-update-check/SKILL.md`; `.claude/skills/admin-schema-sync/SKILL.md`; `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/skills/admin-apply-framework-update/SKILL.md`
6. Update `commands.md` and `reference-index.md` so the documented update flow matches the actual gated flow. `.claude/docs/commands.md`; `.claude/docs/reference-index.md`

The reconciliation core should implement the planning brief's three-tier rule exactly: enumerate every workspace state, write only deterministic stale framework-contract reference repairs in non-`completed` workspaces under a field allowlist, and use live/in-flight markers for hard-block severity. The schema exposes `workflow_state: completed`, but not an `archived` enum, so implementation should not invent archived-state behavior unless a live surface is found during implementation. `.claude/schemas/state-workspace.schema.yaml`

The field allowlist must preserve runtime position and continuity: `phase`, `current_phase_index`, deliverables, resume state, checkpoints, active agent, and handoffs must not be advanced or cleared by reconciliation. `current_phase_index` is present in the runtime template and startup runbook but absent from `state-workspace.schema.yaml`, so the core may read and preserve it, but should not claim schema validation protects it. `.claude/workflow/templates/state-template.md`; `.claude/workflow/orchestrator/startup.md`; `.claude/schemas/state-workspace.schema.yaml`

# Risks

- The implementation brief is currently placeholder-only. If synthesis skips rewriting it, `implement-issue` would execute from the planning brief by inference, which is exactly the kind of implicit contract this issue is meant to eliminate.
- Extracting merge mechanics can accidentally change `/admin-fetchmerge` behavior. The implementation should preserve its existing remote setup, upstream-preferred conflict resolution, changed-file reporting, and independent invocability. `.claude/skills/admin-fetchmerge/SKILL.md`
- `admin-apply-framework-update` currently mutates timestamps and adds `framework_update_applied`, rebuilds remaining phases, reconciles reset/revision blocks, and verifies deliverable paths. Broadly applying that old behavior to every workspace would overreach; the new core needs a strict write allowlist and separate report-only paths. `.claude/skills/admin-apply-framework-update/SKILL.md`
- Dormant workspace repair is safe only for deterministic stale references. Ambiguous phase or skill mappings should remain `MANUAL ATTENTION`, especially because the old skill already treats ambiguous mappings and invariant violations as blocking/manual cases. `.claude/skills/admin-apply-framework-update/SKILL.md`
- The docs and index can easily drift again unless verification includes a command-surface check or updates the existing docs drift/self-test lane. `package.json`; `.claude/docs/reference-index.md`

# Simpler Alternative

The tempting simpler alternative is to update `admin-fetchmerge` with a final sentence telling the user to run `admin-apply-framework-update`. I reject that as insufficient: the failure was a silently skipped manual step, and `admin-fetchmerge` already ends with a human reminder rather than a gate. `.claude/skills/admin-fetchmerge/SKILL.md`

A viable reduced implementation, if scope has to shrink, is: create `admin-factory-update`, capture the exact merge range, run structural delta classification, and hard-block with an explicit reconciliation handoff when structural deltas are present. That would satisfy the "never silently skip" contract, but it would leave deterministic workspace-state repair and dormant-workspace warnings for a follow-up, so it should be treated as a fallback only if the full retargeted reconciliation core cannot be completed in this issue.

# Checklist

- [ ] During implementation synthesis, rewrite `implementation/plan.md` from placeholder to execution-grade contract before approving execution.
- [ ] Add or extract a deterministic fetch/merge core that returns exact pre-merge ref, post-merge ref, merge range, changed files, and conflict summary without removing `/admin-fetchmerge` as a standalone command.
- [ ] Add structural delta classification for `.claude/skills/`, blueprint files, `.claude/schemas/`, and orchestrator workflow surfaces.
- [ ] Add the `admin-factory-update` skill with `disable-model-invocation: true`, `user-invocable: true`, and a process that composes the existing update units instead of replacing their public commands.
- [ ] Change `admin-apply-framework-update` input contract from root `state_path` to exact merge range plus workspace-state read set.
- [ ] Implement workspace-state enumeration for `/.spec/workspaces/*/orchestrator/state.md`.
- [ ] Implement the field allowlist so reconciliation cannot change `phase`, `current_phase_index`, deliverables, resume state, checkpoints, `active_agent`, or handoff state.
- [ ] Preserve old `MANUAL ATTENTION` behavior for ambiguous rename maps, unavailable old blueprint refs, and invalid reset/revision invariants.
- [ ] Add tests or fixtures for no structural delta, live workspace stale deterministic reference, dormant workspace stale deterministic reference, ambiguous dormant reference, completed workspace untouched, and runtime-position fields untouched.
- [ ] Update `.claude/docs/commands.md` to list `/admin-factory-update` and make reconciliation visible in the update flow.
- [ ] Update `.claude/docs/reference-index.md` so `admin-factory-update` and `admin-apply-framework-update` have useful related-doc links.
- [ ] Run focused type/self tests for new TS plus the relevant framework verification lane named in the final implementation plan.

## Rebuttal Addendum

Claude's implementation position usefully sharpens two details that should be carried into synthesis: reconciliation should be set-aware inside the reconciliation owner instead of looping one owner invocation per workspace, and the merge delta should be computed as a two-tree diff between the captured pre-merge SHA and post-merge SHA rather than as a guessed commit lookback. That fits the planning contract better than my earlier generic "exact merge range" wording, especially because `admin-fetchmerge` uses `--allow-unrelated-histories -X theirs`, where the landed tree delta is clearer than a log-style parent range. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/skills/admin-apply-framework-update/SKILL.md`

I would not, however, let the implementation plan drift into "one model invocation narrates the report" as the core execution shape. The live admin command convention uses `disable-model-invocation: true`, and the existing reconciliation skill is itself marked that way even though it also carries `model: sonnet` and `context: fork`. Synthesis should resolve that ambiguity concretely: the load-bearing behavior is one deterministic reconciliation owner run with a Bun TS core that emits structured `repaired`, `hard_block`, and `manual_attention` buckets; any human-facing narration is report formatting, not a second reasoning pass over workspace state. `.claude/skills/admin-apply-framework-update/SKILL.md`; `.claude/docs/commands.md`

Claude is right to call out the handoff shape, but I think the lowest-complexity fix is skill-specific input tightening, not an assumed global handoff schema redesign. The shared `handoff-v1` contract defines `inputs` as a generic object and allows skill-specific options; the single-state shape exists in `admin-apply-framework-update`'s own Input Validation block, not as a global schema law. So the plan should first grep for existing producers, then replace the owner input contract with exact `pre_merge_sha`, `post_merge_sha`, workspace-root/read-set inputs, and `log_path`; only add a shared schema field if the actual validator or input manifest proves it is enforced elsewhere. `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/skills/admin-apply-framework-update/SKILL.md`

I also agree with adding a small honesty line to standalone `admin-fetchmerge`, but only as a secondary safety surface. The acceptance path must remain `admin-factory-update` as the gated command; a reminder inside `admin-fetchmerge` cannot satisfy the issue by itself because the original failure was a human-skippable post-merge step. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/docs/commands.md`

The main thing I would challenge is any vague liveness fallback. Claude says uncertain liveness should be treated as live, which is directionally safe, but the implementation contract should make that a typed classification rule rather than a catch-all branch. The concrete live markers are the root-selected workspace, pending handoffs, `active_agent`, and the existing `workflow_state` enum values from the planning brief. Boundary parsing should either produce one of the known classifications or fail with a specific diagnostic; it should not grow a broad "unknown means live" bucket that hides parser defects. `.claude/schemas/state-workspace.schema.yaml`; `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/workflow/orchestrator/startup.md`

Finally, Claude's checklist still says "`completed`/archived workspace." Synthesis should remove `archived` unless implementation finds a live surface for it; the workspace schema has `workflow_state: completed` and no `archived` value. `.claude/schemas/state-workspace.schema.yaml`

Net: accept Claude's set-aware reconciliation owner, two-tree diff, per-workspace blueprint resolution, and handoff-producer grep. Keep Codex's stricter stance that synthesis must first rewrite the placeholder implementation brief, make the deterministic TS core the execution contract, keep `admin-fetchmerge` reminder text non-load-bearing, and avoid inventing archived or unknown-state behavior.

## Addendum Log

- 2026-06-19 - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live grounding surfaces; peer implementation position intentionally not read.
- 2026-06-19 - Codex rebuttal addendum written against Claude's independent implementation position; peer rebuttal addendum intentionally not read.
