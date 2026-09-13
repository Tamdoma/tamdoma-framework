# Brief: blueprint-phase-split

## What
Every `parallelizable: true` phase in all six blueprints (local-business-website, national-brand-website, ecommerce-website, satellite-network, advertising-landing-page, global/_template) is three phases: `<phase>-prep` (parent skill, route naming the prep subroutine), `<phase>` (batch skill, parallelizable), `<phase>-finalize` (parent skill, route naming the finalize subroutine). Gate phases that emit repairs carry `repairs_with: <batch-skill>`. No phase lists subroutines; phases name routes. The `batch/batch-writer` declaration and the mandate-test exemption or batch-route expectation are gone.

## Why
Only content-writing is split today, and only halfway. The other parallel phases hold prep, batch and finalize inside one phase so hooks cannot tell which step runs, which is where the batch-inputs rule and the mandate test collided.

## Done-criteria
1. For each of the six blueprints, every phase that was `parallelizable: true` on the base commit is now the prep, execution, finalize triple, `parallel-with` pointing at the execution phase, execution `skill` being the batch skill from batch-skills. A test enumerates the six files and asserts the triple for each parallelizable phase.
2. No blueprint phase under `.claude/workspaces/` carries a `subroutines:` key; phases that need a non-default route carry `route: <name>` and every named route exists in the skill (checked by handoff-contract-slim's validator through `test-blueprint-output-declarations` or an equivalent test).
3. Gate phases (content-writing-verify, content-quality-check, render-verify and equivalents in the other blueprints) carry `repairs_with` naming the batch skill that repairs their findings, and the validator accepts a repair handoff for the gate phase with that skill.
4. `test-parallel-execution-mandate.ts` asserts the authored no-evidence shape for every unit-skill phase with no batch-route exception left (whether hooks-selftest-green's exemption landed before this leaf or not, the leaf log states which case applied).
5. `hooks:parity` cross-blueprint checks pass, and phase-sequence hooks accept the new phase names (fixtures updated).
6. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.
