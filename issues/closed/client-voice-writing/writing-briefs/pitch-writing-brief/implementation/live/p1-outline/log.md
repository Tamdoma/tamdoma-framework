---
skill: dev-create-pitch
result: DONE
status: success
coverage: complete
inventory:
  - pitch/hollow-brook/pitch-outline.json
local_plans:
  - composition/draft-pitch-outline
---

# dev-create-pitch outline route

Route `outline` resolved to one entry, `composition/draft-pitch-outline`, executed inline.

## Voice source

- `.spec/shared/business/brand/approved-copy.md`: absent.
- `.spec/shared/business/brand/voice.md`: present, approved by Ellis Grant (owner) 2026-09-28 for pitch and proposal copy. Kind is voice description, approved copy none, so no verbatim passages applied.
- Speaker is Northgate Studio (agency) addressing Dana Kessler (prospect owner). The prospect's own voice file was read as a source record only, not used as the speaking voice.

## Facts

- Prospect facts come only from the 14 entries in `pitch/hollow-brook/source-manifest.json` (notes, info, services, team, audience).
- Agency fact used: about 60 local service-business sites, from `.spec/shared/business/business/info.md`.
- No dollar loss figures or results were invented. Budget range from the notes was left out of narration because no scoped estimate exists yet.

## Clip plan

hook-intro, data-viz (70% referral share), three talking-points-reveal, cta-outro. Site-walkthrough and before-after were not assigned because the manifest has no screenshots or before/after assets.

## Validation

`pitch/hollow-brook/pitch-outline.json` passes `.claude/workspaces/pitch/schemas/pitch-outline.schema.json` (ajv 2020, valid=true).
