---
skill: write-content
result: DONE
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/services.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/new-patients.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Hollow Brook content writing prep (website-neutral-prep-001)

## Open items to settle before writing

- F1. The homepage (`services-overview`) and `/services/` (`overview`) briefs cite `services/categories.md`, but prep Step 2.5 gives those units no service records. Their writers cannot read the service list, so they cannot meet "each service the clinic offers". Prep followed Step 2.5 and added nothing.
- F2. The business records four services. The IA has a page for only one (sports injury).
- F3. The IA has no internal linking map. The only link added is homepage to `/services/sports-injury/`, which the homepage brief requires. No page links to `/contact/`, and `/services/` links to no child page.
- F4. No record says what a new patient should bring. The `/new-patients/` `body` brief asks for it, so the writer should list it under Open.
- F5. `read-wireframes.ts` and `carry-wireframe-briefs.ts` do not resolve repo-rooted paths such as `/.temp/...`. They were run with absolute filesystem paths.
- F6. `client-gallery` framing was not emitted. The business is a PLB with a SERVICE page, but no route's wireframe has a `client-gallery` section, so prep read this as no affected spec. The component phase's coverage contract still requires the component.
- F7. The business records are marked as an invented fixture that must never be published.

## Inputs resolved

- Voice: no `approved-copy.md` or `voice.md`. `sources: []` under the approval "operator, 2026-10-09, approved a plain neutral draft for the website fixture run".
- Customer words: `voc/research.md` checked `usable`.
- Route plan: prep/extract-unit-specs, then prep/init-manifest (handoff objective).

## Unit specs

UNIT SPECS GENERATED
Total: 6
Path: /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/
Prep run: website-neutral-prep-001
Scope: LOCAL

- core-homepage: 1
- core-contact: 1
- service-page: 1
- location-page: 1
- custom-page: 2

Reviews carried: homepage 1, all others 0.

DATA GAPS: none from the depth scan.

AREA FACTS

```
ALLOCATED summit 0
EXHAUSTED summit Summit
EXHAUSTED summit New Providence
EXHAUSTED summit Chatham
EXHAUSTED summit Berkeley Heights
EXHAUSTED summit Madison
```

`facts/local.md` has no researched entries, so Summit uses the owner's folder text for all five places.

PREP-FAILED UNITS: none.

## Manifest and batches

- 6 units, all `pending`, in 1 batch.
- `batch-lane.ts fit ... write-batch` exited 0 with `batch=1 pages=3 size=82455`. The candidate was then renamed to `_batch-assignments.yaml`.
- Output folders: core-pages, legal-pages, custom-pages, service-pages, location-pages.
- Checked after publishing: each manifest row matches its spec (route, path, type, batch order, source paths), every source path exists, and every section has a brief.
