# Guard predicate

## Question
Does the effort guard use the same `context: fork` rule as contracts-verify, or do user-invocable script skills get pins back?

### Carries
- inline-effort-block fix-mechanism lock: non-fork skills run at orchestrator effort
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- Guard half never implemented: inline-effort-unpin plan.md:21,63; effort-failure-heal touched only pin filtering (C map rebuttal R2)
- admin-factory-update is lane: script and user-invocable (C R2)
- Predicate: context:fork per contracts-verify.ts:330-334 (B F3, C withdrew lane:script R2)
- Lock inventory misses dev-build-emdash (C)
- Exchange 2026-10-15 at 28d1f011c: [brief](../slots/guard-predicate-brief.md), [B](../slots/guard-predicate-B.md), [C](../slots/guard-predicate-C.md), [merged](../slots/guard-predicate-merged.md), [rebuttal B](../slots/guard-predicate-rebuttal-B.md), [rebuttal C](../slots/guard-predicate-rebuttal-C.md) "No rebuttal."
- repo: frontmatter scan, 84 skills carry `context: fork` + `model` + `effort`, the 9 seed skills carry `model` only (A,C). The guard blocks any null pin (`effort-guard.ts:95-99`). The pin is null unless both fields exist (`skill-registry.ts:451-459`). Callers of the pin getter: `pretool-skill.ts:179,186`, `posttool-skill.ts:118,139,198`, `validate-handoff-schema.ts:1420`, `verification-gate-failure.ts:80`.
- better-than-training · https://code.claude.com/docs/en/skills (read 2026-10-15), `model` row: inline `model` applies for the rest of the turn, and a value excluded by `availableModels` "isn't used, and the session keeps its current model" · no model block for inline skills, B withdrew D2 (R4).
- Agreed (A,B,C): the guard requires the pin only on `context: fork` skills. Pins back on the 9 and a skip list are rejected. Slot dispatch with an unpinned worker still blocks, whatever the worker's context (B,C).
- Open between B and C: whether a stray `effort` on a non-fork skill (consumer edit, rejected by contracts-verify) still counts at runtime (C) or is ignored by every pin reader (B, A after R3).

## Taken
Operator 2026-10-15: "1a | 2a |"

Q1, 1a: the effort guard requires a model/effort pin only when the dispatched skill has `context: fork`, the same predicate contracts-verify uses (`contracts-verify.ts:386-390`). Reason: inline skills run at the session's effort by the inline-effort-block lock, so a pin can only govern a fork. Binding:
- The 9 shipped inline skills dispatch through the Skill tool with no `effort-pin-missing` block. Host-version floor and enforcement still run for them.
- A `context: fork` skill with no complete pin is still refused with `effort-pin-missing` before any slot claim. The fix line (`pretool-skill.ts:71`) stays, since it now only shows where adding the pin is legal.
- Slot dispatch: both the slot and the worker pin are resolved. A slot dispatch whose worker has no pin is refused, whatever the worker's context, and slot/worker mismatch is refused as today (B,C).
- A pinned fork keeps the override, cap and model checks unchanged. An inline skill gets none of them: an inline `model` excluded by `availableModels` is not used and the session keeps its model (host docs, Findings).
- When the frontmatter behind the predicate cannot be read for a registry-known skill, treat it as a fork and refuse (C).
- Foreclosed: pins back on the 9 (1b, also reverses the lock), a skip list of names or `lane: script` (1c), a "run it through Bash" message, dropping the block.

Q2, 2a: an `effort` on a non-fork skill counts nowhere at runtime. The one pin reader (`getSkillEffortPin`, `skill-registry.ts:451`) returns a pin only for `context: fork` skills, so admission, completion, the handoff check and the verification gate agree. Reason: the host applies no effort to inline skills, so such a pin is a promise nobody keeps and would record a false failure (inline-effort-block lock). Shipped skills behave the same, because the 9 carry no effort. Binding:
- An inline skill carrying a stray `effort` is admitted without effort checks and its completion opens no pending inline effort record.
- Launch-time expected pins already stored on recorded dispatches are kept, not reinterpreted (B).
- contracts-verify keeps rejecting `effort` without `context: fork`.
- Foreclosed: keeping today's checks for a full inline pin (2b, C's view).
