# buffalo-snapshot

Checked-in snapshot of the Buffalo Exterminators deliverables for
`extract-template-family.ts` and the page-data derivation tests
(`buffalo-snapshot.test.ts`).

## Source

- Repo: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`
- HEAD: `6159d9942a53b51d57d6d82d58e14d5312ae4f24`
- Copied: 2026-11-24 from the working tree. `.spec/` is gitignored at source,
  so the deliverables below came from the untracked tree at that HEAD.
- `bed-bugs-niagara-falls-ny` was copied on 2026-11-24 from the same working
  tree at `ceaa72a8823b1d6e917516df82808781cb530fe0`. The 46 existing member
  pages matched the source files byte for byte.

## Layout

- `writing/pages/buffalo-exterminators/` — full `manifest.yaml` (see edit c
  below) plus the 47 member pages listed under "Members" and the two status
  pages `custom-pages/thank-you.md`, `custom-pages/form-error.md`.
- `compositions/` — all 10 `templates/*.json`, all 6 `custom/*.json`,
  `assignment-manifest.json`, `_secondary-units.txt`. The planner
  `compositions/manifest.yaml` is deliberately absent (stem gate off).
- `site-media-map.json` — from `website/public/site-media-map.json`.
- `_component-map.json` — from `design/components/buffalo-exterminators/`.
- `meta-mapping.md` — the SEO plan meta mapping (plan D9): one Quick Reference row per copied writer page, H1s copied verbatim from each page's `#` line, title/description carried verbatim from the source shared meta data.
- `members/<family>.json` — `templates/<family>.json` `pages[]` restricted
  to the members whose writer page is copied.
- `expected-outcomes.yaml` — the locked misfit map: every copied member is
  either under `derived` or carries a `misfits[]` row.

## Members (47 writer pages)

- `home` (16): alden, amherst, cheektowaga, clarence, depew, east-aurora,
  eden, hamburg, kaisertown, kenmore, lackawanna, lancaster, north-buffalo,
  orchard-park, west-seneca, williamsville
- `industry` (8): government-buildings, healthcare-assisted-living,
  industrial-manufacturing, multifamily-housing, restaurants-hospitality,
  retail-offices, schools-public-facilities, warehouses-distribution
- `location` (5): grand-island, lewiston, locations-niagara-falls-ny,
  tonawanda, youngstown
- `location-sanborn` (6): east-amherst, gasport, getzville,
  locations-sanborn-ny, lockport, wheatfield
- `service-location` (2): cockroaches-east-aurora-ny, wasps
- `service-location-bed-bugs` (1): amherst-ny
- `service-location-bed-bugs-sanborn` (6): bed-bugs-sanborn-ny,
  east-amherst-ny, gasport-ny, getzville-ny, lockport-ny, wheatfield-ny
- `service-location-bed-bugs-niagara-falls` (1): bed-bugs-niagara-falls-ny
- `service-location-niagara-falls` (1): niagara-falls-ny (the ants page of
  that family; route `/ants/niagara-falls-ny`)
- `service-location-sanborn` (1): sanborn-ny (route `/ants/sanborn-ny`)

## Fixture edits

Every edit below was applied to the fixture copy only; the source tree is
untouched.

a) `shape: "list-items"` -> `"testimonials"` on every
   `comp-section-testimonials` template section — 9 sections (home order 7,
   location order 9, location-sanborn order 9, service-location order 13,
   service-location-bed-bugs order 12, service-location-bed-bugs-niagara-falls
   order 12, service-location-bed-bugs-sanborn order 12,
   service-location-niagara-falls order 13, service-location-sanborn
   order 13; industry has none).

b) `images[].alt` filled on all 18 `images[]` slots that lacked it in
   `compositions/custom/*.json`. Fourteen alts were copied from
   `website/src/data/pages/<page>.json` by consumer ID and slot (about-us 6,
   homepage 4, commercial-pest-control 1, contact 1, locations 1, services 1).
   The four `about-us` `client-gallery` alts were written from the photos
   for this fixture. `photo-1` shows the service car, `photo-2` the outdoor
   bait station, `photo-3` the basement snap trap, and `photo-4` the
   technician in white coveralls.

c) `manifest.yaml`: appended `thank-you` and `form-error` units
   (`unit_type: status`, `path: custom-pages/<id>.md`, routes `/thank-you`
   and `/form-error`, `status: complete`) and raised `total_units`
   131 -> 133. Both writer pages exist in the source tree and were copied.

d) Custom and legal writer pages copied from the same source working tree
   (custom-and-status-page-data): `core-pages/homepage.md`,
   `core-pages/contact.md`, `custom-pages/about-us.md`,
   `custom-pages/locations.md`, `custom-pages/services.md`,
   `custom-pages/commercial-pest-control.md`, `legal-pages/privacy.md`,
   `legal-pages/terms.md`.

e) Custom `shape` retags to the member-item roles (custom-and-status-page-data):
   `homepage` comp-section-testimonials `list-items` -> `testimonials`;
   `contact` and `locations` comp-section-office-directory `list-items` ->
   `office-directory`; `about-us` comp-section-tv-appearances
   `related-links` -> `tv-appearances`.

f) `expected-outcomes.yaml` gains a `custom:` block: `derived` lists
   about-us, locations, services, commercial-pest-control; `misfits` locks
   the two named custom misfits below.

## Locked misfits (plan D6)

- `service-pages/cockroaches-east-aurora-ny.md:89` ITEM_FIELD_MISSING,
  section `services-grid`
- `location-pages/lancaster.md:27` GROUP_WITHOUT_PROP, section
  `services-grid`
- `service-pages/wasps.md:45` TABLE_COLUMNS, section `pest-facts` (the
  writer section holding the 3-column table; `services-grid` in the brief was
  a placeholder)
- `location-pages/gasport.md:30` LINK_LED_BODY, section `services-grid`
- `core-pages/contact.md:32` OFFICE_ROWS_UNLABELED, section
  `location-details` (unlabeled office paragraphs; custom page)
- `core-pages/homepage.md:29` COLLECTION_MIXED_UNITS, section
  `services-grid` (the report anchors the section's `## What we treat`
  heading; a headless list then an H3 unit mixes forms; custom page)
