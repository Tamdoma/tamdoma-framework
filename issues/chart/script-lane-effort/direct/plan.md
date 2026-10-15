# Plan: fork-only-effort-pin (direct)

Contract: `forks/guard-predicate.md` Taken (operator "1a | 2a |", 2026-10-15). Worktree `/home/ivan/.akrogon/worktrees/framework/fork-only-effort-pin`, branch `fork-only-effort-pin`, base 28d1f011c. Serial-solo: one unit, A implements.

## Done-criteria
1. A shipped inline skill (model only, no `context: fork`) dispatched through the Skill tool with session and tool ids is admitted, and the guard records `allow`.
2. A `context: fork` skill with no effort is refused `effort-pin-missing` before any slot claim.
3. A slot dispatch whose worker has no pin, including an inline worker, is refused `effort-pin-missing`. Slot/worker mismatch is refused as today.
4. An inline skill carrying a stray `effort` is admitted with no effort checks (a mismatched `CLAUDE_CODE_EFFORT_LEVEL` does not block it), and its completion opens no pending inline effort record.
5. A pinned fork keeps the override, cap and model checks.

## Changes
- `.claude/hooks/infrastructure/skill-registry.ts`: `getSkillEffortPin` returns a pin only when frontmatter has `context: fork` (Q2). New `isInlineSkill(name)`: true only when the frontmatter reads and is not a fork, so an unreadable skill fails closed (Q1).
- `.claude/hooks/infrastructure/effort-guard.ts`: `EvaluateInput.pinRequired: boolean`. A null pin blocks only when `pinRequired`.
- `.claude/hooks/pretool/pretool-skill.ts` `buildGuardContext`: `pinRequired` is true for a slot dispatch with a handoff, else `!isInlineSkill(skillName)`.
- Fix line `pretool-skill.ts` `GUARD_FIX_LINES` unchanged (Taken Q1).

## Tests (written and committed first)
- `effort-guard.test.ts`: `input()` gains `pinRequired: true` (every existing case keeps its fork meaning). New case: null pin, `pinRequired: false`, mismatched override and excluding model list, allows (C1, C4 pure rule). Existing "missing pin blocks" stays (C2).
- `pretool-skill.test.ts`: the real `admin-factory-update/SKILL.md` copied into the temp root and dispatched allows with an `allow` record (C1). The same frontmatter plus `context: fork` blocks `effort-pin-missing` (C2). Slot dispatch with a model-only worker blocks `effort-pin-missing` (C3). Inline skill with stray effort under `CLAUDE_CODE_EFFORT_LEVEL=high` allows with empty pin detail (C4). Existing override, cap, slot-mismatch cases stay (C3, C5).
- `posttool-skill.test.ts`: an inline positional skill with stray effort completes with no pending inline completion (C4).
- Fixture correction, 9 files: pinned fixture skills gain `context: fork`. Source: Taken Q2 (a pin exists only on a fork) and `contracts-verify.ts:386-387` (effort without `context: fork` is rejected; all 84 shipped pinned skills are forks). Probe at base: the getter change alone turned 55 tests red in checkpoint-skip, effort-failures, foundation-split-acceptance, phase-advance-replays, posttool-skill, pretool-skill, session-lease-replay, subagent-stop-completion, subagent-stop-handler, all through fixtures pinned without fork.

## Commands
- Targeted: `bun test --timeout=60000 --isolate --parallel=8` over the 18 hook test files holding effort fixtures plus `effort-guard.test.ts`.
- `bun run hooks:typecheck`.
- `akrogon verify --holder <chart>/direct` at landing (checks then merge_checks).
