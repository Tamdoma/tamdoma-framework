# Design: gate-input-sources

## Binding decisions, verbatim

### Gate inputs (Q1: How does a gate never run on a route whose handoff cannot bind its inputs, and never pass when its input file is missing?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. A static proof plus fixing today's violations at their source (B; A conceded its runtime option).
   1. For each active gate and each reachable route and phase, every placeholder has a typed binding source: a required input of the receiving procedure, a typed output binding the dispatch actually carries, or a derived binding such as `dist_root`. Variants are evaluated with their `when`. The proof exercises the real producer-to-handoff binding, including an absent value failing (B F3, R7).
   2. The runtime unbound failure stays (D5 lock).
   3. token-contrast is split by route with the existing `routes` field: default checks `output_path/tokens.yaml`, satellite `output_path/05-design-system/tokens.yaml`, targeted the bound `design_system_path`. A missing file fails with its path, and no other candidate stands in (B). The logical gate identity is kept where the gates file allows it, otherwise an explicit old-to-new mapping relates old wildcard findings to the route gate, and unrelated work is never cleared (B R8). `verification-gates.test.ts:370-372` changes with a `Test-Change:` trailer.
   4. dev-build-astro: for each route whose gates bind `project_path`, the gate placeholder and the receiving manifest name the same field, one recorded choice per route, with no resolver guessing between `output_path` and `project_path` (B Q4).
   Rejected: adding gate placeholders to admission at run time, a second input contract beside the receiving manifest (B). Rejected: a drafted `design_system_path` for create runs (A,B).

### Residue verdicts
Excluded: owned by the sibling leaf residue-verdicts.

### Phase reconcile
Excluded: owned by the sibling leaf phase-reconcile.

### Phase zero
Excluded: owned by the sibling leaf manual-phase-close.

### Forked decisions
Excluded: owned by the sibling leaf forked-decisions.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs through the existing gate tests with the real gate files, the real token script and temporary deliverable folders.
- The static proof reads the shipped gate files and skill contracts, never a hand-copied list.
- No auth, secrets, browser or outside call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/design-create-design-system/verification-gates.json` and `scripts/verify-token-contrast.ts`, `.claude/skills/dev-build-astro/verification-gates.json` (A,B), the receiving manifests of the dev-build-astro routes whose gates bind the build root (`.claude/skills/dev-build-astro/subroutines/`), and the gate tests under `.claude/hooks/tests/`.

Literal interfaces: the gate files' `routes` field and placeholder syntax stay as they are. `verify-token-contrast.ts --verify <file>` keeps its flag.

States and preconditions this leaf changes:
- `loadDeclaredArgTypes` ignores a variant's `when` (`subroutine-registry.ts:174-215`), so it is not a route oracle. The proof evaluates each route's actual receiving contract and the dispatch's carried outputs, and includes an absent value failing.
- The binder reads `handoff.inputs` then `handoff.outputs` and fails an absent value (`skill-completion.ts:1030-1038`). That runtime failure stays.
- Admission validates the first receiving procedure's manifest (`validate-handoff-schema.ts:1434-1473`). Criterion 4 is met by that manifest requiring the field, not by a second gate-driven requirement.
- dev-build-astro: for each affected route the gate placeholder and the receiving manifest name the same field. The plan records one choice per route. `whole-skill-default.md:104-107` declares `project_path` as an output, `build-verify.md:8-16` requires `output_path`, and the Astro gates consume `${project_path}` (`verification-gates.json:19`). (A,B)
- token-contrast keeps the id `token-contrast` on each route's entry, each naming its route in `routes`. The loader filters gates per route and has no unique-id rule (`skill-completion.ts:743-757`), and dev-build-astro already scopes gates by `routes`. Findings the old gate recorded keep their key, so no mapping exists. Retiring them on a later run of the same work is sibling leaf residue-verdicts' criterion 8, never a second policy here. (A,B)
- `verification-gates.test.ts:370-372` pins the vacuous pass and `:97` supplies a key real runs lack. Both change under `Test-Change:` trailers citing #262.

Exclusions: no runtime gate-driven admission rule, no drafted `design_system_path` for create runs, no `dist_root` fallback, no change to the unbound-placeholder failure (`split-phase-gates/gate-route-binding/plan.md:17` D5).

Dependencies: none. This leaf retires no finding. (A,B)
