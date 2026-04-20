# Skill Discovery

How the framework discovers and selects skills.

## Current Model

The framework uses a **catalog-only** discovery model. There is no semantic search layer, no routing tree, and no suggestion scoring.

### How it works

1. **Direct invocation** — The user or orchestrator names a command (`/admin-project-init`) or skill (`arch-create-ia`) directly.
2. **Catalog-only registry** — `skill-registry.ts` scans the `/.claude/skills/` filesystem, loads each `SKILL.md` YAML frontmatter, and exposes the skill catalog. It does not perform semantic matching or suggestion scoring.
3. **`SKILL.md` `description:` field** — This is the primary discovery surface. The orchestrator reads skill descriptions from the catalog to decide which skill fits a task.

### What was retired

- **External semantic search** — Removed. The framework no longer uses any external search tool for skill discovery.
- **Routing tree** — There is no canonical `/.claude/routing/` tree. Historical references to dedicated routing files are stale.
- **`/admin-clear-routing`** — Retired. Routing decisions are no longer a live gate.

## When To Use What

| Situation | Preferred Approach |
|-----------|--------------------|
| User names the command directly | invoke it directly |
| User names a skill directly | invoke that skill directly |
| User describes a task semantically | orchestrator matches against skill catalog descriptions |
| Looking for exact identifiers or file names | use `rg`/Grep or Glob |

## Search Tool Choice

| Need | Tool |
|------|------|
| skill catalog browsing | `bun .claude/hooks/infrastructure/skill-registry.ts` |
| exact text | `rg` |
| file pattern matching | Glob |
| file inventory | `rg --files` |

## Writing Discoverable Skills

If you add a new skill, keep these surfaces accurate:
- `SKILL.md` title and description
- manifest/input descriptions
- examples in adjacent docs
- file and folder naming

The framework should discover real capabilities from live repo surfaces, not from a second stale description layer.

## Next Steps

- [Commands](commands.md)
- [Concepts](concepts.md)
- [Creating Components](creating-components.md)
