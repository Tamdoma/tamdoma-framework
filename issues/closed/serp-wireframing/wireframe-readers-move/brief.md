# Brief: wireframe-readers-move

## What

Every reader of wireframes moves to the shared reader and the page briefs (wireframe-skill-revamp), and write-content takes the H1 from SEO planning (seo-planning-narrow), so write-content is edited and re-recorded once.

- write-content prep reads stem lists and briefs through the shared reader (fixing today's non-recursive glob), carries each page's brief block (directive, resolution brief, `required_topics`, blocks, `prohibited_topics`, `prohibited_sections`, per-section `word_ceiling`; field names per data-format FS1) (A,B,C,D) into the section-keyed map of the unit spec while `inputs.sections` stays a string list, keeps `target_word_count` null, carries the meta-mapping H1, and turns each kept lock into an `internal_links` entry with the section-id fragment (dropped lock: parent link, no fragment). write-content `kit/contracts.md` names meta-mapping as the Hero H1 canonical source. The homepage unit reads the `home` stem; the fixed list leaves `core-homepage.md` and `sections: null` leaves `check-writing-pages.ts`.
- write-review-copy's review criteria give the reviewing model `required_topics` and `prohibited_topics` (and `prohibited_sections`) from the unit spec to judge coverage (data-format FS1). Whether copy covers or avoids a topic is that model's judgment, never a script match on topic text. (A,B,C,D)
- design-create-compositions `page-planner` resolves each route's `wireframe_path` (its stem) through the shared reader; `check-candidate-bindings.js` adds the composition's section consumer ids as a fragment source and refuses a fragment that collides with another id on the page.
- dev-build-astro renders `id` = `sectionId` on each section root.
- test-audit-deliverable's architecture rule pack and `skill-dependencies.yaml` follow the new outputs.

Consumes: from wireframe-skill-revamp, the brief schema, the shared reader and the `home` stem; from seo-planning-narrow, the meta-mapping H1 column and `parseMetaMapping`.

## Why

Readers parse `## Sections` themselves, today's write-content glob misses the producer's real path, H1 has two owners, and nothing carries per-page evidence or lock anchors to the writer, design and build (signposts S6, S12, S16).

## Done-criteria

1. write-content prep, on a fixture in the producer's real layout, writes unit specs carrying each page's brief block and per-section ceilings, `inputs.sections` as a string list, `target_word_count` null, the meta-mapping H1, and lock `internal_links` with the section-id fragment; a dropped lock links the parent with no fragment.
2. The homepage unit spec comes from the `home` stem, and `check-writing-pages.ts` has no `sections: null` path.
3. `check-candidate-bindings.js` accepts a lock fragment matching a single-source section's consumer id, refuses one whose host section is sliced, multi-source or renamed by a `consumer` override, and refuses a section id colliding with another id on the page.
4. A dev build of a fixture page renders each single-source section root with `id` equal to its `sectionId`.
5. A repo search finds `## Sections` parsed only in the shared reader and the section-contract hook.
5a. The composition-spine recording is re-recorded against the edited write-content prep and `page-planner` and its replay passes.
6. The client-voice-spine website case, re-recorded against the edited write-content and write-review-copy under the grant, replays and passes.
7. The write-content prep stage of the IA spine passes on the Buffalo scope and both synthetic fixtures.
