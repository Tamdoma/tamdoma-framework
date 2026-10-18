# Gate inputs

## Question
Q1: How does a gate never run on a route whose handoff cannot bind its inputs, and never pass when its input file is missing?
- Handoff validation requires every placeholder of each gate active on the handoff's route and phase, read from the gate files. token-contrast is split by route with the existing `routes` field, one tokens path per route, and a missing file fails it.
- A static test over every skill: each placeholder of each gate is required by every route the gate runs on. Current violations are fixed by hand (token-contrast split, `project_path` required on the dev-build-astro routes whose gates bind it).
- The drafting resolver fills `design_system_path` for create runs.

### Carries
- Lock, `split-phase-gates/gate-route-binding/plan.md:17` D5: an unbound placeholder fails the gate closed.
- Leaf declared-type-binding (#181) merged 2026-10-17 (`issues/closed/gate-path-binding/declared-type-binding/state.yaml:26`).
- `hooks/tests/verification-gates.test.ts:370-372` pins today's vacuous pass of token-contrast, so the second half of each option changes a planned test with a `Test-Change:` trailer.

## Findings
Re-grounded at `e5c0d452d`, 2026-10-17 (door Explore, A checked the lines a decision depends on):
- `bindDeclaredKey` (`skill-completion.ts:1022-1039`) fails GATE_INPUT_UNBOUND for an undeclared, untyped or unbound key and resolves a `path` value through `resolveRepoPathField`. `resolveGateProjectPath` (`:1041-1046`) uses it, and `resolveRepoPathField` maps `/website` to the repo's `website` folder when it exists (`_shared/libraries/repo-paths/index.ts:178-189`). So both path forms of #240 item 3 now bind (A, code reading, not run).
- `project_path` is required only by the dev-build-astro variants for the analytics subroutines and `phases/build-mockup` (`dev-build-astro/SKILL.md:116-121`). A `page-assembly-finalize` handoff can omit it while its gates bind it (#240 item 3, last sentence).
- `design_system_path` is declared only in the `targeted/apply-change` variant (`design-create-design-system/SKILL.md:96-101`). token-contrast runs on every phase, blocks, and lists three candidate paths (`verification-gates.json:15-24`), so create runs fail unbound (#262).
- `verify-token-contrast.ts --verify` returns 0 when none of its candidate files exists (`scripts/verify-token-contrast.ts:394-397`). `verification-gates.test.ts:97` supplies the `design_system_path` a real create run lacks (B, A checked).
- The gate `routes` filter exists (`skill-completion.ts:744-757`).
- Not checked: whether `loadDeclaredArgTypes` (`subroutine-registry.ts:174-216`) applies a variant's `when` before recording a type, and which other gate scripts pass with no input.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. A static proof plus fixing today's violations at their source (B; A conceded its runtime option).
   1. For each active gate and each reachable route and phase, every placeholder has a typed binding source: a required input of the receiving procedure, a typed output binding the dispatch actually carries, or a derived binding such as `dist_root`. Variants are evaluated with their `when`. The proof exercises the real producer-to-handoff binding, including an absent value failing (B F3, R7).
   2. The runtime unbound failure stays (D5 lock).
   3. token-contrast is split by route with the existing `routes` field: default checks `output_path/tokens.yaml`, satellite `output_path/05-design-system/tokens.yaml`, targeted the bound `design_system_path`. A missing file fails with its path, and no other candidate stands in (B). The logical gate identity is kept where the gates file allows it, otherwise an explicit old-to-new mapping relates old wildcard findings to the route gate, and unrelated work is never cleared (B R8). `verification-gates.test.ts:370-372` changes with a `Test-Change:` trailer.
   4. dev-build-astro: for each route whose gates bind `project_path`, the gate placeholder and the receiving manifest name the same field, one recorded choice per route, with no resolver guessing between `output_path` and `project_path` (B Q4).
   Rejected: adding gate placeholders to admission at run time, a second input contract beside the receiving manifest (B). Rejected: a drafted `design_system_path` for create runs (A,B).
