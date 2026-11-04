# Brief: writer-part-lists

## What

The 15 satellite page-kind writer templates (`.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md`) stop prescribing named parts: no `required_sections`, `optional_sections` or `body_link_host` lines and no "Cover these parts" part lists. Each kind keeps its real duties stated as duties, and `direction.section_intents` is the only outline. The part-label mirror (`scripts/page-kind-parts.ts`) and its `part_label_heading` finding are deleted. The review lane no longer restores a missing part as its own section. One client-link placement rule lives in the shared writing brief, and prep is told that required facts are facts, not stock wording.

## Why

#526: every home page gets a "who writes it" section that hosts the client link, so the publisher describes itself next to the client; about pages share one 6-part order. #530: home and topic-hub slots ("what we cover", "where to start", child lists) repeat across sites. The templates mandate those parts, and the review lane (`write-review-copy/subroutines/lanes/satellite.md`) restores any missing one after content-verify. Required facts reach every page brief verbatim, so one disclaimer phrase lands on 85 of 90 pages.

## Done-criteria

1. No page-kind template under `write-satellite-content/subroutines/targeted/` names a required or optional part list, a `body_link_host`, or a "Cover these parts" list; each still states its kind's duties: topn_list ranked list under a heading ending "ranked list" and methodology note, comparison table and methodology note, topic_hub and topic_cluster children each linked once, the per-kind citation rule and claim bindings, contact and thank_you rules, the kinds that never host a body link saying so, dilutor link count, sentinel count 0 or 1, no opening where the site describes itself, and the disclaimer pointer. (A,C)
2. `scripts/page-kind-parts.ts` and the `part_label_heading` finding no longer exist: a body with a heading such as "## Who writes it" assembles without that finding, and no code or instruction names `PART_LABELS` or `part_label_heading`. (A,D)
3. `write-review-copy/subroutines/lanes/satellite.md` no longer tells the reviewer to restore a missing part; the page job points at the template's duties and the brief's `direction.section_intents`.
4. `write-satellite-content/kit/quickref.md` `## Writing brief` states once that the client link never sits in a paragraph where the publisher describes itself or its method, and that copy never presents the client as the one provider the site reads or recommends; the page-unit step in `write-satellite-batch/SKILL.md` places the sentinel by that rule instead of a template "host spot" and no longer points at a per-site phase file. (A,B,C,D)
5. `write-satellite-content/subroutines/phases/prep.md` Editorial direction states that `required_facts` are facts the site must carry, stated where relevant, never stock wording and never an instruction to repeat a disclosure on every page; an operator-required scope fact stays a required fact.
6. The committed client-voice spine writer recording still assembles and verifies through the real scripts with its captured bytes unchanged.
