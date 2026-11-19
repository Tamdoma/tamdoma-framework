# Design: override-keys-name-sidecar-sections

## Binding decisions, verbatim

Copied from the chart `issues/chart/wireframe-brief-control/`. Seed-decision Taken sections are copied whole. A's readings are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #714 (issues/chart/wireframe-brief-control/forks/seed-decision-714.md, Taken)


#### Operator decision (Ivan Juras, 2026-11-18): settled, not open for redesign

Implement exactly this. Evidence is in the background sections at the end.
1. `staleOverrides` takes `(overrides, pages, sidecars)`. For key K, `existing` = library ids plus the section ids of every sidecar whose stem is K or whose `base_stem` is K.
2. `required_sections` is checked against the library ids only. `prohibited_sections` and `required_topics` are checked against `existing`.
3. When a stem key is unknown, report only the stem and skip its section ids.
4. All three callers (`assemble-wireframes.ts:79`, `check-prep.ts:16-17`, `verify-section-traceability.ts:237-238`) make the same one call.
5. Fix `kit/contracts.md:35` (two vocabularies; library ids are needed only for added sections) and `kit/contracts.md:292` (name all three callers; `prohibited_sections` and `required_topics` keys may name any section id of the stem's sidecars).

Not in scope: passing preloaded library ids (second review item 3), the unlanded `required_topics` gap, dotted sidecar ids, and #713. File those separately if wanted.

Done when: a `required_topics` or `prohibited_sections` key naming a sidecar section id (e.g. `pest-facts`) applies, while a typo, a section the stem lacks, or a non-library `required_sections` id still halts `OVERRIDE_STALE`, at all three callers.

seed decision from Tamdoma/tamdoma-framework#714, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Reading of Done when (issues/chart/wireframe-brief-control/forks/seed-decision-714.md, Findings)

A's reading under full autopilot, 2026-11-19: "a section the stem lacks" halts when the id is in neither the libraries nor the stem's sidecars (e.g. `about-us.required_topics.pest-facts` where `about-us` has no `pest-facts` sidecar section). Other reading, not taken: any id the stem's sidecars lack, library ids included; it contradicts points 1-2 and the Not in scope entry "the unlanded `required_topics` gap". The prep caller sees sidecars only on a rerun, so its half of "at all three callers" is proven with sidecars present.

### Exclusions

Seed decisions #712 and #713 and their forks (`issues/chart/wireframe-brief-control/forks/claim-hosting.md`, `section-brief.md`) belong to the leaves claims-need-a-record and page-briefs-take-the-stem-brief. The #714 Not in scope list holds.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a script change plus the seed's contract lines. Proof is the cheapest sufficient test: hand override sets on copies in ia-spine stage 6, one applying case and one halting case per class, red first. The seed's `kit/contracts.md` edits are arch-create-wireframe prose, which the fixture README Restart boundary names as a re-record trigger. No recorded session writes or reads an override key the new rule changes, so the recordings keep replaying unchanged; stage 6 is stale only by that literal trigger, and claims-need-a-record re-records stage 6 under its grant, covering this edit when it lands first. No paid call. Fail loud: every stale key halts, nothing written.

## Leaf architecture

Owned surfaces: `arch-create-wireframe/scripts/wireframe-scripts.ts` `staleOverrides`, its three callers in `assemble-wireframes.ts` (main flow), `check-prep.ts` and `verify-section-traceability.ts` `runGate`, `kit/contracts.md` §Sections and §Overrides, and stage 6 cases in `.claude/hooks/tests/ia-spine.test.ts` (the `wf-c11` override test is the nearest existing case; `arch-create-wireframe/test/override-validator.test.ts` named in the seed's background does not exist).

Interfaces: `staleOverrides(overrides: Overrides, pages: <page list the callers hold>, sidecars: Map<stem, Sidecar>): string[]` returning the stale keys as today (`<stem>` or `<stem>.<field>.<id>`); callers keep formatting `OVERRIDE_STALE` and the gate keeps splitting the stem off the key. Stem validity stays: route-facts stems plus sidecar stems.

State changes and consumers: `stemOverrides` and `operatorSection` in `assemble-wireframes.ts` consume override entries after the check. `operatorSection` looks up `patterns.get(entry.section_id)!` for an added section; `required_sections` stays library-only, so that lookup keeps its precondition. A `required_topics` key naming a sidecar section now applies: Open for the plan: confirm the assembly path that merges operator topics into a hosted sidecar section reads the section by sidecar id, not the pattern map. `check-prep.ts` reads sidecars through `readSidecars`; on a first prep the map is empty and behaviour is unchanged.

Exclusions: preloaded library ids, the unlanded `required_topics` gap, dotted sidecar ids (seed Not in scope). Page-brief text and claim rules (the two other leaves of this chart).
