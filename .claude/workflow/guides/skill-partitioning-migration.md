# Unit Execution Migration Guide

Migrate an existing skill to unit execution to reduce token usage in parallel execution.

---

## When to Add Unit Execution

**Unit-execution candidates:**
- Skill produces multiple similar units (pages, components, routes)
- SKILL.md exceeds 400 lines
- Reference material exceeds 200 lines
- Skill runs in parallel execution (10+ units)
- Per-unit Tasks reload large context repeatedly

**Skip unit execution for:**
- Simple skills under 200 lines
- Single-deliverable skills
- Skills that don't parallelize

## Token Savings Estimation

For multi-unit skills, unit execution typically saves 55-70% of tokens:

```
Before: (SKILL.md + references) × number_of_units
After:  (thin SKILL.md + quickref + unit_spec) × number_of_units
        + (full SKILL.md + references) × 1 (prep phase only)
```

**Example (25 pages):**
- Before: 729 + 425 = 1,154 lines × 25 = 28,850 line-loads
- After: 201 + 180 = 381 lines × 25 = 9,525 line-loads (for units)
        + 1,154 × 1 = 1,154 (prep phase)
- Total: 10,679 vs 28,850 = **63% savings**

---

## Migration Steps

### Step 1: Analyze Current Skill

Read current SKILL.md and identify:
- [ ] Total line count
- [ ] Reference files and their sizes
- [ ] Detailed process sections that can move to kit/
- [ ] Templates/skeletons that can move to kit/
- [ ] Unit types the skill produces

### Step 2: Ensure Folder Structure

```bash
mkdir -p kit libraries subroutines/prep subroutines/units
```

**Note:** Subroutines use a flat file structure: `subroutines/[partition]/[name].md` (not nested folders).

### Step 3: Create kit/ Files

#### kit/quickref.md

Extract the 80/20 most important guidance:
- Decision trees for unit type selection
- Core principles summary (not full explanations)
- Validation shortcuts
- Common gotchas

Use template: `/.claude/skills/meta-create-skill/kit/quickref-template.md`

#### kit/contracts.md

Move hard rules and schemas:
- Frontmatter field requirements
- Section marker format
- Manifest schema
- Validation rules

#### kit/templates.md (optional)

Move page/unit skeletons:
- Structure for each unit type
- Reusable blocks
- Section marker reference

### Step 4: Move References to libraries/

1. Copy reference files to `libraries/`
2. Bind each library to the subroutines that use it in `context_loading.targets.subroutines`; put a library in `context_loading.always` only when every worker needs it

### Step 5: Create Prep Subroutines

#### subroutines/prep/extract-unit-specs.md

Converts input (IA, requirements) into unit spec YAMLs.

Use template: `/.claude/skills/_shared/subroutines/prep/unit-spec-generation.md`

#### subroutines/prep/init-manifest.md

Initializes manifest.yaml with pending units.

Use template: `/.claude/skills/_shared/subroutines/prep/manifest-init.md`

### Step 6: Create Unit Subroutines

For each unit type, create `subroutines/units/[type].md`:
- Accepts `unit_spec_path` input
- Loads kit/quickref.md context
- Writes one unit output
- Updates manifest

Use template: `/.claude/skills/meta-create-skill/kit/unit-subroutine-template.md`

### Step 7: Thin Down SKILL.md

Keep only:
- Updated frontmatter with `kit:` and `libraries:` (and `unit_execution:` when applicable)
- Subroutine table (expanded with prep/units)
- Purpose section
- Input/Output sections (referencing kit/ for details)
- Thin process section (dispatcher logic only)
- Minimal validation checklist
- Quality criteria (brief)
- Handoff requirements

Move to kit/:
- Detailed process steps
- Long templates/skeletons
- Validation rule details
- Paragraph structure rules

**Target: ~150-220 lines**

### Step 8: Update Frontmatter

```yaml
kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  templates: kit/templates.md
libraries:
  required:
    - path: libraries/[name].md
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries: [libraries/[name].md]
    subroutines:
      prep/compute-batch-assignments:
        libraries: []
      batch/[unit]-batch:
        libraries: [libraries/[name].md]
unit_execution:
  spec_path_pattern: "/.spec/[workspace]/context/[project]/unit-specs/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  subroutine_path: "subroutines/units/"
```

### Step 9: Update QA Rules

Add unit-execution validation rules to category rule pack at:
`/.claude/skills/test-audit-deliverable/libraries/rules/[category].md`

Include checks for:
- Unit spec validation
- Manifest tracking
- Unit completeness
- Kit structure

### Step 10: Test Migration

1. Run prep subroutines to generate unit specs
2. Verify unit specs match expected output
3. Run single unit subroutine
4. Verify output and manifest update
5. Run parallel execution with 5 units
6. Compare token usage with pre-migration baseline

---

## Canonical Schemas

### Unit Spec

```yaml
unit_id: "string"            # path-safe slug
unit_type: "string"          # skill-scoped discriminator
output_relpath: "string"     # path relative to output_path
route: "string|null"         # route path if applicable
title: "string|null"
inputs: {}                   # unit-specific (keep small)
source:
  path: "string|null"
  notes: "string|null"
status: pending
```

### Manifest

```yaml
project: "string"
created: "YYYY-MM-DD"
skill: "[prefix]-[skill-name]"
status: in_progress | complete
total_units: 0
units:
  - unit_id: "string"
    unit_type: "string"
    path: "string"
    route: "string|null"
    status: pending | in_progress | complete | failed
```

---

## Reference Example

See `write-content` for a complete migration example:
- `/.claude/skills/write-content/SKILL.md` (201 lines)
- `/.claude/skills/write-content/kit/`
- `/.claude/skills/write-content/libraries/`
- `/.claude/skills/write-content/subroutines/prep/`
- `/.claude/skills/write-content/subroutines/units/`

---

## Consistency Rules (Non-Negotiable)

1. **Always `subroutines/units/`** - never pages/, components/, etc.
2. **Always `kit/`** for contracts/templates/quickrefs
3. **Always `libraries/`** for large external knowledge
4. **Always `unit_type`** discriminator in specs and manifest
5. **Always include `context_loading`** with `mode: conditional` and one `targets.subroutines` entry per subroutine; the scanner blocks uncovered subroutines and orphan libraries
6. **Always `[output_path]/manifest.yaml`** with `units:` list, except the extraction lane: it publishes `manifest.yaml` beside `_content-batch-assignments.yaml` at `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml` with `output_dir` pointing back at `[output_path]`
