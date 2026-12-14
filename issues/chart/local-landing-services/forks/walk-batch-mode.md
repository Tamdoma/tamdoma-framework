# Walk batch mode

## Question

How do batch-lane handoffs pass in a walk with no hand edit? Options: a) read the canonical state the hook reads; b) copy mode, blueprint and phase from the parent phase handoff into every batch handoff, repair included; c) manifest blueprint null gives direct; d) relax the hook.

## Findings

Findings: slots/merged/open-forks-notes-1.md (notes A, B; rebuttal open-forks-rebuttal-1). Standing dissent: none. Deciding check 2026-12-14 by A: Yale Pest .spec/workspaces/website/orchestrator/state.md = mode blueprint, blueprint local-business-website, phase client-content-updates-r2; the hook reads the active workspace state (hooks/infrastructure/paths.ts:204-211). So a would emit blueprint mode as today. A direct request naming no blueprint or phase resolves outside-blueprint in blueprint state (validate-phase-sequence.ts:264-272), matching the walk's hand edit. Manifests still carry `blueprint:` (plan-units.ts:104), so c's premise fails. Repair handoffs copy the blueprint too (batch-lane.ts:530,655,713; repairs-envelope.ts:70).

## Taken

A's pick, 2026-12-14: b. Every batch handoff batch-lane writes, create, rewrite, fit and repair, takes mode, blueprint and phase from its parent phase handoff; a walk parent is drafted direct, so its children are direct. Decided by the deciding check. Cost: subcommand signatures and the lines in workflow/orchestrator/parallel.md that show them. Rejected: a fails in the Ansonia state; c rests on a false premise; d removes the stale-handoff guard.
