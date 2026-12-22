# Brief: refs-pick-slices

## What

When several sections of a page share one writer source, the refs in each section's binding decide which H3 it takes. The page-data build and the coverage verifier stop choosing slices and data keys from `props.eyebrow` and `props.heading`. A section's data key is its consumer ID. The old rule's code, checks, fixtures and instructions go.

Three gaps that would still lose or stop such a page are closed with it. Coverage accepts a filled field bound by a heading ref. A heading such as `### U-8` no longer costs the text below it. The gate refuses two sections with the same consumer ID.

## Why

Tamdoma/tamdoma-framework#1075. The gate passes a page whose sections bind different H3 slices of one source, and the build stops with `N1_SOURCE_UNRESOLVED` because it looks for a matching eyebrow or heading. That rule is older than the refs. On a page the gate passes it never picks copy, it only stops the page. Coverage holds a second copy of it.

## Done-criteria

In each criterion "the gate" is `check-candidate-bindings.js`, "the build" is `extract-template-family.ts`, both with `--check` and writing, and "coverage" is `verify-composition-coverage.js` in its default strict mode on the written page data. Component IDs are valid `comp-*` IDs.

1. The page in #1075 passes the gate, the build and coverage as a custom page, with no eyebrow or heading prop. `alpha` holds the Alpha copy only. `beta` holds the Beta copy, then the Extra copy. On the base revision the build stops with `N1_SOURCE_UNRESOLVED`.
2. A custom and a template page whose sections bind H3 slices of one source to `items` pass all three and hold the copy their refs name: with no eyebrow, with one eyebrow text repeated on both sections, and with each eyebrow naming the other section's H3. On the base revision the first two stop.
3. Two single-source sections of a custom page that bind two H3 slices of one source, each with its own `consumer` and no eyebrow, pass all three. On the base revision coverage stops them.
4. When two sections share a source and only one sets `consumer`, the other is stored under the bare source ID, and the page passes all three.
5. A custom section whose scalar `body` binds one heading's slice, on a source no other section uses, passes coverage when the field is filled. A shown field left blank still fails with `SECTION_FIELD_EMPTY`. On the base revision the filled one fails too.
6. A custom page with `### U-8` on line 7 and its text on line 8, bound as `body: hub#u-8`, ships the heading and the text. On the base revision the written body is only `U-8`.
7. The gate refuses two writer sections that resolve to one consumer ID on a page. It prints `id-collision` and exits 1. On the base revision it exits 0 and the build stops with `CONSUMER_ID_COLLISION`.
8. The gate still refuses the same slice bound by two sections and a bare source ref on a shared source.
9. No instruction, contract, script or fixture under `.claude/skills/` still derives a slice or a data key from an eyebrow or heading prop, or asks for `consumerCountByPage`. The composition contract and the build contract say that the consumer ID is the data key, that it is the `consumer` field or else the bare source ID, and that it is unique on a page.
