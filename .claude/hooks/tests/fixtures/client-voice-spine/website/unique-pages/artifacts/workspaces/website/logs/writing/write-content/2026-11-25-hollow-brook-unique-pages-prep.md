---
skill: "write-content"
phase: "content-writing-prep"
scope: "prep"
status: success
result: DONE
coverage: complete
units: []
inventory:
  - "/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml"
  - "/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/bed-bugs.yaml"
  - "/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/new-providence-nj.yaml"
  - "/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/chatham-nj.yaml"
  - "/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml"
  - "/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml"
  - "/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml"
local_plans:
  - "prep/extract-unit-specs"
  - "prep/init-manifest"
written: 7
failed: 0
warnings: 4
started: "2026-11-25T18:10:56Z"
completed: "2026-11-25T18:13:46Z"
---

# write-content prep: hollow-brook

## Summary

Prep produced 4 unit specs, the link map, the manifest (4 units pending) and 1 published batch. `batch-lane.ts fit` exited 0 with `batch=1 pages=3 size=58560`. A check script confirmed that specs, manifest and batch file agree, that every source path exists and that every link targets a planned route.

## Deliverables

- `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/` (4 specs, `internal-links.yaml`, `_batch-assignments.yaml`)
- `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`

```
UNIT SPECS GENERATED
Total: 4
Prep run: website-unique-pages-prep-001
Scope: LOCAL
By type:
- core-homepage: 1
- service-page: 3

DATA GAPS (Step 6.5 depth scan)
- none

AREA FACTS
ALLOCATED chatham-nj 3
ALLOCATED new-providence-nj 4

PREP-FAILED UNITS
- none

BATCH ASSIGNMENTS
Total batches: 1
- Batch 1: homepage, bed-bugs, new-providence-nj, chatham-nj
```

## Decisions

- Voice: `/.spec/shared/business/brand/voice.md`. No `approved-copy.md` exists.
- Customer words: `check-voc-research.ts` returned `FILE_MISSING`. Approval used: "operator, 2026-11-25, approved drafting without customer words for the website fixture run".
- Internal links: the IA has no linking map, so links follow its page hierarchy (home to service, service to both towns). Step 5c added each town's link to `/bed-bugs/`.
- `bed-bugs` has `primary_location: Summit`, taken from the IA business line and H1.
- `client-gallery` framing (Step 2.6c) is on `bed-bugs`, the only SERVICE page. The CTA is omitted because the IA has no contact route.
- `bed-bugs` gets no `area_facts`: its page brief names no area or office (Step 5b rule).
- No `service-area-grid` framing: pest control is not one of its trigger industries.
- Manifest titles are composed as business name plus page topic and place.
- The existing candidate file (`batches: []`) was replaced.

## Handoff

Warnings to resolve before or during writing:

- F1: The owner's town notes in `geo-areas.md` ("many calls from apartment buildings", "older single-family houses") are in neither town spec. The allocator copies them only when a town has no research entry, and `geo-areas.md` never enters `record_paths`. The `local-intro` topic "Bed bug calls from homes in the town" has no record behind it.
- F2: The `bed-bugs` `service-area` section asks for the towns served, but none of its source files lists them. Town names appear only in its link anchor text.
- F3: Records do not cover these briefed items. No record states a guarantee or free re-treatment. `services/bed-bugs.md` says treatment runs "the same day" without saying the same day as what. Chatham has no assigned review for its `testimonials` section.
- F4: The standard `client-gallery` subhead mentions "finishes" and promises a gallery. The business records contain no project photos.

Next: dispatch batch 1 to `write-batch`.
