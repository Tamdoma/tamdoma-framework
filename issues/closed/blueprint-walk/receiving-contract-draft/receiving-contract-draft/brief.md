# Brief: receiving-contract-draft

## What
The handoff resolver drafts a skill's inputs from the same route-aware receiving contract admission checks, after resolving the phase's route, and keeps explicit phase and overlay values. In design-create-compositions, `component_map` is the `_component-map.json` file bound from design-create-components' output, and the IA file input is named `ia_path` across composition prep and finalize. A parsed page list stays a separate value. This leaf consumes the capture entry of phase-capture for its one real finalize run (A,B).

## Why
The resolver drafts from `SKILL.md` (`handoff-resolver.ts:1077`, `:1179`) while admission reads the route's first entry (`validate-handoff-schema.ts:1438`, `:1571`), so drafts for composition maps are rejected (#277). Website composition prep and finalize phases bind no inputs (`local-business-website.md:111-122`), so they meet the same mismatch.

## Done-criteria
1. A resolver draft for each website blueprint's composition-maps-prep and composition-maps-finalize phase passes admission with the real component map and IA file and no hand-added key.
2. For every phase of every blueprint, the keys the resolver drafts as required are the keys admission requires for that phase's route.
3. An explicit phase input or overlay value still replaces the drafted value.
4. Other skills keep their dependency key names, and `skill-dependencies.yaml` matches a fresh generation from producer declarations.
5. A fresh real website composition-maps-finalize run, captured through phase-capture from a resolver draft, reads the IA file through `ia_path` in Gate 0 and Gate 12 and finishes with the gates passing (A,B).
