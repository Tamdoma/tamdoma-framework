# Fork: one standard data format for research and preparation outputs

## Question

Operator (verbatim, door t1xr, 2026-11-16): "Also, the research phase and all the preparations have to be standardized in their format (keyword groups (services), keywords, required sections, prohibited sections, keyword volume. Consult with the consultants on how to set it all up. It needs to be consistent across projects For easier fixing and data manipulation."

Scope: the files the research and preparation phases write per client project (keyword research, competition reads, IA page plan, wireframe evidence and briefs) and how keyword groups (services), keywords, keyword volume, required sections and prohibited sections are represented, so every project has the same shape and the data can be fixed and changed by hand or script.

Leaves affected (unbuilt unless noted): keyword-research-skill (merged), keyword-intent-geo, competition-read-skill (failed, partly built), ia-skill-revamp, ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp, seo-planning-narrow.

## Territory maps

(A, B, C, D maps go in slots/data-format-map-{A,B,C,D}.md)
- A, B, C, D maps: slots/data-format-map-{A,B,C,D}.md; merged: slots/data-format-merged.md; rebuttals: slots/data-format-rebuttal-{B,C,D}.md.
- Attribution fixes from rebuttals: M7 counts are D's only; G3 per-term volume is C and D (D wrote `{term, volume}`), B wants derived values only; G5 `facts/services.yaml` was proposed for pins only (C, D), never for sections.

## Picks after rebuttal (for operator round 1)
- G1 per-phase files at fixed paths, one owner each, joined by keys (A,B,C,D).
- G2 keys: `service` = record file name (one spelling; keyword-intent-geo's `slug` becomes `service`) (A,C,D); office = the GBP profile `name`, not a folder, since national and e-commerce have no office folder (C); `page` = the keyword page key, `route` = the IA route (D); page plan entries carry lists `services` and `reads` only where they apply (home has no service, merged pages have two) (B,C,D).
- G3 per-term volume in phrases.yaml `terms: [{term, volume}]`, filled by script from raw answers each build; null and 0 differ; provider marks stay in groups.yaml (C,D). Held: B (derived head and grouped values only).
- G4 names: operator round. Options: `required`/`prohibited` (D); keep `must_include`/`banned_topics` (B,C); A proposes `required_sections` (stem list), `required_topics` (per section), `prohibited_topics` (per page, with reason punished|not_offered|operator, counts, reads, borrowed), which keeps both levels B and C defend and the operator's words D defends.
- G5 fixes: go into operator inputs and model answers only; raw answers and saved reads are evidence and are never edited, a wrong observation means a new call (B,C,D). Durable home: operator round. Options: a checked overrides file per phase in the research folder (keywords: pinned head terms per service and office; wireframes: operator-required or prohibited sections per stem), read by full and targeted reruns (A,C); `facts/services.yaml` for pins plus a stem-keyed record under facts/ (D). Against facts/: the records lane is create-only and facts/services.yaml is closed to always_page/never_page/aliases (C: business-facts.ts:58, admin-add-business-records/SKILL.md:70).
- G6 versions: operator round. Options: no version field, strict keys refuse an old shape with a rebuild hint (D; a version key in plan.yaml or candidates.yaml breaks replay equality, ia-spine.test.ts:465, and forces a paid re-record); one `_schema_version` per run index file (C); per changed contract (B).
- G7 keep every read, report.yaml lists current ones; the reader's `savedReads` scan of reads/ (competition-reads.ts:357-360) changes to use it; `built` date in report.yaml only (B,C,D).
- G8 every research parser refuses unknown keys, landed with G6 (C,D).
- G9 IA marks keyed by read + position; evidence files in their own folder, YAML, raw content-parsing JSON kept (C,D).
- G10 keyword-intent-geo waits (B,C; D for G2, G5, and G6 if versions are taken).

## Operator round 1 (2026-11-16, verbatim, door t1xr)
"1 - o1 | 2 - o1 | q3 - o1 | q4 - o1"
- Q1 O1: fields `required_sections` (stem list), `required_topics` (per section), `prohibited_topics` (per page, each with reason punished|not_offered|operator, counts, reads, borrowed).
- Q2 O1: one checked overrides file per phase in the research folder (keywords: pinned head terms per service and office; wireframes: operator-required or prohibited sections and topics per stem), read by full and targeted reruns.
- Q3 O1: no version field; strict keys refuse an old shape with a rerun hint.
- Q4 O1: keyword-intent-geo may finish planning; its build waits until these answers are in its contract.

## Final shape (for peer check)
G1, G2, G3, G7, G8, G9 as in "Picks after rebuttal", plus:
- FS1 (Q1) Field names `required_sections`, `required_topics`, `prohibited_topics` replace `must_include` and `banned_topics` in wireframe-evidence and wireframe-skill-revamp contracts and in every reader they name. `prohibited_topics[]` item: `{topic, reason: punished|not_offered|operator, counts, reads, borrowed}`.
- FS2 (Q2) `deliverables/architecture/keywords/overrides.yaml` (pinned head terms keyed by service then office) and `deliverables/architecture/wireframes/overrides.yaml` (keyed by stem: required_sections, required_topics, prohibited_topics with reason operator), each with a script-declared shape, strict keys and a check that flags an override whose target no longer exists. Full and targeted reruns read them. The pin from an accepted IA suggestion is written there by the keyword targeted route.
- FS3 (Q3) No version field anywhere. Every research parser refuses unknown keys and names the step to rerun.
- FS4 (Q4) keyword-intent-geo build waits for the amended contract.

## Final shape check (B, C, D, 2026-11-16)
slots/data-format-final-{B,C,D}.md. No operator answer reopened; all findings are build gaps.

## Final shape (revised, taken)
- FS1 Names live in brief and card fields only; wireframe-evidence count flags (`punished`, `inconclusive`, `not_offered` per topic per read) keep their names (C). Brief per stem: `required_sections[]` = the section entries finalize already writes (it also renders the public stem list from them, so they cannot disagree), each `{section_id, required_topics[], source}`; `required_topics[]` item `{topic, source: {kind: consensus|rare|lock|client_fact|default|operator, ref}}`, keeping the existing typed source (B,C); page `prohibited_topics[]` item `{topic, reason: punished|not_offered|operator, source, counts?, reads?, borrowed?}`, evidence fields present only for evidence reasons (C,D); `prohibited_sections[]` `{section_id, reason: operator, source}` for whole-section operator bans, matching the operator's original words (B). (A,B,C,D)
- FS2 Overrides: `keywords/overrides.yaml` in the keyword base deliverable folder, never a targeted run folder (D); `pins` keyed by service then office. Written by the operator by hand and by one keyword script on an accepted suggestion, which replaces only that service+office entry and keeps the rest, as merge-office.ts does for phrases.yaml (C,D); arch-research-keywords SKILL.md "never hand edit" list names it as the one exception (D). `deliverables/architecture/wireframes/[project]/overrides.yaml` (B), keyed by stem then section_id: `required_sections`, `prohibited_sections`, `required_topics`, `prohibited_topics` (reason operator); a split stem inherits its base stem's entries (C). Operator entries win over evidence (D). A check script halts with a named code when a service, office, stem or section_id key no longer exists; topics are free text and not checked (D). (A,B,C,D)
- FS3 No version field in research output files; skill frontmatter `version`/`_schema_version` untouched (B). Strict unknown-key refusal for files the framework writes; vendor JSON (DataForSEO answers, content-parsing responses) and raw browser output (`pending/<id>.json`) stay open (C,D). The shared parser names the owning step by file (phrases.yaml -> keyword research, reads -> competition reads, page plan -> IA, briefs -> wireframe) (C). Saved read shape never loses or renames a key; new keys are optional (D). A shape change that must refuse old files changes a required field, and its test includes one old fixture (B). (A,B,C,D)
- FS4 keyword-intent-geo build waits for the amended contract. (A,B,C,D)
- G1, G2, G3, G7, G8 (as FS3), G9 as in "Picks after rebuttal".

## Taken
Operator round 1 answers plus Final shape (revised). Contracts to amend: keyword-intent-geo, competition-read-skill, ia-skill-revamp, ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp, seo-planning-narrow and wireframe-readers-move (key and field names only), serp-wireframe-e2e if it names the old brief fields.

## Leaf writing exchange (2026-11-16)
Drafts by A; reviews slots/format-review-{B,C,D}.md; decisions slots/format-review-decisions.md (H1-H14) plus R1 (merge-office `--head-terms` is the pinned-mode trigger only) (A,D); changes slots/data-format-changes.md. Transferred to issues/open: competition-read-skill, ia-skill-revamp, ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp, wireframe-readers-move (brief.md, design.md). keyword-intent-geo held: it was implemented before the hold landed ($2.43 Buffalo recording; leaf failed on "seat A ended 3 turns without reporting"); operator question Q5 pending (amend + raise grant vs finish old format).
