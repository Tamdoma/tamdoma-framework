# Brief: walk-batch-mode

## What

Every batch handoff `batch-lane.ts` writes (create, rewrite, fit and repair) takes `mode`, `blueprint` and `phase` from its parent phase handoff instead of hard-coding `mode: blueprint` with a phase argument. A walk's parent is drafted direct, so its batch handoffs are direct with no blueprint or phase; a blueprint parent's batches carry its blueprint and phase as today. When the parent is direct, a manifest's or repairs envelope's `blueprint:` is not required. `workflow/orchestrator/parallel.md` and every text that prints the subcommands change with the signature; the Design Request Walk (`admin-mini-blueprint/SKILL.md` "Walk rules") keeps blueprint handoffs because its parent carries them, and its sentence that prep refuses a null blueprint is corrected.

## Why

In the Ansonia walk the workspace state was in blueprint mode (`local-business-website`, phase `client-content-updates-r2`) while the walk drafted direct handoffs; `batch-lane.ts create` wrote blueprint handoffs the phase hook refused, and they were hand-edited (#936 item 4 bullet 1).

## Done-criteria

1. (Covers Done when: "with no manual handoff edits".) `batch-lane.ts create` given a direct parent handoff writes handoffs with `mode: direct` and no blueprint or phase, and the phase-sequence hook allows them with workspace state in blueprint mode and in Direct mode; given a blueprint parent it writes the parent's blueprint and phase as today. Proof: recorded run of `create` on a fixture manifest, each handoff passed to the hook's entry, red before.
2. `repair`, `rewrite` and `fit` follow the same rule, `repair` included for a repairs envelope with no blueprint under a direct parent. A direct batch handoff renders through the batch slot (`inject-context.ts --render`) and passes every handoff reader on the slot dispatch path. Proof: steps in the kept batch-lane tests (`batch-lane-rewrite.test.ts`, `batch-lane-fixtures.test.ts`) and the same recorded run.
3. Blueprint lanes are unchanged: the kept batch-lane and phase-sequence tests stay green with their callers updated to the new argument.
