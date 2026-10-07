# Design: apply-change-routes

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From workflow-point-repairs chart fork targeted-route, Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 24 Q3: 3a.

Reason (operator, recommended option): a focused edit has its own route and the mixed bundle that caused the excess inputs goes away.

- Every focused edit uses an explicit apply-change route: exists in dev-build-astro (SKILL.md:291-292), added to design-create-compositions and write-content.
- The mixed targeted bundles retire in compositions (SKILL.md:88-90), dev-build-astro (:293-296) and write-content (:203). Each repair subroutine is reached through its own explicit route or its typed batch repair kind (design-compose-batch SKILL.md:19-24, dev-extract-batch:20, dev-assemble-batch:27, write-batch:36-37), with full context injected by the parent.
- Callers migrate, including delegation.md:31,40. Union validator unchanged.
- Missing-slots canonical ordering is a form judgment, not a new gate.
- Done criteria: a one-file prop edit with only its own inputs, every repair kind still resolves and runs, a repair with a required read absent fails.

Foreclosed: keeping the targeted bundles (3b); runtime-selected subroutine inputs.

### Placement
Placed here by composition-contract chart fork role-fields Taken (Round 14 3a). Source #155 side finding (composition-contract chart intake (lines 179-188)). #155 itself completes with composition-contract, which owns that identity.

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O4a: debate 'no', phase plan.synthesis.

### Explicit exclusions
- workflow-point-repairs chart fork offer-route Taken belongs to offer-prep-route.
- Focused component repair dispatch after foundation verification belongs to repair-owners/foundation-check-split. It uses the dev-build-astro `apply-change` route that already exists, so this leaf does not block it.
- Gate binding belongs to split-phase-gates/gate-route-binding, which is blocked by this leaf.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Cheapest sufficient test: route resolution and input validation run through `validate-handoff-schema` on real handoffs, with one per repair kind. Each kind is enumerated once from the route maps and batch skills, and the test keeps its own expected list.
- Deleting tests: tests that dispatch `targeted` are rewritten to the explicit route or repair kind they meant. Each rewritten test is named in the report.
- Prompt change: new `apply-change` route instructions in compositions and write-content. So each changed consumer runs once for real (B):
  - one compositions `apply-change` call on a fixture composition (done-criterion 4). It proves the worker edits only the named prop in one file with only the composition dir and the change as inputs.
  - one write-content `apply-change` call on a fixture content file (done-criterion 5) (B). It proves the worker edits only the named passage with only the `apply-change` route's own inputs, and reads no content, IA or design-system input it was not given.
- Launch (B): both calls use `launchSkillSession` with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer` rebuilt from the leaf commit, with the worker child on Sonnet 5.5, per the 2.1.292 launcher proof (verifier-boundaries chart).
- Replay (B): each recording (dispatched handoff, worker log and resulting diff) is replayed in the leaf's own blocking tests. The handoff passes validation and the diff touches only the named target. A changed instruction is re-recorded, never hand-patched. No merge depends on a live model run.

## Leaf architecture
- Owned surfaces:
  - route maps and the `apply-change` subroutine wiring in `.claude/skills/design-create-compositions/SKILL.md`, `.claude/skills/dev-build-astro/SKILL.md` and `.claude/skills/write-content/SKILL.md`
  - repair kind declarations in the four batch skills (only where a kind is missing)
  - `.claude/workflow/orchestrator/delegation.md:31,40`
  - other callers
  - tests
- Not changed: the union validator, the `apply-change` behavior that already exists in dev-build-astro, anything in the issue tracker.
- Designed from framework HEAD 09f8b8047.
