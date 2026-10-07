# Guide: Creating Skills

## Required Sections

Every SKILL.md MUST include:

1. **Frontmatter** - name, version, description, output-type
2. **Purpose** - what this skill produces
3. **Input** - what's needed to start
4. **Process** - numbered steps
5. **Output** - location and format template
6. **Validation Checklist** - REQUIRED pre-completion checks
7. **Handoff Requirements** - what receiving agent needs

## Validation Checklist Rules

Every skill MUST have a Validation Checklist section with:
- At least 3 domain-specific checks
- Output existence verification
- Authored-completion check (agent review, not a token scan)
- Handoff notes requirement

Example:

```markdown
## Validation Checklist

Before completing, verify:

- [ ] Output file exists at specified path
- [ ] No unfinished authored content remains (agent review, not a placeholder scan)
- [ ] [Domain-specific check 1]
- [ ] [Domain-specific check 2]
- [ ] [Domain-specific check 3]
- [ ] Handoff Notes section included
```

## Frontmatter Schema

```yaml
---
name: [prefix]-[skill-name]     # lowercase, hyphenated
version: "1.0.0"               # semantic versioning
description: "..."             # one sentence, 10+ characters
output-type: artifact          # artifact or log
workspace: [category]          # matches skill folder
kit:
  quickref: kit/quickref.md    # default-loaded 80/20 guidance
libraries:
  required: []                 # deep reference; add context_loading when non-empty
---
```

**output-type explained:**
- `artifact` - The deliverable IS the work (e.g., content, designs, specs)
- `log` - Work happens in project files, this documents what changed

## Reference Material Structure

All skills use the kit/libraries structure.

### Kit (Default-Loaded)

- `kit/quickref.md` is required and default-loaded.
- Use `kit/contracts.md` for schemas/hard rules and `kit/templates.md` for output skeletons (optional).

### Libraries (On-Demand)

Put deep reference docs in `libraries/` and declare required ones in SKILL frontmatter:

```yaml
# In SKILL.md frontmatter
kit:
  quickref: kit/quickref.md      # 80/20 guidance (default-loaded)
  contracts: kit/contracts.md    # optional: schemas and hard rules
  templates: kit/templates.md    # optional: output skeletons
libraries:
  required:
    - path: libraries/deep-guide.md
context_loading:               # required when libraries.required is non-empty
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries: [libraries/deep-guide.md]
    subroutines:
      units/service-page:
        libraries: [libraries/deep-guide.md]
```

### Folder Structure

```text
skill-folder/
├── SKILL.md
├── scripts/
│   └── .gitkeep
├── kit/
│   └── quickref.md
├── libraries/
│   └── [reference].md
└── assets/
```

### Unit Execution (Optional)

If the skill produces many similar units (pages/components/routes), add `unit_execution:` in frontmatter and create `subroutines/prep/` + `subroutines/units/`.

Legacy note: `context-files` is deprecated and should not be used for new skills.

## Process Section Guidelines

1. Number all steps (1, 2, 3...)
2. Each step should be actionable
3. Include decision criteria where branches exist
4. Aim for 5-10 steps
5. Reference kit/ and libraries/ content when helpful

## Output Section Guidelines

Always specify:
- **Location**: Exact path pattern
- **Format**: What the output looks like (include template)

## Why This Structure Matters

Skills are the "WHAT" - they define specific deliverables. Keeping them structured means:
- Agents can follow them consistently
- Validation can be automated
- Handoffs are predictable
- Quality is measurable
