# Guide: Creating Agents

## Philosophy

Agents are GENERALISTS within their domain. Keep them lean.

## What Belongs in Agent.md

- Domain description (what area they specialize in)
- First principles (foundational knowledge for the domain)
- Tools list (what they can use)
- Learned rules (corrections turned into principles)

## What Does NOT Belong in Agent.md

- Specific deliverable formats (put in SKILL.md)
- Step-by-step processes (put in SKILL.md)
- Validation checklists (put in SKILL.md)
- Output templates (put in SKILL.md)

## Agent Size Target

A well-designed agent.md should be 60-100 lines.
If it's longer, you're probably including skill-level detail.

## Frontmatter Schema

```yaml
---
_schema_version: "2.0.2"
name: [prefix]-[agent-name]     # lowercase, hyphenated
description: "..."             # 40-80 word semantic description (see agent.schema.yaml)
tools: Read, Write, Glob, Grep # comma-separated tool list
model: sonnet                  # opus, sonnet, or haiku
---
```

## Required Sections

1. **Overview** - What domain this agent covers
2. **First Principles** - Core knowledge for the domain (the WHY)
3. **Skills** - List of skills this agent can use
4. **Learned Rules** - Principles from corrections (starts empty)

## First Principles Guidelines

First principles are the foundational truths of a domain. They explain WHY, not just WHAT.

**Bad first principle:**
> "Always use short headlines"

**Good first principle:**
> "Attention is scarce. Readers scan before they read. Every word must earn its place. Clarity beats cleverness because confused readers leave."

## Agent vs Skill Separation

| Aspect | Agent | Skill |
|--------|-------|-------|
| Purpose | WHO - The specialist | WHAT - The deliverable |
| Content | Domain expertise | Specific output |
| Size | 60-100 lines | 80-150 lines |
| Checklists | NO | YES |
| Templates | NO | YES |
| Processes | General guidance | Step-by-step |

## Spawning Pattern

When orchestrator spawns an agent:

```markdown
Spawn [prefix]-[agent] with:
- Tools: [explicit list]
- Skill: [prefix]-[skill]
- Input: [what to work with]
- Output: [where to write]
```

Always specify tools explicitly. Never assume defaults.
