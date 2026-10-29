# Brief: blueprint-identity-progression

## What

Phase progression compares blueprints by identity, not text: `advance-phase.ts` record selection for `--manifest`, its two supersede checks, and residue-triage's replacement check use `sameBlueprintIdentity`, so a handoff carrying `website/ecommerce-website` matches workspace state `ecommerce-website`, and a bare-name rerun supersedes a qualified-name attempt.

## Why

Tamdoma/tamdoma-framework#459: after #357 moved hooks to `sameBlueprintIdentity`, `advance-phase.ts --manifest` still refused batch-lane handoffs (`matches no admitted record's inputs.manifest_path`) because it compared `handoff.blueprint === blueprint`. Korvat carries a local patch that blocks `framework:update`.

## Done-criteria

1. With state `blueprint: ecommerce-website` and admitted batch-lane handoffs carrying `website/ecommerce-website`, `advance-phase --manifest` advances the phase. Shown red on the base.
2. A failed attempt under one blueprint form is superseded by a clean rerun under the other form, in both advance-phase supersede checks and in residue-triage's replacement check.
3. A handoff for a different blueprint still never matches, supersedes or replaces.
4. Residue replacement keeps matching when both handoffs omit blueprint, and a defined blueprint does not match an absent one; a blueprint-less record never crashes advance-phase or residue triage. (A,B)
