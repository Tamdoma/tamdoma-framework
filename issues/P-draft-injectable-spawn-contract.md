# Seeded Framework Issue
## User Intent Snapshot

The framework should improve agentic orchestration around Claude Code skill spawning without increasing user mental model or risking regressions. In particular, the framework must preserve the reason `Task` was used: it gives Tamdoma a mutable spawn envelope where required libraries, principles, and handoff context can be forced into the forked worker before execution starts.

## Observed Symptom

Tamdoma currently describes normal skill execution as `Task`-based orchestration with `context: fork`, while also carrying Claude Code `Skill` hook support. The `Task` lane has proven library and principle injection through `updatedInput.prompt`; the `Skill` lane validates structured `skill` and `args` inputs but does not currently prove equivalent forced context injection.

This creates a systemic orchestration ambiguity:

- `Task` is the canonical runtime envelope.
- `Skill` exists as a partially supported runtime lane.
- `context: fork` can be read as evidence that native `Skill` invocation should replace `Task`.
- Replacing `Task` prematurely would risk losing deterministic library loading, spawn authority enforcement, or handoff validation behavior.

## Expected Behavior

The framework should expose one explicit spawn contract for framework skills:

- either `Task` remains the canonical injectable worker envelope, with docs and enforcement saying so clearly;
- or native `Skill` invocation becomes canonical only after it has parity with `Task` for forced library loading, principles loading, handoff validation, spawn gating, phase enforcement, log handling, verification, and state advancement.

The user should not need to understand two orchestration lanes or decide between them.

## Violated Framework Intent

The framework promises deterministic, low-mental-overhead orchestration. A skill spawn should reliably receive the exact required context and then pass through the same gates regardless of how Claude Code names the underlying execution primitive.

The current ambiguity violates that intent because the framework has enough `Skill`-specific infrastructure to imply support, but the proven forced-context mechanism is still `Task`-specific.

## Why This Is Framework-Owned

This is framework-owned because the defect is entirely in Tamdoma's orchestration contract, hook rules, docs, and verification coverage. No consumer application behavior is needed to reproduce or fix the issue.

The framework can resolve the problem by tightening its own spawn contract and tests.

## Broken Systemic Contract

Framework skill execution currently lacks a single enforced invariant:

```text
Every forked framework skill run must start with the required handoff,
principles, libraries, authority proof, and post-run verification contract.
```

The `Task` lane appears to satisfy this because `library-injection` modifies the task prompt with `updatedInput.prompt`. The `Skill` lane does not yet demonstrate the same forced-context behavior.

## Scope Of The Framework Problem

In scope:

- Documenting that `Task` is intentionally used as the injectable worker envelope if that remains the chosen contract.
- Preventing framework docs, hooks, or future contributors from treating native `Skill` invocation as equivalent before parity is proven.
- Adding parity verification for any supported `Skill` lane.
- Ensuring spawn gate behavior, handoff schema enforcement, library injection, principles injection, post-run log discipline, deliverable verification, and phase advancement remain equivalent for every supported framework skill spawn path.

Out of scope:

- Replacing `Task` with native `Skill` merely because Claude Code supports `context: fork`.
- Increasing the user's visible workflow, commands, or decisions.
- Changing individual skill behavior unrelated to spawn orchestration.
- App-specific fixes or consumer-project cleanup.

## Recommended Direction

Treat the current `Task` path as the safe baseline. The first improvement should be framed as a spawn-contract hardening issue, not a migration issue.

Recommended direction:

1. Make the framework contract explicit: `Task` is used because it provides an injectable forked-worker envelope.
2. Add tests that prove `Task` spawns receive default-load libraries, force-load libraries, principles, handoff context, and spawn authority gating.
3. Add a parity gate for native `Skill` support: either make it fully equivalent or clearly mark it as non-canonical for framework skill execution.
4. Only consider switching canonical invocation from `Task` to `Skill` after equivalence is proven by tests.

## Acceptance Criteria

- The framework has one documented canonical runtime contract for framework skill execution.
- The contract explains why `Task` is used if `Task` remains canonical.
- A regression test proves required libraries and principles are injected into the forked worker for canonical skill execution.
- A regression test proves user spawn authority cannot be bypassed by handoff contents alone.
- A regression test proves the canonical path still performs handoff validation, log handling, deliverable verification, and state advancement.
- Native `Skill` invocation is either proven equivalent by tests or explicitly excluded from canonical framework skill spawning.
- No user-facing workflow complexity is added.

## Constraints And Exclusions

- Do not remove `Task` unless native `Skill` invocation can prove equal or stronger forced-context behavior.
- Do not rely on probabilistic model behavior to load libraries.
- Do not require users to choose between `Task` and `Skill`.
- Do not add fallback behavior that silently uses a weaker lane.
- Keep the implementation minimal and focused on orchestration-contract clarity plus regression protection.

## Sanitized Evidence Summary

- The orchestrator runtime docs describe normal execution as: orchestrator writes a handoff JSON, then invokes a `Task` subagent with `context: fork`.
- The invoke contract states that `library-injection` injects required library content into the `Task` prompt through `updatedInput`.
- The library injection rule applies only to `Task` and returns `updatedInput.prompt`.
- The spawn gate rule applies only to `Task` for Tamdoma skills.
- The `Skill` pretool hook validates native `Skill` invocations using structured `skill` and `args`, but it does not currently inject required libraries or principles into a mutable prompt envelope.
- The `Skill` posttool hook contains useful deterministic log handling, which suggests there is a viable native lane, but not yet a proven equivalent canonical lane.
