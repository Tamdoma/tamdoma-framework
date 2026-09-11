# Seeded Issue

## Observed Behavior

Two gaps surfaced in the same wireframing run. First, the section traceability gate logic exists only inside `scripts/verify-section-traceability-fixtures.ts`, so a worker running the gate on live deliverables has to copy the logic into a scratch script. Second, `kit/contracts.md` maps SERVICE-AREA and SERVICE-AREA-COMBO to single wireframe files, while the IA's cannibalization strategy requires county and city stems for both, so the worker split them and recorded the stems in `manifest.yaml` with no contract backing.

## Expected Behavior

The gate is a callable script that accepts output and context paths. The contract allows a template type to expand to several stems and names `manifest.yaml` as the source downstream skills read.

## Where It Happened

Consumer project, phase wireframing round 5, worker handoff notes 1 and 3.

## Reproduction Context

Run `arch-create-wireframe` on any LOCAL IA with county hubs and city pages. Recurs every run.

## Urgency

Low for the gate, medium for the contract. `write-content` and later skills that read stems from `contracts.md` instead of `manifest.yaml` will miss half the SERVICE-AREA templates.

## Recommended Direction

Extract the gate into `scripts/verify-section-traceability.ts` with path arguments, and have the fixture verifier call it. Update `contracts.md` so template types map to one or more stems and state that `manifest.yaml` is authoritative.

## Grounding Anchors

- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` — only home of the gate logic
- `.claude/skills/arch-create-wireframe/kit/contracts.md` — single-file mapping for SERVICE-AREA and SERVICE-AREA-COMBO
