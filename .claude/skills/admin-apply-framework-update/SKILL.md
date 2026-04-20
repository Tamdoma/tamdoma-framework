---
name: admin-apply-framework-update
version: "1.0.0"
_schema_version: "3.0.0"
description: |
  Applies upstream Tamdoma framework updates to the active project state. Detects renamed skills,
  new handoff schema fields, blueprint phase changes, and new admin capabilities. Updates state.md
  to align completed-phase skill references with current generalized names. Produces a framework
  update log documenting all changes applied, skipped, or requiring manual attention.
model: sonnet
tools: Read, Write, Glob, Grep, Bash
output-type: log
workspace: admin

context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
user-invocable: true
argument-hint: "[handoff-json-path]"
---

# admin-apply-framework-update

## Purpose

Reconciles the project's orchestrator state with upstream framework changes after a `git pull` or merge. Ensures state.md references current skill names, acknowledges new blueprint phases, and documents what changed — without touching completed deliverables.

## When to Use

- After pulling framework updates from upstream
- When skill names have been renamed/generalized
- When the blueprint adds new phases or handoff schema fields
- When new admin skills or capabilities are added

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths from `handoff.outputs.*`

### Input Validation (BLOCKING)

Required inputs:
- [ ] `state_path`: Path to `/.spec/orchestrator/state.md`
- [ ] `blueprint_path`: Path to active blueprint file (e.g., `/.claude/workspaces/website/blueprints/national-brand-website.md`)

Optional inputs:
- [ ] `commit_range`: Git commit range to diff (e.g., `HEAD~5..HEAD`). Default: `HEAD~10..HEAD`
- [ ] `dry_run`: Boolean. If true, report changes without applying. Default: false

OUTPUT the INPUT VALIDATION block before proceeding.

### 1. Detect Framework Changes

Analyze git diff for the specified commit range, focusing on:

```bash
git diff $commit_range --stat -- .claude/
```

Categorize changes into:

| Category | Detection Pattern |
|----------|------------------|
| **Skill renames** | Old skill directory deleted + new skill directory added with similar content |
| **New skills** | New `SKILL.md` files in `.claude/skills/` |
| **Removed skills** | Deleted `SKILL.md` files |
| **Blueprint changes** | Diff in `.claude/workspaces/[package]/blueprints/[active-blueprint].md` |
| **Handoff schema changes** | Diff in `.claude/workflow/orchestrator/handoff-schema.md` |
| **Skill metadata changes** | Skill description and contract changes |
| **Orchestrator changes** | Diff in `.claude/workflow/orchestrator.md` or subdirectory |
| **New subroutines** | New `.md` files in skill `subroutines/` directories |
| **Dependency map changes** | Diff in `.claude/workflow/skill-dependencies.yaml` |

### 2. Build Rename Map

For each detected skill rename, build a mapping:

```yaml
renames:
  - old: arch-create-local-business-ia
    new: arch-create-ia
  - old: write-local-content
    new: write-content
```

Cross-reference with:
- `skill-dependencies.yaml` producer_skill values
- Skill names and descriptions under `.claude/skills/`
- Blueprint phase skill assignments

### 3. Read Current State

Read `/.spec/orchestrator/state.md` and extract:
- `blueprint` name
- `phase` (current)
- Completed phases list (with skill names if mentioned)
- Active skill
- Next action

### 4. Read Active Blueprint

Read the active blueprint and extract:
- Phase list with skill assignments
- New phases not present in state's completed list
- Changed skill names in existing phases

Build two reconciliation data structures:

1. **`blueprint_phase_names`**: A set of all `phases[].name` values from the blueprint YAML frontmatter. This is the authoritative list of valid phase names.

2. **`phase_renames`**: A mapping of old phase name → new phase name. Derive from the git diff of the blueprint file using `commit_range` (Step 1): extract the old blueprint's `phases[].name` array from `git show <old-ref>:<blueprint-path>` and diff against the current blueprint's `phases[].name` array. Only include unambiguous 1:1 mappings (e.g., a phase removed at index N and a new phase added at the same index with the same skill assignment). If any mappings are ambiguous (one-to-many, many-to-one, or low-confidence positional match), emit `MANUAL ATTENTION: ambiguous phase rename mapping — [old names] cannot be auto-mapped to [new names]` and exclude those entries from `phase_renames` (they will be treated as removals + additions, which the operator can correct). If the old blueprint content is unavailable via git (e.g., new blueprint, shallow clone), emit `MANUAL ATTENTION: cannot derive phase renames — old blueprint not in commit range` and leave `phase_renames` empty (do not infer from state.md, which may contain stale names). Keep `phase_renames` separate from the skill rename map in Step 2 — skill names and phase names are distinct domains.

### 5. Apply State Updates

Update `state.md`:

1. **Rename skill references** in completed phases using the skill rename map from Step 2
2. **Rebuild remaining phases** using the reconciliation algorithm below
3. **Update `last_updated`** timestamp
4. **Add `framework_update_applied`** timestamp to frontmatter
5. **Preserve all existing content** (completed phase details, data gaps, summaries)

#### Remaining Phases Reconciliation Algorithm

1. **Anchor to frontmatter:** Read `current_phase_index` from state.md frontmatter — this is the sole authority for phase position. Cross-check against `phase` name: if `blueprint.phases[current_phase_index].name !== state.phase`, attempt name-based remap (find index `i` where `blueprint.phases[i].name === state.phase`). If remap fails, halt with `MANUAL ATTENTION: phase index/name mismatch cannot be resolved`.

2. **Derive remaining phases:** Remaining phases = blueprint `phases` array from `(current_phase_index + 1)` to end. This is the exact ordered tail — no other source. Do not carry forward phase names from the previous state.md.

3. **Apply phase renames to old annotations:** Before discarding the old remaining phases, apply `phase_renames` (from Step 4) to each old remaining phase name. Then, for each new remaining phase, check if the old remaining phases had annotations (e.g., "Previously skipped", "Phase reset") under a matching name — carry those annotations forward.

4. **Emit remaining phases table:** Output the remaining phases from step 2, in blueprint order, with any carried-forward annotations.

5. **Log phantom removals:** Any old remaining phase name that is not in `blueprint_phase_names` (after `phase_renames` application) is logged as "removed (phantom phase)" in the reconciliation output.

### 5.1. Reconcile Active Reset/Revision Blocks

If `phase_reset` is not null, reconcile `phase_reset.phases_remaining`:
- Apply `phase_renames` to each entry
- Filter to only include names present in `blueprint_phase_names`
- Log any removed entries

If `revision` is not null, apply the same logic to `revision.phases_remaining`.

**Post-reconcile invariant guards (BLOCKING):**
- If `phase_reset`/`revision` is non-null after reconciliation, `phases_remaining` must be non-empty
- The current `state.phase` must be present in the active block's `phases_remaining` if the block is active for the current phase
- **If reconciliation would violate either invariant:** do NOT persist the destructive write. Instead, log the conflict and emit `MANUAL ATTENTION: active [phase_reset|revision] block would become invalid after reconciliation — orchestrator must resolve (close the block or re-map phases)`.

**Safety rules:**
- NEVER modify deliverable files — only state.md
- NEVER change `phase` or `current_phase_index` — that's the orchestrator's job
- NEVER delete completed phase entries
- If `dry_run: true`, output the diff but don't write

### 6. Verify Deliverable Paths

Check that existing deliverables are at paths the updated blueprint/skills expect:

```
For each completed phase:
  expected_path = blueprint.phase[n].output_path_pattern
  actual_path = state.completed_phases[n].deliverable_path
  If mismatch: log warning (do NOT move files)
```

### 7. Write Framework Update Log

Write to `handoff.outputs.log_path`:

```markdown
---
created: [YYYY-MM-DD]
skill: admin-apply-framework-update
status: complete
---

# Framework Update Log

## Changes Applied

### Skill Renames
- `old-name` → `new-name` (updated N references in state.md)

### New Blueprint Phases
- Phase Xa: [name] (skill: [skill-name]) — added to remaining phases

### Phase Reconciliation
- Removed phantom phases: [count] (e.g., "old-phase-1", "old-phase-2", ... max 3 samples)
- Renamed phases: [count] (e.g., "old" → "new", ... max 3 samples)
- Re-indexed phases: [count] (e.g., "phase: 4→5", ... max 3 samples)
- Active block cleanup: [status summary or "N/A"]
(If more entries exist, see state.md for full list)

### New Handoff Schema Fields
- `field_name` (type) — description

### New Skills Available
- skill-name — description

### New Subroutines
- skill/partition/name — description

## Changes Skipped (Manual Attention)

- [Any items requiring human decision]

## Deliverable Path Verification

| Phase | Expected | Actual | Status |
|-------|----------|--------|--------|
| ... | ... | ... | OK / MISMATCH |

## Handoff Notes

- Applied: [count] changes
- Skipped: [count] items
- Warnings: [count] path mismatches
```

### Return Format (CC2.x Uniform)

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

## Output

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/admin/logs/admin-apply-framework-update/[YYYY-MM-DD]-update.md`

## Acceptance Criteria

- [ ] State.md updated with current skill names
- [ ] Remaining phases listed from blueprint
- [ ] No deliverable files modified
- [ ] Framework update log written
- [ ] Dry-run mode produces diff without writing

## Validation Checklist

- [ ] All skill renames in state match current skill-dependencies.yaml
- [ ] Remaining phases in state.md are exactly equal (ordered) to the blueprint tail from `(current_phase_index + 1)` to end — same names, same order, same count
- [ ] If `phase_reset.phases_remaining` or `revision.phases_remaining` is non-null, every entry exists in `blueprint_phase_names` (after `phase_renames`)
- [ ] If `phase_reset` or `revision` is non-null and active for current phase, `state.phase` is present in the block's `phases_remaining`
- [ ] No orphaned skill references in state
- [ ] Deliverable paths verified against expected patterns
