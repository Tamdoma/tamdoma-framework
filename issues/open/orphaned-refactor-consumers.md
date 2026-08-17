# Seeded Issue

## User Intent Snapshot

The operator ran a routine framework update (`/admin-factory-update`) and observed the hook engine printing rule-load failures on every agent spawn. They want to know whether this is their fault or a framework defect, and — having confirmed it is framework-owned — to capture it as a portable, systemic report for upstream planning rather than patch it locally.

## Observed Symptom

On every canonical `Agent` spawn, the PreToolUse enforcement engine emits two non-fatal load errors:

```
[engine] Failed to load rule pending-qa.ts: Export named 'getAllPendingQaTasks' not found in module '.../hook-state.ts'.
[engine] Failed to load rule routing-lock.ts: Export named 'getRoutingDecision' not found in module '.../hook-state.ts'.
```

The engine catches each failure, logs it, and continues with the rules that loaded. A framework typecheck (`hooks:typecheck`) fails, and the dangling references extend beyond the two rules into live runtime and validation surfaces (a UserPromptSubmit routing hook, a task-routing validator, and a routing config loader) plus a dead helper module and several tests.

## Expected Behavior

After removing an internal capability (a state API, a subsystem), the framework should ship with **no dangling importers of the removed capability**. The enforcement engine should discover only rules that load successfully, the framework should not release with unresolved imports, and every rule the engine treats as part of its active set should actually be active — not silently inert.

## Violated Intent

Two framework refactors removed capabilities but left their consumers behind:

- the routing system was removed, but `getRoutingDecision` / `reserveRoutingDecision` consumers (an enforcement rule, a runtime UserPromptSubmit hook, a validator, a config loader) were not;
- the tiered QA model was replaced by the test-verify verification model, but the `getAllPendingQaTasks` consumer rule and its dead helper module and tests were not removed.

The intent — "removing a capability removes or updates everything that depended on it, atomically, so the shipped framework always resolves" — was violated. The removals were partial.

## Why This Is Systemic

- The broken files live under the framework-owned tree, which is **upstream-preferred** during merge, so a downstream operator cannot durably fix it; any local repair is overwritten on the next update.
- The defect arrived **through the framework update itself**, not through any operator action or project content.
- Any project that pulls this framework version reproduces the identical errors — it is not environment- or repo-specific.
- The mechanism that surfaces it is a general one: the enforcement engine treats a directory's contents as its authoritative rule set and swallows per-rule load failures, so any orphaned consumer degrades enforcement silently rather than failing loudly at release time.

## Broken Systemic Contract

Two coupled contracts are broken:

1. **Capability-removal completeness.** When a shared export or subsystem is deleted, all of its importers must be deleted or migrated in the same change. Nothing in the framework's release path enforces this; a change can remove an export and leave dangling imports that still ship.

2. **Rule-set load integrity.** The enforcement engine enumerates its rules by scanning a directory and loading every file it finds, but a rule that fails to load is downgraded to a logged warning and silently dropped. "Present in the rules directory" is therefore not equivalent to "active enforcement," and nothing guarantees the two agree. A release with an unloadable rule passes unnoticed.

## Scope Of The Problem

- Systemic: the absence of a release-time integrity gate that would fail an update carrying unresolved imports or an unloadable enforcement rule; and the enforcement engine's silent tolerance of load failures in its own rule set.
- Manifestation surfaces (evidence, not scope): two orphaned enforcement rules, one runtime routing hook, one routing validator, one routing config loader, one dead QA helper module, and their associated tests, all referencing symbols removed in prior refactors.
- The one-off deletion/migration of those specific orphaned files is downstream implementation, explicitly excluded here (see Constraints And Exclusions).

## Recommended Direction

1. Decide the intended end state for each half-removed subsystem (routing, tiered QA): fully remove the remaining consumers, or restore the removed APIs if the enforcement is still wanted. Evidence favors full removal — both subsystems were deleted deliberately and have no live writers or callers.
2. Add a release/verification gate to the framework so an update cannot ship with unresolved imports (a green `hooks:typecheck`, or equivalent, as a merge precondition on the framework repo).
3. Harden the enforcement engine's rule loader so a rule that fails to load is a loud, blocking failure (or an explicit, asserted allowlist of optional rules) rather than a swallowed warning — so "in the rules directory" and "active enforcement" cannot silently diverge.
4. Fix at the framework source so the correction propagates to all downstream consumers and is not clobbered by the upstream-preferred merge.

## Acceptance Criteria

- After a framework update, no rule-load failure is emitted on agent spawns, and the framework typecheck passes.
- No source file imports a symbol that no longer exists; removed subsystems have no surviving consumers (rules, runtime hooks, validators, config loaders, helper modules, or tests).
- The enforcement engine either loads its entire discovered rule set successfully or fails loudly/blocks, with no silent per-rule drop.
- A release-time gate exists that would have caught this class of dangling-import defect before it shipped.
- The fix lives in the framework source, verified to survive a subsequent downstream update.

## Constraints And Exclusions

- Excluded: the one-off local deletion of the currently-orphaned files in any single downstream checkout. That is local cleanup, not the systemic fix, and would be overwritten upstream anyway.
- Excluded: any change to downstream project content (websites, project state).
- Preserve the canonical `Agent` spawn lane and the existing loud, blocking behavior of rules that do load; do not weaken active enforcement while removing the inert rules.
- The architectural choice (remove vs restore each subsystem) is owned by the framework maintainer.

## Sanitized Evidence Summary

During a routine framework update, the enforcement engine failed to load two of its rules because both imported state-accessor functions that earlier framework refactors had deleted (one refactor removed the routing subsystem, another replaced the tiered QA model). The engine discovers rules by scanning a directory and swallows per-rule load failures, so the orphaned rules shipped and degraded silently; a framework typecheck confirmed the same dangling references reach live runtime and validation surfaces, not only the two rules. Because the affected tree is upstream-preferred on merge, the defect is framework-owned and not durably fixable downstream.

## Grounding Anchors

- issues/config.yaml
- .claude/docs/reference-index.md
- .claude/docs/framework-overview.md
- .claude/docs/llm-context.md
- .claude/hooks/infrastructure/hook-state.ts
- .claude/hooks/infrastructure/enforcement/engine.ts
- .claude/hooks/infrastructure/enforcement/rules/pending-qa.ts
- .claude/hooks/infrastructure/enforcement/rules/routing-lock.ts
- .claude/hooks/infrastructure/lightweight-qa.ts
- .claude/hooks/userprompt/userprompt-routing.ts
- .claude/hooks/validation/validate-task-routing.ts
- .claude/routing/load-config.ts

## Doc/Code Tensions

- `framework-overview.md` presents hooks as "the guardrails — quality enforcement" and documents the enforcement engine's canonicalization anchor, but neither it nor `llm-context.md` states any contract for rule-set load integrity — i.e., that every file in the rules directory must load and be active. The defect violates this *implied but undocumented* invariant: two rules are present yet silently inert while the docs frame the guardrail layer as active. No documented contract is directly contradicted; the tension is a documentation gap around load integrity rather than a doc-vs-code mismatch.
