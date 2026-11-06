# Brief: template-anchor-ids

## What

The composition checker resolves `#fragment` links on template compositions against anchor ids in the components each member page actually mounts. It reads the inner ids of those components' blocks in the component library HTML, passed in by an optional `--component-library` flag that the finalize gates pass for templates. Each member route gets only the ids of its active sections and the composition's chrome. Writer heading slugs still resolve as today. Fragments that no mounted component carries still fail.

## Why

On the Korvat walk, every CATEGORY and COLLECTION member failed `unresolved-ref ctaHref=#proizvodi`, although the product grid section in `_component-library.html` carries that id. The checker refuses a mockup on templates, and builds template anchors only from writer heading slugs (Tamdoma/tamdoma-framework#557).

## Done-criteria

1. A template member whose active section mounts a component carrying `id="proizvodi"` in the library passes a `#proizvodi` ref at Gates 12 and 13.
2. The same ref fails on a member where that section is conditionally absent and no other mounted component or writer heading on that member carries the id. It fails when the id belongs only to a component no member mounts, only to a `when_present` atom, or only to a `comp-*` wrapper, including on members with no writer headings.
3. A component mounted through the composition's chrome provides its ids to every member.
4. Single-page mockup anchors and writer heading slugs resolve as before. A named missing library file, or the flag on a single-page composition, halts `INVALID_INPUT`. The finalize instructions pass the library to both gates, and the mockup fidelity check behaves as before.
