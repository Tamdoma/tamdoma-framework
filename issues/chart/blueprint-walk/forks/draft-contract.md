# Draft contract

## Question
Q2: the handoff resolver drafts `component_library_path` and `ia_path` while admission requires `component_map` and `ia_pages` (#277). Which contract is the authority?
- (a) Draft against the route-aware receiving contract admission already uses, and fix the composition names and bindings.
- (b) Rename the global dependency keys to match one subroutine.
- (c) Restore the union of every route procedure's inputs.

## Findings
Admission reads the route's first entry inputs (`validate-handoff-schema.ts:1438`, `:1571`) since `d2e62388f`. The resolver drafts from `SKILL.md` (`handoff-resolver.ts:1077`, `:1179`). Website composition prep and finalize phases bind no inputs (`local-business-website.md:111-122`), so they hit the same mismatch (A, confirmed by B R1).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Option (a) (A,B). The resolver drafts from the same receiving-contract selector as admission, after resolving the effective route, and keeps explicit phase and overlay values.
2. `component_map` is the real `_component-map.json` file, bound from design-create-components' output. The IA file input is `ia_path` throughout the composition prep and finalize boundary, including `finalize/composition-validator.md` (`:16`, `:51`) and its callers. A parsed page list is a different value, never a path alias (B, R1).
3. Website composition prep and finalize drafts both reach admission with the real component map and IA file and no hand-added alias (B R1).
4. Producer declarations are the authority for `skill-dependencies.yaml`, which is generated (`generate-skill-deps.ts:65`), so the leaf edits the declarations and regenerates (B).
5. Rejected: (b) (B: website blueprints and dev-build-astro bind the current names, `local-business-website.md:210`, `dev-build-astro/SKILL.md:41`, `:44`), (c) (B: it requires values before their in-phase producers run and reverses `d2e62388f`).

Dissent: none open.
