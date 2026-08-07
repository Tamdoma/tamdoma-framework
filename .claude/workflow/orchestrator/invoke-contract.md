# Invoke Contract

## Scope

**Read this when:** About to invoke a skill.
**Skip this when:** You are answering the user directly or reading post-skill artifacts.

This is the canonical procedure for normal skill invocation, including the consolidated spawn-adjacent rules. For field definitions and schema examples, use [handoff-schema.md](./handoff-schema.md).

Registered framework skills are invoked through the canonical `Agent` spawn lane plus handoff path. Native `Skill` tool calls are non-canonical for framework skills until Skill-tool injection and user-authority parity are proven; for registered skills that the harness permits the native tool to invoke, the `skill-invocation-non-canonical` guard blocks those calls at priority slot `19`. Skills marked `disable-model-invocation: true` are rejected by the harness before PreToolUse can reach that guard.

Rename history: Claude Code formerly exposed the spawn tool as `Task`; Tamdoma now recognizes only `Agent`, and `.claude/hooks/infrastructure/enforcement/normalize.ts` carries no legacy alias.

The native `Skill` tool does not honor skill-frontmatter `context: fork` ([upstream #17283](https://github.com/anthropics/claude-code/issues/17283)). That mechanism therefore cannot replace the framework's load-bearing `Agent` lane, where handoff validation, spawn authority, declared-output windows, and sidecar publication are enforced.

Before any agent-driven web access, follow the canonical `Browser Access` directive in [orchestrator.md](../orchestrator.md#browser-access).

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
- Draft the handoff fields with:
  ```bash
  bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill-name> --mode <blueprint|direct> [--blueprint <name>] [--phase <name>] [--scope <name>] [--subroutines <partition/name>]... [--workspace <name>] [--project <name>] [--overlay <json>] [--existing-handoff <json>] [--delta-scope <json>] [--state <json>]
  ```
- Adopt `resolved_fields` from the `ResolverReport` verbatim.
- Resolve `ambiguous_fields` and `missing_fields` through `orchestrator_next_steps` before continuing.
- Do not treat `RESOLVED` as filesystem verification.

Subroutine-selection rules: see [skill-shape-contract.md#explicit-target-execution](../skill-shape-contract.md#explicit-target-execution) and [#mode-independent-dispatch](../skill-shape-contract.md#mode-independent-dispatch). Use repeatable `--subroutines` flags when the controller has selected exact ordered targets.

See [input-resolution.md](./input-resolution.md) for mode-specific resolution and prerequisite suggestions. See [handoff-drafting.md](./handoff-drafting.md) for the resolver report contract.

### Workspace Launch Gate

Before spawning a blueprint phase skill, resolve the active blueprint through the workspace-package resolver. If the resolved `workspace_package` is not the active workspace or its runtime state is missing, invoke `admin-activate-workspace` first.

- Named packages may create `/.spec/workspaces/<name>/` and a physical `<name>/` artifact folder when needed.
- The `global` package may create `/.spec/workspaces/global/` runtime state only. It must never materialize `/global/`.
- `admin-project-init` does not satisfy this gate.

### Step 3: Verify Inputs on Disk

Before writing the handoff JSON, verify every path-backed input against its manifest contract. Never write paths from memory.

- Verify ordinary `type: path` inputs against the actual filesystem.
- For `path_class: workspace-artifact-root`, verify path security and require the path to equal or descend from the active named workspace's `<workspace>/` artifact root. The target may not exist yet. A missing active workspace or `global` is invalid.
- Verify every `source: deliverable` input against the deliverable path on disk.
- Record every verified path-backed or deliverable-backed input key in `verified_inputs`, including workspace artifact roots.

### Step 4: Spawn Authority Classification

Step 3 input verification always runs before the handoff is written. At spawn time, the hook classifies the handoff into one closed authorization tier.

- A finalized handoff ID is rejected as a duplicate before phase classification. A provisional ID is reclaimed without consuming fresh authority, regardless of elapsed time; provisional admission has no expiry.
- A resolved `checkpoint: true` phase or unresolved blueprint target is hard-gated. Present the input checklist and wait for hook-observed `PROCEED` or `PROCEED B<n>`; a pending one-shot override is preserved for a later eligible default spawn.
- An otherwise unauthorized default spawn is also hard-gated and may be satisfied by the same PROCEED controls or the user-issued one-shot `SPAWN OVERRIDE: NO PROCEED` control.
- A resolved `checkpoint: false` blueprint continuation, a delta whose immediate parent is finalized in the hook-owned authorization ledger, a matching session grant, or one of the fixed utility skills proceeds without a fresh confirmation ritual.
- `checkpoint: true` and unresolved blueprint targets dominate every continuation tier, standing grant, and one-shot override.
- Every admitted spawn first receives one strict, hook-owned provisional record in the same mutation that consumes its gate or override. PostToolUse moves that record into the finalized ledger only after the spawn call demonstrably ran.
- `user_confirmation.proceed` is optional compatibility metadata, not an authorization channel.

`SPAWN GRANT: ON` enables a session-bound standing grant for eligible non-checkpoint spawns; `SPAWN GRANT: OFF` revokes it. If a hard gate remains unresolved, stop and wait for user input.

### Step 5: Write the Handoff

Write `outputs.log_path` under `/.spec/` or `/.temp/`. Deliverable keys may use those classes or the active named workspace artifact root established in Step 2; `global`, inactive, other-workspace, and caller-supplied roots are not authority. A non-empty target selection controls output posture, while the no-selection log bridge applies only to catalog-free `output-type: log` skills. Batch `work.items` always requires `outputs.deliverable_dir`.

Create the handoff JSON at the active runtime handoff location:

- no active workspace: `/.spec/orchestrator/handoffs/[id].json`
- active workspace: `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json`

Include `blueprint` and `phase` in Blueprint mode.

- Keep the handoff aligned to the field tiers in [handoff-schema.md](./handoff-schema.md).
- Include `verified_inputs` whenever the manifest declares path-backed or deliverable-backed inputs.
- Omit `user_confirmation` for ordinary authorized continuations. If compatibility or resume metadata requires it, record the value without treating it as authority.
- Include `subroutines` only when the controller has selected exact targets. A non-empty ordered array is mandatory exact execution. Omitted or empty `subroutines` delegates local planning to `SKILL.md`, which requires an actionable `objective`.
- Leave `outputs.ownership` unset for the normal project-local path. Write it only when the blueprint phase or user chose shared promotion or an explicit override; otherwise the pre-execution hook resolves ownership from the subroutine contract, skill manifest `output_scope`, or workspace fallback. See the resolution chain in [handoff-schema.md](./handoff-schema.md).

#### Default-Load Libraries

The PreToolUse enforcement engine then handles the runtime wiring:

- `library-injection` atomically publishes the assembled injection block to the handoff's `.libraries.md` sibling. This sidecar is the authoritative worker carrier.
- The rule still mirrors the block into `updatedInput.prompt`, but worker delivery does not rely on that mirror because Claude Code ignores the mutation for `Agent` spawns ([upstream #39814](https://github.com/anthropics/claude-code/issues/39814), closed without a fix).
- `SubagentStart` supplies the conditional sidecar-read instruction as `additionalContext`; the canonical spawn prompt repeats the same instruction.
- Library-bearing skills must declare `context_loading.mode`.
- `legacy_full` skills require every `libraries.required[]` entry to declare `default_load: true`.
- `conditional` skills use selected subroutine targets to choose `context_loading.targets.subroutines[partition/name]`; when no subroutines are present, the selected target is `targets.full`.
- `libraries.force_load` is additive for a specific run after conditional target coverage succeeds.

#### Compatibility

`--subroutines <partition/name>` is repeatable; each flag appends one ordered target to `handoff.subroutines`.

### Override Options

Overrides are user-only actions. The orchestrator must not type override commands into its own output or spawn prompts.

If enforcement looks wrong:

1. Tell the user what was suggested and why it seems incorrect.
2. Ask the user to type the override themselves.
3. Or ask the user to name the intended skill explicitly.

Use these sparingly in the user prompt, not in the handoff:

| Override | When to Use |
|----------|-------------|
| `CHECKPOINT OVERRIDE: SKIP` | Skip checkpoint gate |
| `SPAWN OVERRIDE: NO PROCEED` | Bypass the next eligible default spawn confirmation; checkpoint and unresolved-phase hard gates preserve it for later |
| `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` | Allow sequential execution when parallel would normally be required |

### Step 6: Spawn

Before spawning any phase, confirm `Agent` is reachable in the active session's tool surface. If `Agent` is absent, HALT with [`SPAWN_LANE_UNAVAILABLE`](./halt.md#spawn-lane-unavailable). Inline execution is never a permissible fallback.

Invoke the skill through the canonical `Agent` spawn lane using the handoff path. PreToolUse validates the handoff, enforces user authority, and atomically publishes default-load libraries and principles to the handoff's `.libraries.md` sibling. The `SubagentStart` hook and the prompt sentence below tell the worker to read that carrier when the injected-library marker is absent from its received context.

After validation succeeds, PreToolUse opens the handoff's path-scoped declared-output window so the worker's normal Write/Edit calls can reach only its declared outputs. PostToolUse closes the window and finalizes the matching provisional spawn admission on success, failure, HALT, or empty output; an absolute 60-minute TTL limits missed window closure but does not expire provisional admission. Writes performed inside a connector or other child process remain outside PreToolUse Write/Edit observation and do not acquire caller identity from this window.

Minimum canonical spawn-lane prompt pattern:

```text
Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/2026-01-22T19-00-00Z__ia.json
IMPORTANT: Execute Step 0 and any additional Step 0.x startup steps defined by this skill before dispatching to any subroutine.
If your received context does not contain `<!-- BEGIN INJECTED LIBRARIES -->` and you have a handoff path, read the handoff's `.libraries.md` sibling in full before dispatching to any subroutine.
```

When a workspace is active, the prompt path must instead point at `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json` per [workspace-activation.md](./workspace-activation.md).

Expected return format:

```text
DONE
Log: /.spec/workspaces/[workspace]/logs/architecture/arch-create-ia/2026-01-22-project.md
```

Read the log file for execution details. The return itself stays minimal.

Do not invoke a registered framework skill through the native `Skill` tool. When the harness permits a registered skill to reach PreToolUse, the `skill-invocation-non-canonical` rule refuses that lane before `handoff-schema`; skills marked `disable-model-invocation: true` are rejected earlier by the harness. Native Skill calls do not provide the `Agent` lane's sidecar, declared-output, and spawn-authority contract.

When native `Skill` invocation rejects a `disable-model-invocation: true` skill, the rejection is not permission to inline the skill. Draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts`, write the resolved handoff artifact, and delegate the resolved handoff through the canonical spawn lane. Reading the `SKILL.md` to understand the contract is permitted; treating it as a procedure to run directly is not.

### Harness Probe Protocol

Pre-implementation probes established two separate harness facts: the controlled `updatedInput.prompt` probe and upstream #39814 showed that the marker does not reach the worker, while a Claude Code `2.1.211` scratch probe showed that `SubagentStart` `additionalContext` does. Those probes did not exercise the sidecar implementation together, so the full end-to-end tuple (`false / true / true`) has not yet been observed in a fresh post-implementation session. Unit coverage proves sidecar publication and instruction parity, not live harness delivery; the first complete fresh-session probe remains required before claiming end-to-end worker consumption.

Run the probe in a fresh session after every Claude Code upgrade because hook registration is snapshotted at session start and #39814 was closed without a fix. Publish a real handoff with a unique library sentinel, spawn it through the repository's own settings, and require the same three observations. Any tuple other than `false / true / true` is a harness-contract change: stop framework rollout and re-ground the carrier before relying on worker injection.

### Unit-Execution Skill Spawning

Skills that declare `unit_execution` cannot be spawned as a monolith. The handoff must target the correct execution shape:

- `prep/[name]` for preparation work
- `batch/[name]` when batch infrastructure drives the execution
- `units/[name]` when a unit-level spawn is expected

For `batch/*` subroutines, provide the batch inputs required by the validator. For `units/*` subroutines, provide `unit_spec_path` in resolved inputs. The orchestrator passes `subroutines` through to the skill; it does not reinterpret the targets itself.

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

When verification passes, update the workspace-aware execution state at `specPath('orchestrator', 'state.md')`, write or update the next handoff metadata in Blueprint mode, and decide the next action. Use `/.spec/orchestrator/state.md` only for root activation fields such as `workspace:`.

## Enforcement Summary

1. Choose the correct skill before spawning.
2. Resolve inputs before writing the handoff.
3. Verify all path-backed inputs before writing the handoff.
4. Let the hook-owned classifier require fresh authority at hard boundaries and admit only provenance-backed continuation tiers elsewhere.
5. Write the handoff before the spawn call.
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
