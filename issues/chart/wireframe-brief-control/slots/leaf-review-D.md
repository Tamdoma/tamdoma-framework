# Leaf review, slot D (2026-11-19)

## page-briefs-take-the-stem-brief

### X1. brief.md Done-criterion 2 cannot pass as written for operator-required sub-points
Criterion 2 requires a card sub-point equal to an operator `required_topics` entry to be "absent from that page brief's `required_topics`" (`leaf-drafts/page-briefs-take-the-stem-brief/brief.md` Done-criteria, read 2026-11-19). Assembly appends operator-required topics into that same section's `required_topics` with an operator source (`.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` `operatorTopics` and `pageSection`, read 2026-11-19). Consequence: a correct build emits the text once as the operator entry, so a text-absence test fails a correct build, and a passing test would have to drop the operator's own topic. The criterion must assert source: no card-sourced entry with that text, and the operator-sourced entry present.

## claims-need-a-record

### X2. design.md Correction Point 1 record list misses the offering folders of two routes
The corrected list names `services/*` as the offering records pool reads (`leaf-drafts/claims-need-a-record/design.md` Correction 2026-11-19 Point 1, read 2026-11-19). The framework's one offering-source mapping gives national `services/, solutions/, industries/` and ecommerce `products/departments/` (`.claude/skills/arch-research-keywords/data/settings.yaml` `offering_sources`, grep 2026-11-19), and the existing offered checks read folders from that mapping (`.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts` `offeringsFolder`, grep 2026-11-19). Consequence: on the national and ecommerce re-records the pool model never reads the records that state what the business offers, so backed offering claim topics get waived as unbacked, and criterion 2's reviewer, reading "the case's records", judges against a wider set than the model was told to read. The list should name the route's `offering_sources` folders instead of hardcoding the local one (signposts 5a, one existing mapping).

### X3. brief.md Done-criterion 3 and design.md name a rerun note that has no home in the files
Criterion 3 makes the reviewing seat read "the rerun note" and the architecture lists its surface as "the SKILL's rerun notes" (`leaf-drafts/claims-need-a-record/brief.md` Done-criteria and `design.md` Leaf architecture, read 2026-11-19). No rerun-notes section exists in `.claude/skills/arch-create-wireframe/SKILL.md` (headings and `rerun` grep, 2026-11-19) or elsewhere in the skill. Consequence: the implementer must invent where the consumer re-carding instruction lives, and the reviewing seat has no named text to check criterion 3 against. The draft should name the file and section that gains the note.

### X4. readiness.yaml grant bound and stop line contradict each other
The bound allows "at most 2 recorder invocations per case", while the stop line says "a third failure of one case stops the leaf" (`leaf-drafts/claims-need-a-record/readiness.yaml` grants, read 2026-11-19). Consequence: an implementer following the stop line can start a third paid invocation for a case, over the bound and possibly over the 30 USD cap, and both readings can be defended from the same file. One number must govern.

## override-keys-name-sidecar-sections

No defects found in this draft.

Worst is X2: it recreates, for national and ecommerce, the exact wrong-record problem #712 exists to remove, this time as false waivers.
