<!-- TAMDOMA-FRAMEWORK v2.0.0 -->

# Tamdoma Multi-Agent Workflow

## Startup

On session start and after the conversation is compacted:
1. Read orchestrator: `/.claude/workflow/orchestrator.md`

## Conventions

- Skill names: `[prefix]-[name]` where prefix is one of `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`
- State files: YAML frontmatter + markdown
- ALWAYS use available appropriate skills before solving specialist work alone

## Folders

- `/.claude/skills/[prefix]-[name]/` - Skill definitions
- `/.claude/hooks/{validation,pretool,infrastructure}/` - Hook source
- `/.claude/workflow/` - Orchestrator home
- `/.spec/` - Project state

## Development Workflow

Source is TypeScript under `/.claude/hooks/` and `/.claude/workflow/scripts/`. Bun runs `.ts` directly with no build step.

- Always edit `.ts` files, never `.js`
- `bun run hooks:typecheck` - Type-check without emitting
- `bun run hooks:verify` - Full hook verification

<!-- /TAMDOMA-FRAMEWORK -->
