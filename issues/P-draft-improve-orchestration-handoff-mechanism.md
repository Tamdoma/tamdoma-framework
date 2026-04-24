# Seeded Framework Issue
## User Intent Snapshot

Improve Tamdoma's agentic orchestration by making handoff creation less error-prone without increasing user mental model or letting the framework guess project-specific intent. The desired improvement is a contract-based handoff resolver that drafts only the parts of a handoff the framework can prove, then leaves missing or ambiguous values for normal orchestrator resolution.

## Observed Symptom

The orchestrator currently writes handoff JSON mostly by assembling context from user messages, blueprint state, previous logs, skill manifests, and project conventions. This gives flexibility, but it leaves common mechanical failure points:

- required inputs can be forgotten;
- `verified_inputs` can be incomplete;
- path fields can be copied from stale context;
- output and log path shapes can drift;
- Direct mode custom paths and custom objectives can be overwritten by blueprint-shaped assumptions;
- broad shared business folders can be misread as if their subfolder structure is stable.

A naive deterministic "handoff compiler" would make this worse if it silently picked arbitrary folders or rewrote user-provided custom intent.

## Expected Behavior

The framework should provide a conservative handoff resolver with three explicit outcomes for each field:

```text
RESOLVED
  The value comes from an explicit contract, prior verified output, exact canonical path, or user-provided path, and verification passed.

AMBIGUOUS
  Multiple plausible candidates exist, but no framework contract says which one is authoritative.

MISSING
  A required value has no verified source.
```

Only `RESOLVED` values should be written automatically into the handoff. `AMBIGUOUS` and `MISSING` values should return a structured checklist for the orchestrator to resolve before spawn.

## Violated Framework Intent

Tamdoma's orchestration intent is deterministic delegation with low user overhead. Skills should receive resolved, verified handoff inputs. The orchestrator should own user interaction, path resolution, and sequencing.

The current handoff process relies too much on manual assembly, while the proposed "deterministic compiler" framing risks overcorrecting into unsafe guessing. The framework needs a middle layer that removes mechanical mistakes but refuses to infer meaning where no contract exists.

## Why This Is Framework-Owned

This is framework-owned because the issue concerns handoff construction, input resolution, validation boundaries, orchestration state, and skill invocation contracts. It can be fixed inside the framework without needing consumer-app internals.

Consumer project folder shapes are evidence for why guessing is unsafe, not scope for the fix.

## Broken Systemic Contract

The framework lacks an explicit pre-spawn contract for handoff drafting:

```text
The framework may auto-fill only contract-backed values.
The orchestrator must resolve or ask about anything missing or ambiguous.
Hooks must remain the final spawn-time enforcement layer.
```

Without this contract, a helper can either be too weak to prevent common handoff mistakes or too strong and start making unsafe assumptions about project-specific files.

## Scope Of The Framework Problem

In scope:

- Add or define a contract-based handoff resolver that produces a draft handoff plus diagnostics.
- Resolve fields only from explicit user input, existing handoff values, verified prior outputs, blueprint phase contracts, skill manifests, `skill-dependencies.yaml`, exact canonical framework paths, and current filesystem verification.
- Preserve user-provided custom paths and custom objectives as authoritative overlays.
- Treat arbitrary shared-business subfolders as ambiguous unless a named input contract or skill-owned discovery rule applies.
- Return structured `RESOLVED`, `AMBIGUOUS`, and `MISSING` diagnostics for every required and optional field the resolver inspects.
- Let the orchestrator continue normal targeted resolution when the resolver reports missing or ambiguous values.
- Ensure hooks still enforce schema validity, required inputs, verified path inputs, spawn authority, and post-run verification.

Out of scope:

- Replacing the orchestrator with a fully automatic planner.
- Inferring meaning from arbitrary folder names.
- Using confidence scoring or semantic guessing for required handoff paths.
- Overwriting direct-mode custom paths with blueprint defaults.
- Rewriting custom prompt intent into a generic objective.
- Adding user-facing workflow modes or new required commands.

## Recommended Direction

Frame the improvement as a resolver, not a compiler.

The resolver should run before a handoff is finalized and return:

```text
draft_handoff
resolved_fields
ambiguous_fields
missing_fields
verification_actions
orchestrator_next_steps
```

Resolution precedence should be explicit:

```text
1. Existing explicit handoff value
2. User-provided direct-mode path, objective, or constraint
3. Prior verified skill output or execution log
4. Blueprint phase contract
5. Skill manifest and dependency registry pattern
6. Exact canonical framework path
7. Ambiguous candidates -> do not choose
8. Missing required value -> return missing diagnostic
```

For shared business data, use two separate behaviors:

- exact named inputs, such as `business_info_path`, may resolve only to exact canonical paths and only after verification;
- broad discovery inputs, such as `business_data_path`, may pass the shared business root only when the receiving skill is designed to perform category-aware discovery.

The orchestrator remains responsible for resolving `AMBIGUOUS` and `MISSING` fields through targeted reads, globbing, prior-log inspection, producer-skill invocation, or asking the user. Once resolved, the value becomes explicit handoff data and must pass verification before spawn.

## Acceptance Criteria

- A handoff resolver contract exists and distinguishes `RESOLVED`, `AMBIGUOUS`, and `MISSING` outcomes.
- The resolver never writes ambiguous candidates into the handoff.
- The resolver preserves explicit user-provided paths, objectives, and constraints.
- Direct-mode custom paths are never replaced by blueprint defaults.
- Shared business subfolders are not selected automatically unless an exact input contract names the path or a skill-owned discovery contract receives the shared business root.
- Missing required inputs produce actionable orchestrator next steps rather than silent defaults.
- Path-backed resolved inputs are verified before inclusion in the final handoff.
- Existing handoff schema validation, manifest enforcement, spawn authority gating, and post-run verification remain authoritative.
- The user-facing mental model does not change: users still provide intent and approve spawns; the framework quietly removes mechanical handoff mistakes.

## Constraints And Exclusions

- Do not add fallback behavior that masks missing required inputs.
- Do not add broad semantic path picking.
- Do not make the resolver mutate existing explicit values unless validation fails and the orchestrator explicitly replaces them.
- Do not require every project to have identical shared business folder structure.
- Do not move skill-owned discovery into the resolver.
- Do not bypass hook enforcement.
- Keep the implementation focused on handoff drafting and diagnostics, not broad orchestration redesign.

## Sanitized Evidence Summary

- The current invoke contract requires the orchestrator to resolve inputs, verify path-backed inputs, write handoff JSON, and spawn a Task only after user authority.
- The handoff schema requires fields such as `skill`, `mode`, `inputs`, `outputs`, `user_confirmation`, and conditionally `verified_inputs`, `blueprint`, `phase`, `objective`, `libraries`, and other contextual fields.
- The input-resolution docs state that Direct mode gathers user preferences and checks shared business data or prior deliverables, while Blueprint mode uses workflow deliverables.
- The framework already treats `/.spec/shared/business/` as sparse project-owned shared truth: projects create only the folders they need.
- Existing verification guidance includes exact canonical paths for some named inputs, such as business info, brand assets, and media manifests.
- Shared business discovery guidance already says explicit handoff paths override discovery, known folder patterns may be checked, and missing categories should not force a halt in sparse Direct mode.
- These facts support a resolver that fills contract-backed fields and reports ambiguity instead of guessing from arbitrary project folder shape.
