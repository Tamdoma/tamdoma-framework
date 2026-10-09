---
skill: write-content
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Hollow Brook rewrite prep (website-rewrite-prep-002)

Rewrite mode for `sports-injury` and `summit`. No page was written. The batch handoff writes the pages from these specs.

## Rewrite checks

- Both ids name an existing spec and map to an IA page (`/services/sports-injury/` SERVICE, `/locations/summit/` LOCATION). No `REWRITE_UNIT_UNKNOWN`.
- Voice: `brand/approved-copy.md` is absent. `inputs.voice.sources` stays `/.spec/shared/business/brand/voice.md` in both specs and matches each manifest row's `source_paths`. No `REWRITE_SOURCES_CHANGED`.

## Spec changes

| unit_id | field | change |
|---|---|---|
| sports-injury | `inputs.service_facts` | Added the Maple Street Run Lab, the clinic's return-to-run program: graded treadmill runs and a video gait review before discharge (`services/sports-injury.md`). |
| summit | `inputs.location_details.hours` | Saturday hours now carry the Saturday Walk-in Screening, 8:00 to 10:00, free 15-minute injury screens, no appointment needed (`locations/summit/info.md`). |

Both specs got `prep_run: website-rewrite-prep-002`. Their `batch:` blocks are unchanged (batch 1, sequences 1 and 4). SEO rows, sections, internal links and every other field are unchanged. Other specs keep `prep_run: website-rewrite-prep-001`.

## Skipped in rewrite mode

`internal-links.yaml` and the batch candidate (Step 8) were not touched. `_batch-assignments.yaml` is unchanged, and the `batch-lane.ts fit` check does not run.

## Manifest

`manifest.yaml` now carries the top-level mark `rewrite: { unit_ids: [sports-injury, summit], prep_run: website-rewrite-prep-002 }`. `units[]` and `batching` are unchanged, so untouched units keep their outcome records.

## DATA GAPS

- info [contact] inputs.next_step: carried over from prep 001. No record says what happens after a patient calls or emails.
- info [all] approved-copy: none exists. Voice comes from the voice description only.
