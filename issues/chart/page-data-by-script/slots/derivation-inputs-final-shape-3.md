# Derivation inputs, proposed final shape round 3 (2026-11-24)

Round: derivation-inputs pick, after final checks round 2. Changes to slots/derivation-inputs-final-shape-2.md only, marked [R3].

## [C1]
- [R3] A ref-bound collection whose items join writer text and images (`client-gallery.photos`: H3 `heading` and `caption` plus `src`, `alt`, `width`, `height`, `candidates`) takes its text from the grammar and its image fields from the C8 fold, per item.
- [R3] Every name added to `fields` gets a `field_roles` entry in the same edit. Owed list adds `emdash-kit/block-map.test.ts`.

## [C2] item grammar
- [R3] The form list adds the lone link `[Title](href)`, writing `{title, href}`. The ban is "no fallback writes a title from a line that matches no form".
- [R3] Item sub-field names per role are the names the walk's components read; `NARRATIVE_FIELD_PATHS_BY_ROLE` is edited in the same leaf.
- [R3] A role that declares item sub-fields halts on a line that matches none of its forms, naming section and line. A text item is written only where the role declares none. This catches the four member-reading components (`SectionFaq`, `SectionTestimonials`, `SectionOfficeDirectory`, `SectionTvAppearances`) without a component read.
- [R3] Every component bound under one role reads that role's item sub-fields. Where components under one role read different members (`list-items` holds `Office` and `Item`; testimonials under `list-items`), the section moves to a role whose sub-fields fit (an existing role such as `callout`, or a new vocabulary role), set by the (role, component) census probe before the leaf is written. Snapshot sections whose role changes are recorded as fixture edits.

## [C5]
- [R3] The module is plain JS that node imports. The `generated` skip stays in `family-membership.ts` for `/404`.
- [R3] `check-extracted-entries.js` imports the same route-to-kind function and checks status units against the fixed status binding; `finalize/coverage.md` Step 4 scope names `status` beside `custom`, `families` and `secondary`.

## [C6]
- [R3] `write-content` `custom-page.md` "Status pages" says a status page has a second section, so the one-section halt matches the producer.

## [C9]
- [R3] The source inputs are optional, required only when the target is derived page data; only those rounds end through the build entry, so bounded non-data edits keep their route (`validate-handoff-schema.test.ts`, `analytics-config-contracts.test.ts`).
- [R3] A page-data round lists the source paths edited and every derived file the build entry rewrote, so `affected_files` and `touched_files` carry the shipped change.
