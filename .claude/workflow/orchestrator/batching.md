# Batch Handling Protocol

> **EMERGENCY FALLBACK ONLY** - Use parallel execution first!
> See: [parallel.md](./parallel.md) for the PRIMARY scaling mechanism.

## Scope

**Read this when:** Sub-agent encounters output limits AND cannot spawn parallel tasks, or when sequential batching is the only viable option.
**Skip this when:** Deliverables can be atomized and parallelized (preferred approach).

**IMPORTANT:** Before using batching, consider:
1. Can the deliverable be split into atomic units (one file per page/item)?
2. Can those atomic units be spawned in parallel waves of up to 5?
3. If YES to both → Use parallel execution, NOT batching

Batching is a legacy pattern preserved for edge cases where:
- A single atomic unit exceeds output limits (rare)
- Sequential processing is required (dependencies between sections)

## Emergency Batch Handling Protocol

**NOTE:** When sub-agents produce large deliverables (>70K tokens) that cannot be atomized, they use batched delivery.

### Token Budget for Sub-Agents

Sub-agents have two limits to consider:

**1. Output Limit (~32K):** What agent can *write* per response
**2. Context Budget (~80K):** What agent can *hold in memory* while working

| Budget Item | Tokens |
|-------------|--------|
| System prompt + CLAUDE.md | ~8K |
| Agent + Skill definitions | ~6K |
| Input from orchestrator | ~10K |
| Thinking/reasoning | ~20K |
| **Output/deliverable** | **~30K max** |
| Buffer | ~6K |
| **Total Context** | **~80K** |

**Batch Thresholds:**

| Threshold | Action |
|-----------|--------|
| < 20K tokens | Ideal batch size |
| 20-30K tokens | Acceptable, near limit |
| > 30K tokens | **BLOCKED** - exceeds output limit |

**Recommended:** Target ~20K tokens per batch for reliable delivery.

### Recognizing Batched Delivery

Sub-agents signal batch status in their return message:

**BATCH_CONTINUE:**
```
BATCH_CONTINUE
Manifest: /.spec/[agent]/deliverables/[type]/[name]/_batch.yaml
Completed: batch-001.md (28,500 tokens)
Next section: [section name]
```

**BATCH_COMPLETE:**
```
BATCH_COMPLETE
Manifest: /.spec/[agent]/deliverables/[type]/[name]/_batch.yaml
Total batches: 3
Ready for sequential read.
```

**BATCH_FAILED:**
```
BATCH_FAILED
Manifest: /.spec/[agent]/deliverables/[type]/[name]/_batch.yaml
Reason: [description]
Recoverable: true
```

### Handling BATCH_CONTINUE

When a sub-agent returns `BATCH_CONTINUE`:

1. Read the manifest at declared path
2. Update `state.md` with active batch tracking:
   ```yaml
   active_batch:
     manifest_path: /.spec/[agent]/deliverables/[type]/[name]/_batch.yaml
     current_batch: 2
     started_at: [ISO8601]
     agent: [prefix]-[name]
   ```
3. Re-spawn the agent with batch continuation context (see below)
4. Loop until `BATCH_COMPLETE` or `BATCH_FAILED`

### Batch Continuation Spawn Template

```
You are [prefix]-[agent-name].

**BATCH CONTINUATION - DO NOT START OVER**

Batch Context:
- Manifest: /.spec/[agent]/deliverables/[type]/[name]/_batch.yaml
- Previous batches: batch-001.md, batch-002.md, ... (DO NOT RE-READ)
- Last section completed: [from manifest]
- Continue from: [next_section_planned from manifest]
- Remaining estimate: ~[N] batches

Instructions:
1. Read the batch manifest (NOT previous batch content)
2. Continue writing from the specified section
3. Write next batch to: batch-[NNN].md
4. Update manifest with progress
5. Return BATCH_CONTINUE or BATCH_COMPLETE

Skills to use:
- /.claude/skills/[prefix]-[skill]/SKILL.md

Token Budget:
- Max batch size: 30K tokens
- Target batch size: ~20K tokens
- Split at logical boundaries (H2 headings preferred)
```

### Handling BATCH_COMPLETE

When a sub-agent returns `BATCH_COMPLETE`:

1. Read the manifest to get batch list
2. Verify all batch files exist using `.claude/hooks/infrastructure/verify-deliverables.ts`
3. **Context-optimized verification** (see below)
4. Clear `active_batch` from state.md
5. Proceed with normal workflow

### Context-Optimized Verification (Default)

**IMPORTANT:** To minimize orchestrator context consumption, use this verification strategy:

**Default: Manifest + Spot-Check**
1. Read the manifest (`_batch.yaml`) - get batch count, sections, status
2. Verify all batch files **exist** using Glob (not Read)
3. **Spot-check 1 batch** (usually the last one) for completeness
4. If spot-check passes → proceed
5. If spot-check fails → read more batches or spawn QA skill

**When to read all batches:**
- User explicitly requests full content review
- QA/verification skill needs deep analysis
- You need specific content from multiple batches

**DO NOT** read all batches "just in case" - this consumes significant context.

```
# Good: Context-efficient
Glob: /.spec/.../deliverables/name/batch-*.md  → verify files exist
Read: /.spec/.../deliverables/name/_batch.yaml → manifest
Read: /.spec/.../deliverables/name/batch-003.md → spot-check last

# Avoid: Context-heavy
Read: batch-001.md, batch-002.md, batch-003.md → all batches
```

### Handling BATCH_FAILED

When a sub-agent returns `BATCH_FAILED`:

1. Log failure to `state.md` and execution log
2. Check if `recoverable: true` in manifest
3. If recoverable:
   - Option A: Re-spawn agent with batch continuation context (automatic retry)
   - Option B: Report to user for guidance
4. If not recoverable:
   - Delete partial batches
   - Report to user

### Verifying Batched Deliverables

For batched deliverables, verify the directory structure:

```
/.spec/[agent]/deliverables/[type]/[name]/
  _batch.yaml       # Manifest must exist
  batch-001.md      # All batches up to completed_batches must exist
  batch-002.md
  ...
```

Use the verification utility with the directory path:

```bash
bun .claude/hooks/infrastructure/verify-deliverables.ts .spec/agent/deliverables/type/name/
```

## Related Runbooks

- [verification.md](./verification.md) - General deliverable verification
- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure
- [handoff-schema.md](./handoff-schema.md) - Handoff outputs and batch field contract
- [parallel.md](./parallel.md) - Parallel execution (different from batching)
