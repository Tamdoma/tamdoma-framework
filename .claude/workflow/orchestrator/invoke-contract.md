# Invoke Contract

## Scope

**Read this when:** About to invoke a skill.
**Skip this when:** You are answering the user directly or reading post-skill artifacts.

This is the canonical procedure for skill invocation, including the consolidated dispatch-adjacent rules. For field definitions and schema examples, use [handoff-schema.md](./handoff-schema.md).

Registered framework skills declare `argument-kind: handoff` or `positional`. Handoff skills are invoked through the canonical Skill lane: the orchestrator writes a handoff JSON, then calls the `Skill` tool with the handoff path as the argument. `pretool-skill` refuses the call when the parent transcript's latest Claude Code version stamp is unreadable or below the live minimum of 2.1.295, validates the handoff, and opens the declared-output window. The skill's `context` field selects forked or inline execution, with completion described in Step 6. Positional skills take a name, flags, or nothing and carry no `!` lines.

Before any agent-driven web access, follow the canonical `Browser Access` directive in [orchestrator.md](../orchestrator.md#browser-access).

## Normal Invoke Path

### Step 0: Revision Scope Check

Read the `revision` block from `/.spec/orchestrator/state.md`.

### Step 1: Choose the Skill

Confirm the correct skill before invoking anything.

- Check skill descriptions before doing specialist work manually.
- In Direct mode, choose the skill explicitly by name or proceed manually when no skill is warranted.
- In Blueprint mode, the active phase determines the correct skill.

See [delegation.md](./delegation.md) for delegation checks and common mistakes.

### Step 2: Resolve Inputs

Resolve the inputs the target skill needs before writing the handoff.

- Load the skill manifest with:
  ```bash
  bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>
  ```
- Draft the handoff fields with the resolver command synopsized in [handoff-drafting.md](./handoff-drafting.md) `## Resolver Command`.
- Adopt `resolved_fields` from the `ResolverReport` verbatim.
- Resolve `ambiguous_fields` and `missing_fields` through `orchestrator_next_steps` before continuing.
- Do not treat `RESOLVED` as filesystem verification.

For a non-batch skill with a non-empty `routes:` map, a blueprint phase must name `route:` and a handoff without `blueprint` must name `route`. Both select a key in the skill's `routes:` map; explicit `default` is valid. A blueprint handoff may override the phase's declared route with `handoff.route`, but cannot bypass a missing phase route. When the resolved route carries entries, `handoff.objective` is scoping context and creates no execution obligation. See [skill-shape-contract.md](../skill-shape-contract.md) for route semantics.

See [input-resolution.md](./input-resolution.md) for mode-specific resolution and prerequisite suggestions. See [handoff-drafting.md](./handoff-drafting.md) for the resolver report contract.

### Workspace Launch Gate

Before invoking a blueprint phase skill, resolve the active blueprint through the workspace-package resolver. If the resolved `workspace_package` is not the active workspace or its runtime state is missing, invoke `admin-activate-workspace` first.

- Named packages may create `/.spec/workspaces/<name>/` and a physical `<name>/` artifact folder when needed.
- The `global` package may create `/.spec/workspaces/global/` runtime state only. It must never materialize `/global/`.
- `admin-project-init` does not satisfy this gate.

### Step 3: Check the Receiving Contract

Before writing the handoff JSON, check the receiving procedure's declared input presence, types, enum values, bounds, one-of groups and action selector. Use resolved paths verbatim.

- Check path security for `type: path` inputs. File existence and content checks belong to the reader, before its first real change.
- For `path_class: workspace-artifact-root`, verify path security and require the path to equal or descend from the active named workspace's `<workspace>/` artifact root. The target may not exist yet. A missing active workspace or `global` is invalid.
- For `path_class: write-destination`, verify path security only. The destination may not exist yet and carries no workspace placement requirement.
- Pass resolved `source: deliverable` paths to the reader. Do not add an existence check before dispatch.

### Step 4: Skill-Lane Gates

At invocation time, `pretool-skill` checks the receiving contract and runs the Skill-applicable enforcement rules against the normalized invocation (`Skill` tool name, skill name, handoff path, parsed handoff):

- `checkpoint-gate` — a pending checkpoint blocks later phases until approval or an allowed SKIP. A stopped gate blocks all Skill calls until `RESUME`.
- `user-phase-gate` — phases whose actor is the user block skill invocation.
- `verification-gate-failure` — a failed blocking verification gate blocks until resolved.
- `handoff-schema` — the handoff must satisfy the field contract, including removed-field blocks.
- `phase-sequence` — blueprint phase ordering is enforced.
- `manifest-enforcement` — declared inputs and outputs must match the skill manifest.
- `context-embed` — required embedded context inputs must be populated.
- `parallel-execution` — parallelizable skills must run through the parallel lane.

When the operator approves a checkpoint, run the approval command in the main session. For a gate declaring `approval_skill`, use the command printed by the checkpoint refusal. For other gates, run `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`. The other user controls are `RESUME` after a stopped checkpoint, `CHECKPOINT OVERRIDE: SKIP`, and `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`. `user_confirmation.proceed` is compatibility metadata, never authority.

### Step 5: Write the Handoff

`outputs.log_path` sits under `/.spec/` or `/.temp/`; the resolver fills it when the draft leaves it unset. Deliverable keys may use those classes or the active named workspace artifact root established in Step 2; `global`, inactive, other-workspace, and caller-supplied roots are not authority. Every resolved handoff carries `outputs.log_path`; `outputs.deliverable_dir` is required unless the skill manifest declares `output-type: log`. Batch `work.items` always requires `outputs.deliverable_dir`.

Create the handoff JSON at the active runtime handoff location:

- no active workspace: `/.spec/orchestrator/handoffs/[id].json`
- active workspace: `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json`

Include `blueprint` and `phase` in Blueprint mode.

- Keep the handoff aligned to the field tiers in [handoff-schema.md](./handoff-schema.md). The handoff carries `id`, `blueprint`, `phase`, `objective`, `inputs`, and `outputs`, plus `route` when required or overriding the phase route.
- Omit `user_confirmation` for ordinary continuations. If compatibility or resume metadata requires it, record the value without treating it as authority.
- Leave `outputs.ownership` unset for the normal project-local path. Write it only when the blueprint phase or user chose shared promotion or an explicit override; otherwise the pre-execution hook resolves ownership from the resolved route's output contracts, the skill manifest `output_scope`, or the workspace fallback. See the resolution chain in [handoff-schema.md](./handoff-schema.md).

### Override Options

Overrides are user-only actions. The orchestrator must not type override commands into its own output or invocation arguments.

If enforcement looks wrong:

1. Tell the user what was suggested and why it seems incorrect.
2. Ask the user to type the override themselves.
3. Or ask the user to name the intended skill explicitly.

Use these sparingly in the user prompt, not in the handoff:

| Override | When to Use |
|----------|-------------|
| `CHECKPOINT OVERRIDE: SKIP` | Advance the checkpoint gate once, recording `skipped` (refused at `approval_required` phases and refused at `approval_skill` phases naming the owning skill's runnable approve command); also applies when the checkpoint skill never ran and no gate is armed |
| `RESUME` | Continue the workflow after a stopped checkpoint |
| `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` | Allow sequential execution when parallel would normally be required |

### Step 6: Invoke

Invoke the skill with the `Skill` tool. For `argument-kind: handoff` the argument is the handoff path: marker-rooted `/.spec/...`, repo-relative, or native absolute under the repository root or configured spec root. Native absolute paths must remain inside their matched root after symlink resolution. For `argument-kind: positional` the argument is a name, flags, or empty.

`pretool-skill` normalizes the invocation, validates the handoff against the Skill-applicable rules, opens the handoff's path-scoped declared-output window, and creates the declared output directories so the forked skill's Write/Edit calls can reach only its declared outputs.

Skills declaring `context: fork` run in a fork. A handoff skill carries ten ordered SKILL.md `!` page lines running `inject-context.ts <skill> "$ARGUMENTS" --page N` (N = 1..10) on the bare argument, which print the handoff first and then the principles, kit quickref and contracts, the route's libraries, and the route's subroutine documents into the skill's context; a failed, missing, or misordered page line means visibly broken context delivery. A positional skill carries no `!` lines and reads `$ARGUMENTS` in the body. It has no handoff, so no log path: its completion passes when no failure class fires and its effort is verified, and a `Log:` path it returns is read and judged per [log-facts-contract.md](../../skills/_shared/log-facts-contract.md).

For fork-context skills, completion delivers one result notice: `passed` with the log path (or `none` for a positional run with no log), or `blocked` with the failure code, file, field, detail and log path (or `none` when no log exists). The notice arrives as PostToolUse additional context for a foreground completion, at the next Skill PreToolUse for a pinned fork-context skill the host ran inline, on PostToolUseFailure for a harness Skill failure, and on the next user prompt (or the matching task notification) for a background completion. A bound worker's stop that stays suspended only on a child that cannot be proven ended queues one notice naming the child, the condition and the `recheck-completion.ts` replay command, delivered through the same queued-notice surface. A bound worker's stop after its handback that stays suspended on its own running background shells queues one notice naming each shell by id and description through the same surface; a stop before the handback queues none. Shared completion consumes the skill's recorded `verification-gates.json` blocking gate results, sets `checkpoint_gate` when the phase declares `checkpoint: true` (user `CHECKPOINT OVERRIDE: SKIP` advances the gate once through the same checked transition as approval, recording `skipped`), auto-advances non-parallelizable blueprint phases, and emits `parallel-worker-done` for parallelizable phases (the orchestrator closes the phase with `bun .claude/workflow/scripts/advance-phase.ts --from <phase> --manifest <manifest-path>` once no pending units remain; `repairs_with` phases take `--gate-handoff <gate-handoff-path>` instead). Completion closes the declared-output window; a run whose handoff or output names a log it never wrote is treated as killed, reporting NO_LOG (unless a context-delivery or Skill failure is reported first) and skipping gates and progression; a positional fork stopped by TaskStop reports SKILL_FAILURE. A promotion-blocked completion (`shared-promotion-failed`) recovers with `bun .claude/hooks/scripts/recheck-completion.ts --step <phase>`, which replays the completion record and never re-runs the worker; when the shared root has no `promotion.yaml` the refusal names `bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <handoff>` as the recovery to run before the recheck. When a step names several attempts, or a refusal prints the replay for one exact record, select it with `--session <id> --window <key> --opened_at <ms>`. Open held files surface as `held:` lines on `advance-phase.ts` stdout after an advance, appended to a drained completion notice, and in checkpoint resolution output. Those automatic points print the grouped live list: one line per group of held paths sharing reason, step and skill (count and deepest shared folder), the full line for a lone path, a full ` (missing)` line for each newly missing path, and the reader command once when any group collapses; `bun .claude/hooks/scripts/held-files.ts` prints every entry's full line and is silent when empty.

Skills without `context: fork` run inline. Their Skill PostToolUse performs bookkeeping and delivers other dispatches' queued notices, but creates no completion or notice of its own. An inline handoff dispatch keeps its record and declared-output window open until its Return runs `bun .claude/hooks/scripts/recheck-completion.ts --step <phase|skill>`: use the handoff's phase in blueprint mode or the skill name in direct mode. Recheck executes the applicable gates before its lock, claims the attempt, judges the landed log and commits the step through shared completion. It arms the checkpoint or advances a blueprint phase as appropriate. A blocked completion can be judged again; a passed one refuses another completion while its record survives. An inline positional call without a dispatch record has nothing to complete.

A `lane: script` skill is run by the orchestrator itself as two Bash calls: run the script, read the log. No `Skill` call, no forked worker. The script writes its log per [log-facts-contract.md](../../skills/_shared/log-facts-contract.md).

Expected return format:

```text
DONE
Log: /.spec/workspaces/[workspace]/logs/architecture/arch-create-ia/2026-01-22-project.md
```

Read the log file for execution details. The return itself stays minimal.

Running a registered skill's procedure manually instead of calling the `Skill` tool is never a permissible fallback. Reading the SKILL.md to understand the contract is permitted; treating it as a procedure to run directly is not.

### Unit-Execution Dispatch

Dispatch is route-based. The blueprint phase's `route:` key names the route; `inject-context.ts` resolves it against the skill's `routes:` frontmatter map and prints that route's subroutine documents into the fork. A phase on a skill with a `routes:` map must name `route:`; the `default` route carries the whole-skill outcome path and must be named explicitly.

- A `batch` route handoff carries `work.items` plus the batch inputs the validator requires.
- A unit route handoff carries `unit_spec_path` in resolved inputs.
- The orchestrator selects the route through the blueprint phase or `handoff.route`; it does not reinterpret route entries itself.

### Parallelizable Skills Required Infrastructure

If a skill declares `parallelizable: true`, it must also declare one of these supported control planes:

- `unit_execution.batching` for orchestrator-driven batch dispatch
- `parallel_mode: internal` when the skill manages its own internal parallelism

Do not combine both on the same skill. For the larger execution policy and thresholds, see [parallel.md](./parallel.md).

### Step 7: Verify the Result

After the skill returns:

- Parse the returned `Log: ...` path.
- Read the execution log.
- Verify deliverables on disk.
- Run verification gates when required.

Agent-written logs carry facts in frontmatter. Script-written logs carry facts beside the log in a sidecar. The log body is free prose. See the [log facts contract](../../skills/_shared/log-facts-contract.md). A `coverage` residue run returns `PARTIAL`; a residue log is not DONE evidence and does not advance the phase. Reconciliation stays with the dispatching layer. For an accepted residue the close is the `recheck_command` printed by `record-residue-acceptance.ts`: the `recheck-completion.ts` replay that runs the skipped checks, shared promotion and the step commit. A bare `advance-phase.ts --from` runs no route-bound verification gates and no shared promotion.

#### Deliverable Versioning

Before a skill overwrites an existing deliverable:

1. Check whether the target deliverable already exists.
2. If it does, copy it to a timestamped sibling version.
3. Keep the last 5 versions and delete older ones.

Skills should still version anything they find on disk.

### Step 8: Advance State

When verification passes, update the workspace-aware execution state at `specPath('orchestrator', 'state.md')`, write or update the next handoff metadata in Blueprint mode, and decide the next action. Use `/.spec/orchestrator/state.md` only for root activation fields such as `workspace:`. `parallelizable` and `repairs_with` phases close with `bun .claude/workflow/scripts/advance-phase.ts --from <phase>` plus their artifact; never edit `current_phase_index`, `phase`, `phase_entered_at`, `blueprint`, or `blueprint_bindings` by hand — the progression-tuple guard refuses those edits. The checked writers are `advance-phase.ts`, `enter-blueprint.ts`, `rewind-phase.ts`, and `reconcile-phase.ts` in `.claude/workflow/scripts/`, the last for a stale index or a missing entry time. A walk goes back to an earlier phase only through `bun .claude/workflow/scripts/rewind-phase.ts --to <phase>`: it keeps the blueprint, bindings and selected extensions, prunes the records of the phases it abandons and refuses while a dispatch is unfinished or a blueprint call frame is open.

## Enforcement Summary

1. Choose the correct skill before invoking.
2. Resolve inputs before writing the handoff.
3. Check path inputs per Step 3 before writing the handoff. Write destinations require path security only.
4. Let the Skill-lane gates block at their boundaries; user controls are checkpoint approval, `RESUME`, `CHECKPOINT OVERRIDE: SKIP`, and `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`.
5. Write the handoff before the `Skill` call.
6. Read the execution log and verify deliverables before advancing state.

## Manifest Verification

Quick commands to verify manifest system health:

```bash
bun .claude/hooks/infrastructure/skill-registry.ts selftest
bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>
bun -e "const r=require('./.claude/hooks/infrastructure/skill-registry.ts'); const reg=r.getSkillRegistry(); console.log('With manifests:', reg.skills.filter(s=>s.inputs!==null).length, '/', reg.skills.length);"
```

## Related Runbooks

- [orchestrator.md](../orchestrator.md) - dispatcher and reading-order index
- [delegation.md](./delegation.md) - delegation and specialist detection
- [input-resolution.md](./input-resolution.md) - mode-specific input resolution
- [handoff-drafting.md](./handoff-drafting.md) - Step 2 resolver report contract
- [handoff-schema.md](./handoff-schema.md) - full handoff field contract
- [verification.md](./verification.md) - post-skill verification and verification gates
- [parallel.md](./parallel.md) - parallel and bounded-batch execution
- [state-and-modes.md](./state-and-modes.md) - revision, reset, and state transitions
- [interaction-checkpoints.md](./interaction-checkpoints.md) - checkpoint behavior
