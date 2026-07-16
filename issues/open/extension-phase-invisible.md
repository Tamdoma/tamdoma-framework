# Seeded Issue

## User Intent Snapshot

The operator selected the `journey-strategy-buildout` extension for the `national-brand-website` blueprint (activation_mode `insert-or-skip`), expecting its contributed phases (`journey-strategy-audit-call`, `journey-strategy-distill`) to behave as first-class phases of the effective sequence — dispatchable in blueprint mode like any file-declared phase.

## Observed Symptom

Dispatching the extension phase `journey-strategy-distill` in blueprint mode (`blueprint: national-brand-website`, `phase: journey-strategy-distill`) is hard-blocked by `handoff-invalid` with `phase-not-in-blueprint`. Dispatching it in direct mode with a top-level `scope` field is hard-blocked by `phase-sequence` with `Unknown scope "distill" for skill test-audit-journey-strategy`. The only working lane (tamdoma repo, 2026-07-16) was direct mode with the scope demoted into `inputs.scope` only — which strips the hook layer's phase/scope context from a legitimate blueprint-sequenced phase.

## Expected Behavior

Extension-contributed phases participate in the effective phase sequence everywhere the hook layer reasons about phases: `phase-not-in-blueprint` continuity, `phase-sequence` ordering and scope mapping, checkpoint gates, and phase-actor resolution.

## Violated Intent

The extension system promises insert-or-skip phase contribution ("the full gated Journey Strategy audit plus a distill phase run between info-gathering and information-architecture"), but the enforcement layer only ever sees the blueprint file's own `phases:` frontmatter, so a selected extension's phases are structurally un-dispatchable through the canonical blueprint-mode lane.

## Why This Is Systemic

- `parseBlueprintPhases()` (`.claude/hooks/infrastructure/phase-actor.ts`) reads only the blueprint file's frontmatter; it never consults the active workspace's `selected_extension_ids` or the extension `phases:` lists.
- Every validator and rule that builds on it inherits the blindness: `validate-handoff-schema.ts` (`validateBlueprintContinuity`), `validate-phase-sequence.ts` / `enforcement/rules/phase-sequence.ts` (scope→phase mapping), `checkpoint-gate.ts`, `posttool-core.ts`, `hook-state-checkpoint.ts`.
- Any consumer repo that selects any phase-contributing extension hits this on the extension's first spawned phase. It went unnoticed until now only because `journey-strategy-audit-call` is `skill: manual` (never spawned) — `journey-strategy-distill` (2026-07-16) was the first spawned extension phase.
- The forced direct-mode workaround also bypasses phase-sequence ordering protection for exactly the phases that are supposed to be sequenced.

## Broken Systemic Contract

Effective-sequence resolution. The runtime concept "blueprint phases" has two definitions: the orchestrator/docs definition (file phases + selected extensions' contributed phases at their insertion points) and the hook definition (file phases only). Repair: a single effective-sequence resolver — blueprint frontmatter merged with the active workspace's selected extensions (`extension.yaml` `phases:` at their declared insertion points) — used by `parseBlueprintPhases` callers, so continuity, sequencing, scope mapping, and checkpoints all see the same sequence the orchestrator drives.

## Scope Of The Problem

- `.claude/hooks/infrastructure/phase-actor.ts` and every listed consumer of `parseBlueprintPhases`.
- Extension definitions under `.claude/extensions/*/extension.yaml`.
- Evidence: the blocked dispatch attempts and working direct-mode handoff `2026-07-16T09-40-00Z__journey-strategy-distill.json` in the tamdoma consumer repo (website workspace, `selected_extension_ids: [journey-strategy-buildout]`).
