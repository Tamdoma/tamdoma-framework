# Batched Delivery System

> **Emergency fallback only.** For tasks producing multiple items (pages, mockups, wireframes), use **parallel execution** instead — spawn concurrent sub-agents, one item each. See `.claude/workflow/orchestrator/parallel.md` for the primary approach.

Batching applies when a **single atomic deliverable** exceeds Claude Code's output limits — for example, writing a 500-page site architecture as one document.

When batching re-spawns a worker, it still uses the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`).

---

## Why Batching?

Claude Code has a ~32K output token limit per API response. When an agent needs to produce more content than fits in one response, it delivers in batches.

---

## How It Works

```
Large deliverable (>25K tokens):

  Orchestrator → Spawn(Agent/Task)
      → Agent estimates size, creates manifest
      → Writes batch-001.md (~25K tokens)
      → Returns "BATCH_CONTINUE"
      → Orchestrator re-spawns agent
      → Writes batch-002.md (~25K tokens)
      → Returns "BATCH_CONTINUE" or "BATCH_COMPLETE"
      → Repeat until complete
      → Orchestrator reads all batches sequentially
```

---

## Token Budget Model

Sub-agents have two limits:

| Limit Type | Budget | Purpose |
|------------|--------|---------|
| **Context** | ~80K tokens | What agent can hold in memory (thinking + output) |
| **Output** | ~30K tokens | What agent can write per response |

**Context breakdown:**
- System prompt + CLAUDE.md: ~8K
- Agent + Skill definitions: ~6K
- Input from orchestrator: ~10K
- Thinking/reasoning: ~20K
- Output/deliverable: ~30K max
- Buffer: ~6K

---

## Batch Thresholds

| Deliverable Size | Action |
|------------------|--------|
| < 20K tokens | Ideal - single file delivery |
| 20-30K tokens | Near limit, consider batching |
| > 30K tokens | **MUST use batched delivery** |

---

## Batch File Structure

```
/.spec/[agent]/deliverables/[type]/[name]/
  _batch.yaml       # Manifest (tracks progress)
  batch-001.md      # First batch
  batch-002.md      # Second batch
  batch-003.md      # Third batch
  ...
```

---

## Manifest Example

```yaml
deliverable_name: site-architecture
skill: arch-create-local-business-ia
total_batches: 5
completed_batches: 5
status: complete

continuity:
  outline:
    - section: "Page Inventory"
      status: complete
      batch: 1
    - section: "Service Matrix"
      status: complete
      batch: 2
    # ...
```

---

## Agent Signals

Agents communicate batch status in their return message:

- **BATCH_CONTINUE** - More batches needed, orchestrator re-spawns
- **BATCH_COMPLETE** - All batches done, ready for sequential read
- **BATCH_FAILED** - Error occurred, includes recovery instructions

---

## Real-World Example

A site architecture for a business with 18 services × 30 locations (540 pages) produced:

| Batch | Tokens | Content |
|-------|--------|---------|
| 001 | 30K | Page inventory, URL hierarchy |
| 002 | 32K | Service-location matrix (Plumbing) |
| 003 | 32K | Service-location matrix (HVAC) |
| 004 | 24K | Service-location matrix (Electrical) |
| 005 | 18K | Navigation, templates, linking strategy |
| **Total** | **~136K** | **Complete architecture** |

---

## When to Use Batching

**Use batching when a single item is too large for one response** (>25K tokens) — not because you have many items. For many items, use parallel execution.

| Deliverable Size | Action |
|------------------|--------|
| Multiple items of any size | **Use parallel execution** (see `orchestrator/parallel.md`) |
| Single item < 20K tokens | Single response, no batching needed |
| Single item > 25K tokens | **Use batched delivery** (this doc) |

---

## Delta Handoffs

Delta handoffs are an optional extension to `handoff-v1` for revision, followup, or retry scenarios. Instead of re-running a skill on the full scope, a `delta` object in the handoff tells the skill to process only a subset of items.

**When to use delta:** Revision of existing output, followup to a prior skill run, retry of failed items.
**When to use full:** First-time setup, more than 50% of items changed, structural schema changes.

Key `delta` fields:

| Field | Description |
|-------|-------------|
| `reason` | One of: `revision`, `followup`, `retry` |
| `base_handoff_id` | ID of the original handoff being revised |
| `items_in_scope` | Items to process (non-empty) |
| `items_excluded` | Items explicitly excluded |
| `apply_to` | Target field mapping (e.g., `work.items`) |

Delta is a field extension, not a new mode. The `mode` field must remain `blueprint` or `direct`.

Before spawning a delta-scoped skill, verify 5 context sufficiency points:

1. **Manifest inputs present** — All required inputs from the skill manifest are still available after delta scoping
2. **Local context sufficient** — The skill has enough context without guessing (base deliverables exist and are current)
3. **Base handoff readable** — The original handoff at `delta.base_handoff_id` can be read and is valid
4. **Referenced artifacts current** — Logs, deliverables, and context files from the base run are not stale
5. **No missing pieces** — If any required context is missing, do not spawn; ask the user

If any point fails, do not spawn. Report what is missing.

## Next Steps

- [Concepts](concepts.md) - Understanding agents and orchestration
- [Architecture](architecture.md) - Where batch files are stored
- [Validation](validation.md) - How batches are validated
- `orchestrator/parallel.md` - Primary scaling approach (parallel execution)
