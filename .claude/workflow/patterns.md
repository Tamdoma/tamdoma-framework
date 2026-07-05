# Workflow Patterns

## Pattern: Sequential Handoff

Skill A completes → Orchestrator validates → Skill B receives output

All communication goes through orchestrator. Skills never talk directly.

## Pattern: Parallel Work

Track per-item status, not per-phase. Multiple skills can work on different items.

### Parallel Unit Execution Model

For skills marked `parallelizable: true`, use the 3-phase model. **All parallelizable skills MUST have `unit_execution.batching` or `parallel_mode: internal` — see `orchestrator/parallel.md#parallelizable-skills-required-infrastructure`.**

```
PREP (Sequential)          UNIT EXECUTION (Parallel)       FINALIZE (Sequential)
─────────────────────────  ─────────────────────────────   ─────────────────────
Read shared/large ONCE  →  SPEC-FIRST: Unit spec has       Handle cross-unit work
Extract ALL data        →    everything needed             - Link graph validation
Write complete specs    →  If spec complete → no need      - Consistency checks
                             to read shared files          - Dedupe
                           On missing data: FAIL FAST      - Manifest rollup
```

### Token Efficiency Principle

Unit specs must contain **EVERYTHING** the unit agent needs. If prep does its job, units have no reason to read shared files.

| Phase | Reads | Why |
|-------|-------|-----|
| Prep | Large shared files (IA, meta-mapping, wireframes) | Read ONCE, extract per-unit data |
| Units | Only unit spec + manifest | ~2-3KB spec vs 50-80KB shared files |
| Finalize | All unit outputs | Cross-unit consistency, deduplication |

**Cost math:** `N × shared_file_size` = exponential waste. `N × unit_spec_size` = linear, minimal.

### Parallel Unit Contract (Skill-Agnostic)

Every parallelizable skill's `contracts.md` should define:

1. **Required unit spec fields** per `unit_type`
2. **Allowed reads** during unit execution (explicit list)
3. **Forbidden reads** during unit execution (explicit list)
4. **Failure mode:** Missing spec data → `status: failed` + reason (do NOT read shared files)

### N=1 Handling

Always use Prep → Unit → Finalize, even for single items:
- Consistent code path, no branching logic
- Simpler maintenance and testing

### Tool-Use Budgets

Budgets are **diagnostic guardrails**, not hard caps:
- Minimum baseline: read spec (1) + read manifest (1) + write artifact (1) + update manifest (1) = 4 calls
- Target: 6-8 calls per unit
- Log warning if exceeded; do NOT ship partial work to stay under budget

## Pattern: Direct mode (Framework Project)

Single task on existing framework project:
1. Parse user request
2. Identify skill via the catalog registry (no semantic search layer)
3. Spawn orchestrator with skill
4. Update state minimally
5. Report result

## Pattern: Direct mode (Integration)

Single task on project without framework:
1. Create minimal /.spec/ structure
2. Proceed as Direct mode

## Pattern: Resume After Break

Read state.md → check "Next Action" → verify last deliverable → continue

## Writing Quality Check

Blueprints that dispatch `write-content` for website page copy insert `content-quality-check` after `content-writing-verify` and before `design-system`.

The phase uses `test-content-quality` with `subroutines: [validation/run-content-quality]`, sets `checkpoint: true`, and keeps `content-writing-execution` at `checkpoint: false`. This creates one content-review checkpoint between writing and design while preserving deterministic verification before the operator approves downstream work.

Wired blueprints:

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

## Pattern: Deliverable Versioning

Before overwriting any deliverable:
1. Copy current to timestamped version in same folder
2. Keep last 5 versions
3. Delete older ones

## Pattern: Framework Extension

When extending the Tamdoma framework with new skills:

### Creator Skills Handle All Component Work

| What You Have | Skill |
|---------------|-------|
| Requirements for new skill | meta-create-skill |
| External docs (PDF, manual) | meta-create-skill (with doc as input) |
| Requirements for new blueprint | meta-create-blueprint |

### Example Spawns

Example spawn prompts use the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`).

Creating a new skill:
```
Canonical spawn lane prompt:
Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/[timestamp]__meta-create-skill.json

Input:
- name: homepage-copy
- description: ...
- category: writing
- output-type: artifact
- process-steps: ...
- validation-checks: ...

Output: /.claude/[prefix]-[name]/
```

Converting a PDF to a skill:
```
Canonical spawn lane prompt:
Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/[timestamp]__meta-create-skill-from-source.json

Input:
- source: /path/to/manual.pdf
- name: copywriting (extract requirements from source)
- category: writing

Output: /.claude/[prefix]-[name]/
```
