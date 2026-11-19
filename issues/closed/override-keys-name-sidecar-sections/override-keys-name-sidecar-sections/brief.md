# Brief: override-keys-name-sidecar-sections

## What

`staleOverrides` in `arch-create-wireframe/scripts/wireframe-scripts.ts` takes `(overrides, pages, sidecars)`. For stem key K, the valid ids are the library section ids plus the section ids of every sidecar whose stem is K or whose `base_stem` is K. `required_sections` is checked against library ids only. `prohibited_sections` and `required_topics` are checked against that set. An unknown stem key reports only the stem. The three callers (`assemble-wireframes.ts`, `check-prep.ts`, `verify-section-traceability.ts`) make the same one call. `kit/contracts.md` §Sections and §Overrides say so.

## Why

Today every override section id is checked against library ids only, so an override naming a sidecar section the stem really has (Buffalo `pest-facts`) halts `OVERRIDE_STALE` and the operator cannot target it (Tamdoma/tamdoma-framework#714).

## Done-criteria

1. Seed decision #714 Done when: at each of the three callers, a `required_topics` key and a `prohibited_sections` key naming a section id of the stem's own sidecar, or of a split sidecar whose `base_stem` is the stem, apply, while a typo id, an id in neither the libraries nor the stem's sidecars, and a non-library `required_sections` id each halt `OVERRIDE_STALE` naming the key, exit 1, nothing written. The prep caller is proven with sidecars present (a rerun). Proof: the leaf's own stage 6 hand-set cases in `bun test ./.claude/hooks/tests/ia-spine.test.ts`, red first on the current code for the applying keys.
2. Seed decision #714 point 3: an override set with an unknown stem key prints one `OVERRIDE_STALE` line for the stem and none for its section ids. Same proof form.
3. Seed decision #714 point 5: `kit/contracts.md` §Sections names the two vocabularies (library ids needed only for added sections), and §Overrides names all three callers and says `prohibited_sections` and `required_topics` may name any section id of the stem's sidecars. Read by the reviewing seat.
4. The ia-spine suite passes with these cases in stage 6 (`bun test ./.claude/hooks/tests/ia-spine.test.ts`), the recorded stage 6 cases replaying unchanged.
