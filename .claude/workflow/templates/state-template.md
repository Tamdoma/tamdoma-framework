# Project State

## Current Status

- **Mode:** [blueprint|direct]
- **Blueprint:** [blueprint name or N/A for Direct mode]
- **Phase:** [phase name or N/A for Direct mode]
- **Phase Index:** [0-based index in blueprint.phases array, or N/A]
- **Active Skill:** [skill name or None]
- **Blocked:** [Yes/No]

## Root Activation YAML Frontmatter

```yaml
---
_schema_version: "1.1.0"
_created_with: "tamdoma-framework/1.0.0"
workspace: null
last_updated: null
blueprint_call: null
---
```

## Workspace Runtime YAML Frontmatter (for hooks)

```yaml
---
mode: blueprint
workspace: website
blueprint: local-business-website
workflow_state: ready  # not_started|initializing|ready|phase_active|phase_review|blocked|failed|completed|awaiting_operator_resume
phase: information-architecture  # blueprint phase name
current_phase_index: 0
phase_entered_at: null  # epoch ms, written by advance-phase.ts or enter-blueprint.ts
active_skill: null
active_agent: null
blocked: false
last_updated: null
revision: null
---
```

**Note:** `workflow_state` tracks state machine transitions (validated by hooks), while `phase` tracks blueprint phase names.

## Progress (Blueprint mode)

| Phase | Skill | Status | Completed |
|-------|-------|--------|-----------|
| [phase-name] | [skill-name] | [Not started/In progress/Complete] | [YYYY-MM-DD or -] |

## Recent Actions (Direct mode)

| Date | Agent | Work | Output |
|------|-------|------|--------|
| [YYYY-MM-DD] | [agent] | [description] | [path] |

## Pending Questions

- None

## Pending Checkpoint

```yaml
# Remove this block when checkpoint is resolved
pending_checkpoint:
  type: null           # pre_phase | post_phase | parallel-group-complete | parallel-group-partial
  severity: null       # critical | standard | advisory
  phase: null          # phase name
  status: null         # awaiting_user | approved | stopped
  context: null        # brief summary of what's being asked
  deliverables: []     # list of paths (if post_phase)
  asked_at: null       # ISO8601 timestamp
  resolved_at: null    # ISO8601 timestamp when user responded
  # For parallel execution checkpoints:
  group_id: null       # parallel group ID (if parallel checkpoint)
  completed_tasks: null # number completed
  failed_tasks: null    # number failed
  total_tasks: null     # total in group
```

**Checkpoint Gate:** For phases with `checkpoint: true`, a hard checkpoint gate is stored in the active execution `.spec/orchestrator/.hook-state.json` under `checkpoint_gate` (workspace-local when `workspace:` is set, root otherwise). This gate:
- Is set automatically when the skill completes
- Blocks Skill spawns targeting later phases
- Persists across sessions until the checkpoint resolves
- Resolves when the operator approves in words and the orchestrator runs `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`, when `CHECKPOINT OVERRIDE: SKIP` waives it, or when a satellite stop action marks it `stopped`
- Status values: `awaiting_user`, `approved`, `stopped`

## Parallel Execution (PE1: when active)

```yaml
# Present when parallel execution is active, null otherwise
parallel_execution:
  active: true
  group_id: "pg-YYYY-MM-DD-NNN"
  mode: parallel-pages    # parallel-pages | parallel-multi-skill | wave-based
  max_concurrent: 5
  tasks:
    - task_id: "task-001"
      skill: "[prefix]-[skill-name]"
      agent: "[prefix]-[agent-name]"
      target: "[target-name]"
      status: "in-progress"    # pending | in-progress | completed | failed | blocked
      started: "ISO8601"
      completed: null          # ISO8601 when done
      log_path: null           # path when completed
      wave: 1                  # for wave-based execution
      dependencies: []         # task IDs this depends on
  waves:                       # for wave-based mode only
    - wave_number: 1
      status: "in-progress"
      task_ids: ["task-001", "task-002"]

# Record of last completed parallel execution
last_parallel_group:
  group_id: "pg-YYYY-MM-DD-NNN"
  completed: "ISO8601"
  tasks_completed: 4
  tasks_failed: 1
  user_action: "approved-partial"  # approved-all | approved-partial | retry-failed | discarded
```

## Next Action

[Specific next step]

## Last Updated

[YYYY-MM-DD HH:MM]

---

<!--
STATE COMPACTION POLICY

Keep state.md SMALL to minimize context consumption on startup/resume.

RULES:
1. Progress table: Keep only last 5 phases. Archive older to state.history.md
2. Recent Actions: Keep only last 3 entries. Archive older to state.history.md
3. Pending Checkpoint: Remove block once resolved (don't keep history)
4. Parallel Execution: Clear when group completes. Only keep last_parallel_group summary.

THRESHOLDS:
- If state.md > 2KB: Archive history sections to state.history.md
- If Progress table > 10 rows: Archive older completed phases
- If Recent Actions > 5 rows: Archive older entries

HANDOFFS (active execution .spec/orchestrator/handoffs/):
- Keep handoff files minimal and structured (one JSON per invocation)
- Never copy full deliverable or full log content into handoffs
- Store references via `outputs.log_path` and `outputs.deliverable_path` in each handoff JSON

Target size: state.md < 1KB for most projects
-->
