# Leaf changes from data-format (G1-G10, FS1-FS4)

Every amended design gains the binding block `_binding-data-format.md` (Operator round 1 and Final shape (revised, taken), verbatim) before "### Standing design".

## keyword-intent-geo
- The build waits for this amended contract (FS4).
- `service` is the one key spelling: plan `offerings[].slug` becomes `service`, and so do `provider`, `city_phrases`, `head_terms` and pins. Office is the GBP profile `name`. Page is the `phrases.yaml` key (G2).
- `phrases.yaml` service `terms` becomes `[{term, volume}]`, filled by script every build, null and 0 kept apart. Held: B (G3).
- `keywords/overrides.yaml` sits in the base folder with `pins` keyed service then office. The operator may edit it. `plan-keywords.ts` writes an accepted `--head-terms` pin to it before `plan.yaml`, keeping the other entries; every check runs before either write, so exit 1 leaves both files unchanged (H1, H2). `merge-office.ts` writes only `phrases.yaml`; `--head-terms <file>` (same file as plan-keywords) is its pinned-mode trigger and service list, and without it it merges as today (R1, A,D). Held: D (merge-office `--head-terms`), B (merge-office with a failure contract). `plan-keywords.ts --overrides` reads it on full and targeted runs and halts `OVERRIDE_STALE`. The plan field becomes `pins: [{service, office, term}]`. SKILL.md names the file as the one hand-edit exception (FS2).
- Strict keys for every framework-written keyword file, reusing the `refuseUnknownKeys` pattern from `business-facts.ts`. The refusal goes through the `bad` callback `object` already takes, so each reader names its own step; an unknown `groups.yaml` key is `GROUPS_INVALID` for the existing repair step; no cross-skill file table in the library (H3, H4). The open variant covers every `ANSWER_SHAPE` level and competition `RAW_SHAPE`, in the same change (H5). No version field (FS3, G8).
- New criteria 11 (strict keys plus one old fixture) and 12 (per-term volume, no `slug` key). Criterion 7 is extended to the overrides write, persistence, the stale halt, a full run with pins at two offices plus a targeted change at one (both survive, H6), and a failed `--head-terms` call leaving both files unchanged (H2). Criterion 11 now expects each reader's own error (`GROUPS_INVALID` for groups).

### plan.md parts this invalidates (plan.md not edited)
1. D1: provider map keyed by `slug`, and the error text `provider.<slug>`.
2. D2: `city_phrases: [{slug, term}]`.
3. D4: `terms` stays a string list. It becomes `[{term, volume}]`.
4. D15: plan field `head_terms: [{slug, term}]` and the error `ENTRIES_INVALID ... head_terms.<slug>`. Missing: the `--overrides` flag, `pins: [{service, office, term}]` read on every run, the `OVERRIDE_STALE` halt, and (H1, H2) `plan-keywords.ts` writing accepted `--head-terms` pins to `overrides.yaml` before `plan.yaml`, with every check (usage, records, head_terms, stale pins) before either write.
5. D16: reads `plan.head_terms`. It must read `plan.pins`.
6. D17: replace mode's "every base service marked `pinned` keeps its base object" is no longer needed, because pins now come from `overrides.yaml`. `merge-office.ts` gets no `--overrides` flag and writes only `phrases.yaml` (H1). The pinned-mode trigger changes from "entries office has pinned services" to the new `--head-terms <file>` flag, which also lists the services to change (R1).
7. D18 and U2 docs: missing the SKILL.md Run Rules exception for `overrides.yaml`, the `--overrides` base path in `targeted/select-office.md` and `prep/local-offerings.md` (the `targeted/apply-change.md` merge call passes `--head-terms` instead, R1), and the provider example keyed by service.
8. U1 scope: missing the strict `object` helper refusing through its existing `bad` callback (each reader names its step, `checkGroups` reports `GROUPS_INVALID`, H3, H4), the open variant for every `ANSWER_SHAPE` level and competition `RAW_SHAPE` (H5), and the `OFFERING_SHAPE`/`Named` rename (keyword-research.ts :125, :198-216). The spine stage 2 references to `.slug` change with it.
9. Interfaces section: the `groups.yaml`, `plan.yaml` and `phrases.yaml` shapes all change, `overrides.yaml` is added, and the `plan-keywords.ts` flags change (`--overrides`, overrides write); `merge-office.ts` gains `--head-terms <file>` (R1).
10. Tests: c1 (provider keyed by service) and c7 (overrides write by `plan-keywords.ts`, a full run keeping the pin, the stale halt, the two-office pins run H6, the failed call leaving both files H2) change. c11 and c12 are new. c2-c6, c8-c10, grants and the recording plan (D19) stay valid, with no new paid call.

## competition-read-skill
- `savedReads` reads the plan's read ids. Planning keeps `isSaved` per read id. `report.yaml` gets a declared `REPORT_SHAPE` and exported `readReport` with `built`; IA and evidence read through it, so criterion 10's report refusal has code (G7, H7).
- `READ_SHAPE` gains only `titles`, optional. A saved read's office is that of the current plan entry with its id; a read with no plan entry has unknown office and the pause treats it as an office boundary. IA reports a read without titles as "no titles" and suggests nothing from it (H8). Held: D (same office).
- Strict keys come through the imported `object` helper after the K20 rebase. `RAW_SHAPE` (pending browser output) uses the open variant switched in keyword-intent-geo (H5). Errors name competition reads (FS3).
- The branch is frozen from keyword-intent-geo's merge until the K20 rebase, which is the next step; after it run the unknown-key, old saved-read and raw-extra-key cases (H9). Criterion 10 updated.
- G2 keys stated for planned reads: `pages` holds page keys, `office` holds the GBP name.
- New criterion 10.
- Note: the existing `plan.md` (D13 report) predates read-scope too and needs replanning anyway.

## ia-skill-revamp
- Page plan entries are keyed by `route`, with `services`, `reads` and `pages` lists only where they apply; a merged route has two pages. The `serp` object is dropped and readers take query and place from the read. `services` values must equal `phrases.yaml` `service` values, checked by criterion 13a (G2, H10).
- Marks are YAML, one per `{read, position}`, with reads taken from `report.yaml` through `readReport` (G9, G7, H7). A read without titles is reported "no titles" with no suggestion (H8). This settles the old "output shape" open item.
- Strict keys name IA as the step to rerun (FS3).
- An accepted suggestion's pin persists in `keywords/overrides.yaml` (FS2).
- New criterion 13a. Criterion 14 is extended.

## ia-page-detail-drop
- Marks are keyed by read id and position, over the current reads (G9, G7). Criterion 1a updated.

## wireframe-evidence
- Outputs are YAML in `deliverables/architecture/evidence/[project]/`, with raw content-parsing JSON kept. This settles the old "where outputs live" open item. File names stay open (G9).
- Reads come from `report.yaml` through competition's `readReport` (G7, H7). Marks join by `{read, position}` (G9).
- Strict keys, with vendor JSON open (FS3). Count flags keep their names (FS1).
- New criterion 8.

## wireframe-skill-revamp
- Brief schema: `required_sections[]`, `required_topics[]` (typed source plus `operator` kind), `prohibited_topics[]` (reason punished|not_offered|operator, evidence fields optional) and `prohibited_sections[]` replace `must_include` and `banned_topics`. The stem list is rendered from `required_sections[]` (FS1).
- `wireframes/[project]/overrides.yaml`: section lists and `required_topics` keyed by stem then section id, `prohibited_topics` by stem, clarifying FS2 (H14). Split stems inherit, operator entries win. Prep and finalize check stem keys against IA templates/stems and section ids against the pattern-library vocabulary before any entry applies, halting the new `OVERRIDE_STALE` added to `HaltCode`; `verify-section-traceability.ts` stays the backstop for brief-internal references. A required section absent from the evidence is added with source `operator`, facts-only (H13). Only the operator writes the file (FS2).
- An operator `prohibited_sections` entry backs a lock drop in `UNADDRESSED_LOCK` (H12).
- `route-key` = IA route without the leading slash, slashes as folders; no existing rule formed it (H11).
- The page plan has no `serp` object: the home stem and CUSTOM stems key off a read in `reads` (H10).
- Strict keys name wireframing as the step to rerun (FS3).
- Borrowed bans are now `prohibited_topics` with `reason: punished` and `borrowed: true`.
- New criteria 11 and 12. Criteria 2 and 5 renamed. Criterion 2 drops the overrides key refusal (now a prep/finalize halt) and adds operator backing; criterion 11 adds the absent required section, operator lock backing and the `OVERRIDE_STALE` halt.

## wireframe-readers-move
- Brief field names in the unit spec and in write-review-copy criteria follow FS1.

## Not amended
- seo-planning-narrow: names no changed key or field in its own text. Its page plan and stem list reads carry no renamed field.
- seo-planning-narrow and serp-wireframe-e2e carry the page-plan `serp` object only in their verbatim decision blocks (design.md:81, :146), which H10 supersedes; their own leaf text names no `serp` field.
- serp-wireframe-e2e: names no old brief field in its own text.
