# Chart: media-delivery

## Destination
The built Astro site copies exactly the media its compositions reference into one public location, every declared image slot has real bytes, and video slots follow the mockup-delivery video decision.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `media-delivery` (sources #151, #161, #162):
  - `image-slot-assignment`, blocked-by mockup-delivery `photo-intake-optimizer`, phase-outcomes `residue-triage`, composition-contract `family-membership-resolver`
  - `site-media-publisher`, blocked-by mockup-delivery `mockup-asset-bundle`, `mockup-video-delivery`, and `image-slot-assignment`
- `site-media-publisher` also waits on readiness input `LENS_MOCKUP_TYPES_REVISION` (operator O1a 2026-10-06), set after the Lens leaf `mockup-limits-and-types` deploys.

## Spine

This chart owns stages 3 (`image-slot-assignment`) and 6 (`site-media-publisher`) of the media chain spine, run by `bun run hooks:selftest`. The stage table and rule owners are in [mockup-delivery](../mockup-delivery/CHART.md).

## Forks taken
- [Public media copy](forks/media-copy.md): only used media (1a) in public/media/ (2a); every image slot assigned before the composition audit (3a); one publisher in data-extraction-finalize (4a).

## Open forks
None.

## Fog
None.

## Off route
None.
Handed off 2026-10-07
