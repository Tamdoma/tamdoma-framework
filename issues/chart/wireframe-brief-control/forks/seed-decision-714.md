# Seed decision #714

## Question

Tamdoma/tamdoma-framework#714: `## Operator decision (Ivan Juras, 2026-11-18): settled, not open for redesign`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (6 edits, last 2026-11-19T00:47:19Z); permission admin; pull time 2026-11-19T01:05:22Z.
- Charting 2026-11-19 (A, not a change to the decision): Buildable as written (A,B,C,D, slots/map-merged.md F5). Callers verified at framework 1b553644e.
- Charting 2026-11-19 (A, not a change to the decision): Two readings of Done when "a section the stem lacks still halts": points 1-2 and Not in scope ("the unlanded `required_topics` gap") make a library id the stem lacks pass. A's reading under full autopilot: the halting case is an id in neither the libraries nor the stem's sidecars (e.g. `about-us.required_topics.pest-facts`). Other reading: any id the stem's sidecars lack, library ids included; it contradicts point 1. (C, D)
- Charting 2026-11-19 (A, not a change to the decision): The prep caller sees sidecars only on a rerun; its half of "at all three callers" is proven with sidecars present (B, D).

## Taken

## Operator decision (Ivan Juras, 2026-11-18): settled, not open for redesign

Implement exactly this. Evidence is in the background sections at the end.
1. `staleOverrides` takes `(overrides, pages, sidecars)`. For key K, `existing` = library ids plus the section ids of every sidecar whose stem is K or whose `base_stem` is K.
2. `required_sections` is checked against the library ids only. `prohibited_sections` and `required_topics` are checked against `existing`.
3. When a stem key is unknown, report only the stem and skip its section ids.
4. All three callers (`assemble-wireframes.ts:79`, `check-prep.ts:16-17`, `verify-section-traceability.ts:237-238`) make the same one call.
5. Fix `kit/contracts.md:35` (two vocabularies; library ids are needed only for added sections) and `kit/contracts.md:292` (name all three callers; `prohibited_sections` and `required_topics` keys may name any section id of the stem's sidecars).

Not in scope: passing preloaded library ids (second review item 3), the unlanded `required_topics` gap, dotted sidecar ids, and #713. File those separately if wanted.

Done when: a `required_topics` or `prohibited_sections` key naming a sidecar section id (e.g. `pest-facts`) applies, while a typo, a section the stem lacks, or a non-library `required_sections` id still halts `OVERRIDE_STALE`, at all three callers.

seed decision from Tamdoma/tamdoma-framework#714, taken at import on 2026-11-19, not asked, decided by ivanjuras
