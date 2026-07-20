# Skill Delegation

## Scope

**Read this when:** A request looks like specialist work and you need to decide whether to spawn a skill.
**Skip this when:** The task is orchestrator-only work (exploration, state management, verification, or user communication) with no specialist domain involvement.

## Core Rule

Do not perform specialist domain work directly when `domain-routing.md` assigns that domain to a skill.

Use this decision tree before acting manually:

1. Is this orchestrator-only work (exploration, state management, verification, or user communication)?
   - If yes, proceed directly.
2. Does this task involve a specialist domain?
   - If yes, consult [domain-routing.md](./domain-routing.md).
3. Does `domain-routing.md` list an owning skill for that domain?
   - If yes, delegate via [invoke-contract.md](./invoke-contract.md).
4. No owner listed?
   - Proceed manually.

This is a domain-ownership test. Artifact types and file paths can be supporting signals, but they are not the rule.

## How Selection Works

- In Blueprint mode, the active phase determines the correct skill.
- In Direct mode, first decide whether the work is orchestrator-only or specialist-domain work.
- For specialist-domain work in Direct mode, use [domain-routing.md](./domain-routing.md) as the canonical owner lookup.
- If no domain owner exists in `domain-routing.md`, proceed manually.
- For focused Astro changes inside an existing project, invoke `dev-build-astro` with `subroutines: ["targeted/apply-change"]` and describe the change in the top-level `objective` field.
- Skill descriptions are a reference aid, not a suggestion engine.

## Common Delegation Mistakes

| Wrong | Right |
|-------|-------|
| Orchestrator audits a deliverable directly | Spawn `test-audit-deliverable` |
| Orchestrator creates a new skill directly | Spawn `meta-create-skill` |
| Orchestrator performs Astro code changes directly | Spawn `dev-build-astro` via `targeted/apply-change` |
| Orchestrator ignores a blueprint phase skill | Follow the active blueprint phase |
| Orchestrator inline-executes a rejected `disable-model-invocation: true` skill | Resolve a handoff with `.claude/hooks/infrastructure/handoff-resolver.ts`, write it, and delegate through the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`) |
| Orchestrator believes delegation is impossible because `Task` is not visible | Use the canonical spawn lane exposed as `Agent`/`Task`; if neither is available, halt with `SPAWN_LANE_UNAVAILABLE`. |

## Related Runbooks

- [invoke-contract.md](./invoke-contract.md) - canonical invoke procedure
- [handoff-schema.md](./handoff-schema.md) - handoff fields and schema examples
- [input-resolution.md](./input-resolution.md) - resolving skill inputs before invoke
- [domain-routing.md](./domain-routing.md) - canonical Direct mode domain-to-owner lookup
