# Skill Structure Quick Reference

## Required Frontmatter

```yaml
---
name: [prefix]-[action]-[object]  # e.g., arch-create-wireframe
description: [sentence]     # 10+ characters
version: 1.0.0              # semver
output-type: artifact       # artifact or log
context_loading:            # required when libraries.required is non-empty
  mode: conditional         # always + per-subroutine target bindings; every subroutine needs an entry
---
```

## Required Sections

1. **Overview** - What this produces (2-3 sentences)
2. **When This Skill Is Used** - Trigger conditions
3. **Input** - What's needed to start
4. **Output** - Location AND format template
5. **Process** - Numbered steps (5-10)
6. **Validation Checklist** - Binary checks (7+ items)
7. **Quality Criteria** - Good vs Bad examples
8. **Handoff Requirements** - What to pass along

## Size Target

**80-150 lines**

If shorter: Missing detail. Add more process steps.
If longer: Split into multiple skills.

## Validation Checklist Requirements

Minimum 7 items including:
- Output file exists at correct path
- All frontmatter fields populated
- 3+ domain-specific checks
- Handoff Notes section included
- No placeholder text remains

## Folder Structure

```
/.claude/skills/[prefix]-[name]/
├── SKILL.md           # Main definition
├── kit/               # Operational docs and templates
├── libraries/         # Deep reference material
├── scripts/           # Helper scripts
└── assets/            # Supporting files
```

## Process Steps Format

**Bad:** "Do the thing carefully"

**Good:**
```
### 3. Validate Input
- Name follows pattern: [prefix]-[a-z0-9-]+ (prefix: admin|arch|cast|design|dev|meta|test|write)
- Description is 10+ characters
- No existing folder at target
```

The difference: Specific, actionable, verifiable.
