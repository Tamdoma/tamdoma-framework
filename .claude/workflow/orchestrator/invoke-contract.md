# Invoke Contract

## Scope

**Read this when:** About to invoke a skill.
**Skip this when:** You are answering the user directly or reading post-skill artifacts.

This is the canonical procedure for normal skill invocation, including the consolidated spawn-adjacent rules. For field definitions and schema examples, use [handoff-schema.md](./handoff-schema.md).

## Normal Invoke Path

### Step 0a: Phase Reset Check

Read the `phase_reset` block from `/.spec/orchestrator/state.md`.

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
- Use manifest-declared inputs when present.
- Resolve inputs according to operating mode.
- Gather any missing user inputs before continuing.

See [input-resolution.md](./input-resolution.md) for mode-specific resolution and prerequisite suggestions.

### Workspace Launch Gate

Before spawning a blueprint phase skill, resolve the active blueprint through the workspace-package resolver. If the resolved `workspace_package` is not the active workspace or its runtime state is missing, invoke `admin-activate-workspace` first.

- Named packages may create `/.spec/workspaces/<name>/` and a physical `<name>/` artifact folder when needed.
- The `global` package may create `/.spec/workspaces/global/` runtime state only. It must never materialize `/global/`.
- `admin-project-init` does not satisfy this gate.

### Step 3: Verify Inputs on Disk

Before writing the handoff JSON, verify every path-backed input against the filesystem. Never write paths from memory.

- Verify every `type: path` input against the actual filesystem.
- Verify every `source: deliverable` input against the deliverable path on disk.
- Record the verified input keys in `verified_inputs` when the manifest declares any path-backed or deliverable-backed inputs.

### Step 4: Gate User Confirmation

Do not invoke the skill until user authority is clear.

#### Skip PROCEED Gate (Explicit User Request)

Skip the gate only when all of these are true:

1. The user named the specific action in their message.
2. All required inputs are present on disk or have deterministic defaults in the skill manifest.
3. The action is not critical severity (`deploy`, permanent delete, public publish, overwrite without backup).

When the gate is skipped:

- Still run Step 3 input verification.
- Set `user_confirmation.proceed: true` using the timestamp of the original user message.
- Continue directly to Step 5.

| User says | Gate? | Reason |
|-----------|-------|--------|
| "broadcast to Discord" | Skip | Explicit action, not critical |
| "continue" | Gate | Ambiguous action |
| "run the content skill" | Skip | Explicit action |
| "delete all draft files" | Gate | Critical severity |
| "create IA" with missing inputs | Gate | Inputs still incomplete |

### Step 5: Write the Handoff

Create the handoff JSON at the active runtime handoff location:

- no active workspace: `/.spec/orchestrator/handoffs/[id].json`
- active workspace: `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json`

Include `blueprint` and `phase` in Blueprint mode.

- Keep the handoff aligned to the field tiers in [handoff-schema.md](./handoff-schema.md).
- Include `verified_inputs` whenever the manifest declares path-backed or deliverable-backed inputs.
- Leave `outputs.ownership` unset for the normal project-local path. Write it only when the blueprint phase or user chose shared promotion or an explicit override; otherwise the pre-execution hook resolves ownership from the subroutine contract, skill manifest `output_scope`, or workspace fallback. See the resolution chain in [handoff-schema.md](./handoff-schema.md).

#### Default-Load Libraries

The PreToolUse enforcement engine then handles the runtime wiring:

- `library-injection` injects required library content into the Task prompt via `updatedInput`.
- `default_load: true` libraries are injected automatically from the skill contract.
- `libraries.force_load` adds extra non-default libraries for the specific run.

### Override Options

Overrides are user-only actions. The orchestrator must not type override commands into its own output or Task prompts.

If enforcement looks wrong:

1. Tell the user what was suggested and why it seems incorrect.
2. Ask the user to type the override themselves.
3. Or ask the user to name the intended skill explicitly.

Use these sparingly in the user prompt, not in the handoff:

| Override | When to Use |
|----------|-------------|
| `CHECKPOINT OVERRIDE: SKIP` | Skip checkpoint gate |
| `SPAWN OVERRIDE: NO PROCEED` | Bypass the next spawn confirmation |
| `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` | Allow sequential execution when parallel would normally be required |

### Step 6: Spawn

Invoke the skill through the Task tool using the handoff path.

Minimum Task spawn prompt pattern:

```text
Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/2026-01-22T19-00-00Z__ia.json
IMPORTANT: Execute Step 0 and any additional Step 0.x startup steps defined by this skill before dispatching to any subroutine.
```

When a workspace is active, the prompt path must instead point at `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json` per [workspace-activation.md](./workspace-activation.md).

Expected return format:

```text
DONE
Log: /.spec/workspaces/[workspace]/logs/architecture/arch-create-ia/2026-01-22-project.md
```

Read the log file for execution details. The return itself stays minimal.

### Unit-Execution Skill Spawning

Skills that declare `unit_execution` cannot be spawned as a monolith. The handoff must target the correct execution shape:

- `prep/[name]` for preparation work
- `batch/[name]` when batch infrastructure drives the execution
- `units/[name]` when a unit-level spawn is expected

For `batch/*` subroutines, provide the batch inputs required by the validator. For `units/*` subroutines, provide `unit_spec_path` in resolved inputs. The orchestrator passes the `subroutine` through to the skill; it does not reinterpret the subroutine itself.

### Parallelizable Skills Required Infrastructure

If a skill declares `parallelizable: true`, it must also declare one of these supported control planes:

- `unit_execution.batching` for orchestrator-driven batch spawning
- `parallel_mode: internal` when the skill manages its own internal parallelism

Do not combine both on the same skill. For the larger execution policy and thresholds, see [parallel.md](./parallel.md).

### Step 7: Verify the Result

After the skill returns:

- Parse the returned `Log: ...` path.
- Read the execution log.
- Verify deliverables on disk.
- Run verification gates when required.

#### Deliverable Versioning

Before a skill overwrites an existing deliverable:

1. Check whether the target deliverable already exists.
2. If it does, copy it to a timestamped sibling version.
3. Keep the last 5 versions and delete older ones.

Phase resets still archive deliverables before spawn via [state-and-modes.md](./state-and-modes.md). Skills should still version anything they find on disk.

### Step 8: Advance State

When verification passes, update `/.spec/orchestrator/state.md`, write or update the next handoff metadata in Blueprint mode, and decide the next action.

## Enforcement Summary

1. Choose the correct skill before spawning.
2. Resolve inputs before writing the handoff.
3. Verify all path-backed inputs before writing the handoff.
4. Do not invoke without either explicit `PROCEED` or a valid skip-gate case.
5. Write the handoff before the Task call.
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
- [handoff-schema.md](./handoff-schema.md) - full handoff field contract
- [verification.md](./verification.md) - post-skill verification and verification gates
- [parallel.md](./parallel.md) - parallel and bounded-batch execution
- [state-and-modes.md](./state-and-modes.md) - revision, reset, and state transitions
- [interaction-checkpoints.md](./interaction-checkpoints.md) - checkpoint behavior
