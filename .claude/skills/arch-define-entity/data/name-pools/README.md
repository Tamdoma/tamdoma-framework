# Name Pools

Each file in this directory provides deterministic fragments for `renderBusinessName()`. The generator selects a pool by `brand_archetype`, so every archetype in `BRAND_ARCHETYPES` must have one matching JSON file.

The local QA site type uses these expert-explainer pools:

- `master_practitioner.json`
- `patient_teacher.json`
- `field_veteran.json`
- `methodical_diagnostician.json`

These pools keep the site identity in the publisher/persona layer only. Client expert identity stays in the foundation config and is consumed later by schema/content leaves.
