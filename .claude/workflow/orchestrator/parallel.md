# Parallel Execution

> **PRIMARY SCALING MECHANISM** - Use this first for any task that could scale.

## Scope

**Read this FIRST** for any task that produces multiple deliverables or when a skill explicitly declares parallel capability.

Use this runbook when either of these triggers is true:
- `work.items.length >= 3`
- the target skill contract explicitly declares `parallelizable: true`

This is the preferred approach for:
- Writing multiple pages (service pages, location pages, etc.)
- Creating multiple mockups or wireframes
- Any batch of similar atomic deliverables

**Only fall back to sequential batching when:**
- A single atomic unit exceeds output limits (rare)
- Dependencies require strict ordering between items

## Scaling Decision Tree

```
Work produces multiple items?
├── YES → Can items be atomized (one file per item)?
│         ├── YES → Use PARALLEL EXECUTION (this runbook)
│         │         └── Spawn in waves of up to 5 concurrent tasks
│         └── NO → Is item too large for single output?
│                   ├── YES → Use BATCHING (emergency fallback)
│                   └── NO → Write single file
└── NO → Write single file
```

## Parallel Execution Checklist

**Source:** 2025-12-18-parallel-skill-execution-review.md

For skills that support parallel execution (see skill frontmatter `parallelizable: true`):

**BLOCKING: If skill has `unit_execution` defined in frontmatter, you MUST use the bounded-batch prep + batch flow in this runbook. Monolithic spawns will be blocked by hooks.**

**ENFORCEMENT: `parallelizable: true` without `unit_execution.batching` or `parallel_mode: internal` is invalid — hooks will BLOCK.**

The durable dispatch carve-out lives at [skill-shape-contract.md#parallel-execution-mandate-carve-out](../skill-shape-contract.md#parallel-execution-mandate-carve-out). A handoff that targets a `unit_execution.batching` skill with `phases/whole-skill-default` or another non-batch partition is blocked with `PARALLEL_EXECUTION_MANDATE_VIOLATION`; the same code blocks `phases/whole-skill-default` against a `parallel_mode: internal` skill. The only compatibility path is the explicit `options.parallel_override` object documented in [handoff-schema.md](./handoff-schema.md).

## Parallelizable Skills: Required Infrastructure

All skills declaring `parallelizable: true` MUST have one of:

1. **`unit_execution.batching`** — Orchestrator-driven bounded parallelization. The orchestrator spawns `parallel_max` batch agents, each processing a subset of work items inline. Requires:
   - `unit_execution.batching.units_per_agent_per_round` (integer)
   - `unit_execution.batch_assignments_pattern` (path)
   - `unit_execution.allowed_prep` (array of prep subroutine paths)
   - At least one `batch/*` subroutine

2. **`parallel_mode: internal`** — Skill manages its own parallelism internally. The orchestrator spawns a single agent. Use this when items have cross-dependencies that prevent orchestrator-driven partitioning.

Hooks enforce this policy in `validate-parallel-execution.ts`.

Skills with `parallel_mode: internal` skip batch enforcement and item-count checks, but `phases/whole-skill-default` remains blocked because the skill must run its internal parallel lane.

### Pre-Parallel Spawn Checklist

- [ ] Verify skill has `parallelizable: true` in frontmatter
- [ ] Check `parallel_max` limit (default: 5)
- [ ] Verify `parallel_condition` is met (e.g., "Layout must exist first")
- [ ] Identify `shared_inputs` (same for all instances)
- [ ] Identify `unique_inputs` (different per instance)
- [ ] Confirm all shared dependencies exist (design system, layout components)
- [ ] Verify model is NOT haiku (structured metadata triggers safety refusals)

### Parallel Spawn Protocol

```yaml
# 1. Update state.md with parallel execution block
parallel_execution:
  active: true
  group_id: "pg-YYYY-MM-DD-NNN"
  mode: parallel-pages
  max_concurrent: 5
  tasks:
    - task_id: "task-001"
      skill: "[prefix]-[skill]"
      target: "[page-1]"
      status: "pending"
    - task_id: "task-002"
      ...

# 2. Spawn tasks in batches (max 5 concurrent)
# 3. Wait for all tasks in batch to complete
# 4. Collect execution logs from all tasks
# 5. Present batch checkpoint to user
```

### Parallel Handoff Templates

For skills that support parallel execution, the handoff includes a `work` block.

#### Approach 1: One Handoff Per Unit

Use this for true per-item parallelism on skills that do **not** declare `unit_execution.batching`.

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-22T19-00-00Z__content-homepage",
  "mode": "blueprint",
  "skill": "write-content",
  "blueprint": "local-business-website",
  "phase": "content",
  "inputs": {
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/ia/project.md",
    "page_to_write": "homepage"
  },
  "outputs": {
    "deliverable_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/homepage.md",
    "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/2026-01-22-homepage.md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-22T19:00:00Z"
  }
}
```

Spawn up to `parallel_max` concurrent workers through the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`), each with its own handoff file. If your received context does not contain `<!-- BEGIN INJECTED LIBRARIES -->` and you have a handoff path, read the handoff's `.libraries.md` sibling in full before dispatching to any subroutine.

#### Approach 2: Batch Handoff with `deliverable_dir`

Use this when one handoff covers multiple deliverables.

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-22T19-00-00Z__content-batch",
  "mode": "blueprint",
  "skill": "write-content",
  "blueprint": "local-business-website",
  "phase": "content",
  "inputs": {
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/ia/project.md"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/writing/pages/",
    "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/2026-01-22-batch.md"
  },
  "work": {
    "items": ["homepage", "about", "services", "contact"],
    "parallel_max": 5
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-22T19:00:00Z"
  }
}
```

When using `work.items`, prefer `deliverable_dir` rather than `deliverable_path`.

### Post-Parallel Completion Checklist

- [ ] All tasks in group completed or failed
- [ ] Execution logs collected for all tasks
- [ ] Failed tasks identified and logged
- [ ] Specification compliance verified (expected vs actual count)
- [ ] `parallel_execution` cleared from state.md
- [ ] `last_parallel_group` populated for audit trail

### Parallel Checkpoint Format

```
PARALLEL EXECUTION COMPLETE
===========================
Group: pg-YYYY-MM-DD-NNN
Mode: parallel-pages

Results:
| Worker | Target | Status | Log Path |
|------|--------|--------|----------|
| task-001 | homepage | ✅ Completed | /.spec/.../logs/... |
| task-002 | services | ✅ Completed | /.spec/.../logs/... |
| task-003 | about | ❌ Failed | (error: ...) |

Summary: 2/3 completed (67%)

Options:
A) Approve completed - Accept partial results
B) Retry failed - Re-spawn failed tasks
C) Review all - Show execution logs
D) Discard - Remove all results
```

### When NOT to Use Parallel Execution

- Skill has `parallelizable: false`
- Tasks have dependencies on each other's outputs
- First-item validation required (use sequential for first, then parallel)
- Less than 3 items total (overhead not worth it)
- Shared resource contention expected (e.g., same output file)

---

## Bounded Parallelization (Batched Execution)

> **DEFAULT MODE for unit_execution skills** - Required for skills with `unit_execution` defined.

### The Problem

Spawning N agents for N units causes massive overhead:
- 87 units = 87 spawns = ~826K tokens in spawn overhead alone
- Each spawn costs ~9.5K tokens (system prompt + library injection)

### The Solution: Bounded Batching

Spawn **`parallel_max` agents** (default 5) that each process a **batch** of units sequentially:
- 50 units / 5 agents = ~10 units per agent
- Spawn overhead: 5 x 9.5K = ~47.5K tokens (**94% reduction**)

### Token Savings

| Scenario | N-Agents Pattern | Bounded (5 agents) | Savings |
|----------|-----------------|-------------------|---------|
| 50 units (1 round) | 475K | 47.5K | **90%** |
| 100 units (2 rounds) | 950K | 95K | **90%** |
| 300 units (4 rounds) | 2.9M | 190K | **93%** |

Round-based execution scales linearly: spawn overhead = `parallel_max × 9.5K × total_rounds`

### Bounded Execution Protocol

#### Pre-Spawn Checklist

- [ ] `_batch-assignments.yaml` exists at `[spec_output_path]/_batch-assignments.yaml`
- [ ] All units have `batch.batch_id` in their specs
- [ ] Manifest includes `batching.total_batches` count
- [ ] Total rounds computed if units > (parallel_max x units_per_round)

#### State Update

```yaml
parallel_execution:
  active: true
  group_id: "pg-YYYY-MM-DD-NNN"
  mode: bounded-batch          # NEW mode for batched execution
  max_concurrent: 5            # Uses SKILL.md parallel_max (default 5)
  total_batches: 5
  current_round: 1
  total_rounds: 1              # > 1 for large-scale (units > parallel_max × 15)
  tasks:
    - task_id: "batch-001"
      skill: "write-content"
      subroutines: ["batch/batch-writer"]
      batch_id: 1
      status: "pending"
    - task_id: "batch-002"
      ...
```

#### Spawn Pattern

Spawn `parallel_max` batch-writer agents in parallel through the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`) (default 5):

```
FOR batch_id IN 1..min(total_batches, parallel_max):
  CREATE handoff JSON:
    {
      "$schema": "handoff-v1",
      "id": "YYYY-MM-DDTHH-MM-SSZ__batch-{batch_id}",
      "mode": "blueprint",
      "skill": "write-content",
      "subroutines": ["batch/batch-writer"],
      "inputs": {
        "output_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/",
        "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/ia/project.md",
        "batch_id": {batch_id},
        "manifest_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/manifest.yaml",
        "batch_assignments_path": "/.spec/workspaces/[workspace]/context/writing/project/unit-specs/_batch-assignments.yaml"
      },
      "outputs": {
        "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/writing/pages/",
        "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/batch-{batch_id}.md"
      }
    }

  SPAWN worker:
    subagent_type: general-purpose
    prompt: |
      Handoff ($ARGUMENTS): [handoff_path]
      IMPORTANT: Execute Step 0 and any additional Step 0.x startup steps defined by this skill before dispatching to any subroutine.
```

#### Prep Phase Handoff

Use a dedicated prep handoff before spawning batch writers:

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-27T10-00-00Z__content-prep",
  "mode": "blueprint",
  "skill": "write-content",
  "subroutines": ["prep/extract-unit-specs"],
  "blueprint": "local-business-website",
  "phase": "content",
  "inputs": {
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/ia/project.md",
    "business_data_path": "/.spec/shared/business/",
    "spec_output_path": "/.spec/workspaces/[workspace]/context/writing/project/unit-specs/",
    "output_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/",
    "meta_mapping_path": "/.spec/seo/deliverables/meta-mapping.md"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/context/writing/project/unit-specs/",
    "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/2026-01-27-prep.md"
  }
}
```

The prep phase writes unit specs plus `_batch-assignments.yaml`.

#### Handoff Template for Batch Agent

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-27T10-00-00Z__batch-3",
  "mode": "blueprint",
  "skill": "write-content",
  "subroutines": ["batch/batch-writer"],
  "blueprint": "local-business-website",
  "phase": "content",
  "inputs": {
    "output_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/",
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/ia/project.md",
    "batch_id": 3,
    "manifest_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/manifest.yaml",
    "batch_assignments_path": "/.spec/workspaces/[workspace]/context/writing/project/unit-specs/_batch-assignments.yaml"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/writing/pages/",
    "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/2026-01-27-batch-3.md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-27T10:00:00Z"
  }
}
```

### Round-Based Execution (Units Exceed Single Round Capacity)

When total units exceed what `parallel_max` agents can process in one round, use round-based execution:

```
Threshold: parallel_max × units_per_agent_per_round = 5 × 15 = 75 units

Example: 100 units
  Round 1: 5 agents × 15 units = 75 units
  Round 2: 5 agents × 5 units = 25 units (remaining)
  Total: 2 rounds

Example: 50 units (under threshold)
  Round 1: 5 agents × ~10 units each = 50 units
  Total: 1 round (no additional rounds needed)
```

#### Round-Based Protocol

```
# Compute rounds (always compute, even if total_rounds = 1)
units_per_round = parallel_max × units_per_agent_per_round  # 5 × 15 = 75
total_rounds = ceil(total_units / units_per_round)

# Execute rounds sequentially
FOR round IN 1..total_rounds:
  1. Update state.md: current_round = {round}
  2. Compute unit slice for this round:
     start_idx = (round - 1) × units_per_round
     end_idx = min(round × units_per_round, total_units)
  3. Each batch processes its portion of this round's units
  4. Spawn parallel_max batch-writer agents in parallel
  5. Wait for all to complete
  6. Aggregate results
  7. IF any critical failures: CHECKPOINT to user
  8. Continue to next round (if any)
```

### Batch Execution Flow

```
PREP PHASE                    BOUNDED EXECUTION              FINALIZE
────────────────────────      ─────────────────────────      ─────────
1. extract-unit-specs    →    3. Spawn 5 batch-writers  →    5. Aggregate
2. Compute batch              4. Each processes ~10 units     6. Cross-unit
   assignments                   sequentially inline          7. Manifest rollup
```

### Bounded Execution Checkpoint

```
BOUNDED BATCH EXECUTION COMPLETE
================================
Group: pg-2026-01-27-001
Mode: bounded-batch
Round: 1/1

Batch Results:
| Batch | Units | Completed | Failed | Status |
|-------|-------|-----------|--------|--------|
| 1 | 10 | 10 | 0 | complete |
| 2 | 10 | 9 | 1 | partial |
| 3 | 10 | 10 | 0 | complete |
| 4 | 10 | 10 | 0 | complete |
| 5 | 10 | 10 | 0 | complete |

Summary: 49/50 completed (98%)
Failed units: services-hvac (Missing inputs.seo.title)

Token usage: ~200K (vs ~475K for N-agents pattern)
Savings: 58% reduction

Options:
A) Approve completed - Accept 49 pages
B) Retry failed - Re-run batch 2 for failed unit
C) Review all - Show batch execution logs
D) Discard - Remove all results
```

### BLOCKING: Batching Required

**If skill has `unit_execution` with `batching` config, _batch-assignments.yaml MUST exist.**

Missing batch assignments → BLOCK spawn (not fallback to N-agents).

The N-agents-for-N-units pattern is deprecated and removed for unit_execution skills.

Collapsed compatibility runs are allowed only through `options.parallel_override` with `reason`, `authorized_by`, and `applies_to_round`. The hook records every accepted override as `parallel-mandate-override` notice metadata on `RuleResult.notices[]`.

### Parallel Execution Modes

| Mode | Use Case | Example |
|------|----------|---------|
| `parallel-pages` | Multiple pages with shared context | Writing 10 service pages |
| `parallel-multi-skill` | Different skills, no dependencies | Content + QA simultaneously |
| `parallel-phases` | Blueprint phases with `parallel-with` | SEO Planning + Wireframes |
| `wave-based` | Phases with dependencies | Layout → Pages (parallel) |

### Blueprint Parallel Phases

When a blueprint phase has `parallel-with: <other-phase>` in frontmatter:

```yaml
phases:
  - name: seo-planning
    skill: test-audit-technical-seo
    scope: planning
    parallel-with: wireframes  # <-- runs at same time
  - name: wireframes
    skill: arch-create-wireframe
```

Orchestrator behavior:
1. Spawn both phases simultaneously through the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`) with handoff JSON
2. Wait for both to complete before proceeding
3. Pass both outputs to the next phase
4. If either fails, handle according to each phase's `failure-action`

## Multi-Skill Tasks

Some tasks require sequential skill spawns. Common patterns:

| Work Pattern | Skill Sequence |
|--------------|----------------|
| "Create and test X" | create-skill → code-review |
| "Build and verify X" | astro-development → code-review |
| "Design IA and write copy" | create-ia → write-content |
| "Fix bug and add improvement" | Responsible skill → distill |

When spawning multiple skills:
1. Spawn the first skill through the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`), wait for completion
2. **Read the execution log** (ALL skills produce logs)
3. Pass context from log to next skill
4. Spawn next skill with context from first

## Adding Batch Support to an Existing Skill

> Use this checklist when onboarding an existing skill to bounded parallelization.

### Prerequisites

- The skill has subroutines that perform independent per-item work (per page, per template, per component)
- Items are truly independent — no shared writes between units during batch execution
- The framework's shared batch-writer template exists at `/.claude/skills/_shared/subroutines/batch/batch-writer-base.md`

### Onboarding Checklist (Atomic Migration Order)

**CRITICAL:** Follow this order exactly. Subroutines and tests FIRST, frontmatter switch LAST. The skill is non-runnable between frontmatter switch and subroutine creation — the validator blocks skills with `unit_execution` that lack matching subroutines.

**IMPORTANT:** One control plane only. Do NOT combine `unit_execution` with `parallel_mode: internal` on the same skill. The validator short-circuits all `unit_execution` enforcement when `parallel_mode: internal` is declared. Choose one.

1. **Identify the batch unit** — What is the atomic work item? (one page, one template type, one check category). Confirm units are truly independent: no shared file writes, no cross-unit coordination during batch execution. Shared reads (design tokens, brand voice, kit files) are fine.

2. **Create prep subroutine** — `subroutines/prep/compute-batch-assignments.md`
   - Template: `/.claude/skills/_template/subroutines/_example-prep.md`
   - Reads inventory, partitions into batches, writes immutable `_batch-assignments.yaml`
   - Output paths must be under `.spec/` (containment enforcement in `manifest-enforcement.ts`)
   - Include phase gates if batch execution depends on prior phases completing

3. **Create batch subroutine** — `subroutines/batch/[name].md`
   - Template: `/.claude/skills/_template/subroutines/_example-batch.md`
   - Contract: `/.claude/skills/_shared/subroutines/batch/batch-writer-base.md`
   - Unit-local work only — NO writes to shared artifacts
   - Inline execution (no separate spawned workers for individual units)
   - Continue-on-failure + manifest sync after each unit

4. **Create finalize subroutine** (if needed) — `subroutines/finalize/[name].md`
   - Required when batch units produce partial outputs that need merging
   - Aggregates per-unit outputs into final deliverables
   - Writes shared artifacts in single-writer context (e.g., merged reports, index files)
   - See: `/.claude/workflow/patterns.md` for the Prep → Unit → Finalize model

5. **Create unit subroutines** (optional) — `subroutines/units/[type].md`
   - For skills with multiple unit types that need different execution logic
   - Called inline by the batch writer based on `unit_type` dispatch
   - Template: `/.claude/skills/_template/subroutines/_example.md`

6. **Run validator tests:**
   ```bash
   bun .claude/hooks/tests/test-batch-prep-enforcement.ts
   bun .claude/hooks/tests/test-manifest-enforcement-batch.ts
   ```

7. **Update SKILL.md subroutine table** — Add entries for the new prep, batch, and finalize subroutines

8. **Update SKILL.md frontmatter** (LAST):
   ```yaml
   parallelizable: true
   parallel_dimension: [pages|components|tasks]
   parallel_max: 5
   unit_execution:
     spec_path_pattern: "/.spec/[workspace]/context/[project]/unit-specs/"
     manifest_path_pattern: "/.spec/[workspace]/context/[project]/manifest.yaml"
     batch_assignments_pattern: "/.spec/[workspace]/context/[project]/_batch-assignments.yaml"
     subroutine_path: "subroutines/batch/"
     batching:
       units_per_agent_per_round: 5
     allowed_prep:
       - "prep/compute-batch-assignments"
   ```

9. **Smoke test** — Run the skill with a small item count (2-3 items) to verify the full prep → batch → finalize flow works end-to-end.

### Verification

```bash
# Validator tests pass
bun .claude/hooks/tests/test-batch-prep-enforcement.ts
bun .claude/hooks/tests/test-manifest-enforcement-batch.ts

# New subroutines exist
ls .claude/skills/[skill]/subroutines/prep/
ls .claude/skills/[skill]/subroutines/batch/
ls .claude/skills/[skill]/subroutines/finalize/  # if applicable
```

---

## Step-Level Parallelism

> Convention for concurrent different subroutines within a single skill run.

### What It Is

Step-level parallelism is when two or more subroutines within a single skill run are independent of each other and could execute concurrently. This is distinct from item-level parallelism (same subroutine x N items), which is handled by the bounded-batch protocol above.

**Examples:**
- VOC research + Rule-of-One research (both are independent research steps)
- Three independent test check categories running simultaneously
- Token-exchange setup + accessibility audit after shell is built

### Convention: Skill-Managed, Not Validator-Enforced

Step-level parallelism is **advisory documentation** — the validator does not enforce or block it. Skills that want concurrent subroutines should:

1. **Document independent steps** in their SKILL.md process section with a note like: `Steps 3a and 3b are independent and may run concurrently.`
2. **Use the orchestrator's multi-spawn pattern** — the orchestrator spawns multiple calls through the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`) in a single message for the independent subroutines.
3. **Ensure no shared writes** between concurrent subroutines — same rule as item-level batching.

### Why Not Validator-Enforced

Enforcing step-level dependencies in the validator would require modeling the full subroutine DAG per skill — significant complexity for limited benefit. The validator focuses on item-level parallelism where the enforcement value (preventing N-agent overhead, ensuring batch infrastructure) is much higher.

---

## Related Runbooks

- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure
- [handoff-schema.md](./handoff-schema.md) - Handoff fields used by parallel and batch flows
- [interaction-checkpoints.md](./interaction-checkpoints.md) - Checkpoint protocols
- [batching.md](./batching.md) - **Emergency fallback only** - for when a single atomic unit exceeds output limits

---

## Phase-Level Decomposition

> How blueprint phases become sub-phases and how the orchestrator sequences them.

See [phase-decomposition-rules.md](../phase-decomposition-rules.md) for the full rule set.

### How Phases Become Sub-Phases

Complex blueprint phases decompose into sub-phases in two ways:

1. **Lifecycle sub-phases** -- A skill with `unit_execution` (prep/batch/finalize) produces one sub-phase per lifecycle stage. The orchestrator manages each stage as a separate spawn: prep once, batch N times, finalize once.
2. **Dispatch sub-phases** -- One or more subroutines that run independently become a sub-phase entry in the blueprint YAML, targeted via the `subroutines:` handoff field.

Setup steps that produce no verifiable disk artifacts (environment detection, config reads) fold into the nearest lifecycle's prep subroutine as phase gates rather than becoming sub-phases.

### Fork/Join with `parallel-with`

Sub-phases that can execute concurrently use `parallel-with: [sibling-name]` to form a cohort:

```yaml
- name: development-data-extraction
  skill: dev-build-astro
  scope: data-extraction
- name: development-component-build
  skill: dev-build-astro
  scope: component-build
  parallel-with: development-data-extraction
- name: development-foundation-verify
  skill: test-verify
  scope: foundation
  subroutines:
    - verify/content-extraction-coverage
    - verify/component-coverage
- name: development-page-assembly
  skill: dev-build-astro
  scope: page-assembly
  checkpoint: true
```

The orchestrator spawns `development-data-extraction` and `development-component-build` simultaneously. Both must complete before the explicit verification phase and `development-page-assembly` begin.

### Verification Between Sub-Phases

Parallel work phases still receive deterministic deliverable verification from hooks. When the blueprint needs deeper cross-reference checks before the next build step, insert an explicit `test-verify` phase after the cohort.

Typical uses:
1. **Foundation verification** -- cross-check extracted content and component references before assembly
2. **Render verification** -- validate built output after the assembly phase

### Orchestrator Flow

After each sub-phase completes:

1. **Verify outputs** -- hooks run deterministic deliverable verification after each skill phase.
2. **Construct next sub-phase handoff** -- Use the current sub-phase's output paths as inputs for the next sub-phase. The handoff JSON's `inputs` object references the artifacts produced by the prior sub-phase.
3. **Cohort barrier** -- If the next sub-phase has no `parallel-with` but the current sub-phase does, wait for all cohort members to complete before proceeding.
4. **Advance phase** -- Update `state.md` with the next sub-phase name and spawn it.
