# Framework Reference Index

One line per area. Open the linked entry point before searching wider.

- Skills: `.claude/skills/<prefix>-<name>/SKILL.md` plus `_shared`, `_principles`, `_template`. See [.claude/skills/AREA.md](../.claude/skills/AREA.md).
- Hooks: PreToolUse/PostToolUse enforcement engine and validators under `.claude/hooks/`. See [.claude/hooks/AREA.md](../.claude/hooks/AREA.md).
- Workflow: orchestrator contract, handoff schema, lifecycle scripts under `.claude/workflow/`. See [.claude/workflow/AREA.md](../.claude/workflow/AREA.md).
- Docs: concepts, commands, architecture and operator guides indexed at [.claude/README.md](../.claude/README.md).
- Guides: [creating-skills.md](../.claude/guides/creating-skills.md), [creating-agents.md](../.claude/guides/creating-agents.md), [testing.md](../.claude/guides/testing.md).
- Satellite fixture spine: [.claude/workspaces/seo/satellite-network/test/fixture-network/README.md](../.claude/workspaces/seo/satellite-network/test/fixture-network/README.md) — including the `homepage-chain/` seed + planted pair + recordings feeding the five `chain-*` steps (capture: `bun ./.claude/workflow/scripts/record-homepage-chain.ts`, one paid run, USD 15 bound) and the `audit-evidence/` set the recorded audit replays (capture: `bun run chain-evidence:capture`).
- IA spine: [.claude/hooks/tests/ia-spine.test.ts](../.claude/hooks/tests/ia-spine.test.ts), fixtures [.claude/hooks/tests/fixtures/ia-spine/README.md](../.claude/hooks/tests/fixtures/ia-spine/README.md).
- Schemas: YAML/JSON contracts for skills, blueprints, state and browser packs, start at [skill.schema.yaml](../.claude/schemas/skill.schema.yaml).
- Agents: domain specialists and their template, see [.claude/agents/README.md](../.claude/agents/README.md).
- Issues lifecycle: phase model, worktrees and merge flow, driven by the installed `akrogon` command reading [issues/config.yaml](../issues/config.yaml).
- Integrations: app bridge contracts, start at [integrations/docs/README.md](../integrations/docs/README.md).
- Shared root code: [shared/annotation-fingerprint.ts](../shared/annotation-fingerprint.ts) and [shared/html-entities.ts](../shared/html-entities.ts), typechecked by `tsconfig.fingerprint.json`.
- Root artifacts: scripts and verify entry points in [package.json](../package.json), compiler targets in `tsconfig.*.json`.
