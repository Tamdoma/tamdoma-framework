---
skill: dev-build-astro
result: PARTIAL
status: partial
coverage:
  residue:
    - "phases/pre-page-gate automated check: verify-astro-architecture.js exits 1 on Check 16 (composition parity) and Check 18 (CUSTOM page file strategy) because src/pages/index.astro and src/pages/contact.astro do not exist before page assembly"
inventory:
  - website/f3-form-marker/manifest.yaml
  - /.spec/workspaces/website/context/development/f3-form-marker/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/context/development/f3-form-marker/unit-specs/form-keys.yaml
  - website/f3-form-marker/src/components/Analytics.astro
  - website/f3-form-marker/src/scripts/motion-observer.js
local_plans:
  - phases/plugin-dependency-setup
  - phases/layouts
  - analytics/consent-lifecycle
  - analytics/gtm
  - analytics/ga4-direct
  - analytics/apply-config
  - prep/forms-provision
  - phases/pre-page-gate
  - prep/compute-batch-assignments
---

# dev-build-astro: real-site-form-marker-prep

## Plan

Locked route `page-assembly-prep`, executed in order with no substitution: plugin-dependency-setup, layouts, consent-lifecycle, gtm, ga4-direct, apply-config, forms-provision, pre-page-gate, compute-batch-assignments. `offer_slug` is unbound, so the analytics entries run.

## Results

1. plugin-dependency-setup: PASS. Component map has no `contentArea.proseClasses`. Affected files: none.
2. layouts: existing BaseLayout kept. `src/scripts/page-url.ts` matches the kit. `src/scripts/motion-observer.js` was stale and was recopied from `kit/pattern-motion-observer.js`. No `src/data/shared/navigation.json`, no font preloads (system font), no variant scripts, so no header, preload, or variant changes.
3. consent-lifecycle: regions `[us_ca]` is non-empty with no eu/uk/br, so consent is not required. `mode: none, default: granted` is valid. Analytics.astro grants `analytics_storage` only.
4. gtm: not applicable (`container.type: ga4-direct`).
5. ga4-direct: added the delegated `cta_click` handler declared in `tracking.custom_events` to `src/components/Analytics.astro`.
6. apply-config: schema `analytics-config-v1` valid. `ga4.measurement_id` G-FIXTURE1 passes `analytics-id-rules.js`. Sink `src/data/analytics.public.json` already holds `ga4_measurement_id` and `spa_mode: false`.
7. forms-provision: one form-bearing section (`contact.json` section `form`, `action` + `submitLabel`) on `/contact/`. Purpose `contact` confirmed in `goals/conversion.md` with explicit recipients. No attachment field. Provision ran once: `ok: true`, `status: ready`, form_id DflCxYxDi, no problems or unconfirmed recipients. Artifact `.temp/integrations/formspark/provision-2026-10-18T02-19-37-437Z-2304599.json`. Published `form-keys.yaml`.
8. pre-page-gate: manual checks 1-4, 6-8 pass. Automated verifier needs `--dist-root` (not in the documented command), so the project was built to `dist-mpa`. The build exits 1 at `SITEMAP_EMPTY_INDEX` because no indexable pages exist yet, but the build records were written. Verifier then fails Checks 16 and 18 only, both requiring the page files that page assembly creates.
9. compute-batch-assignments: 7 components found. `family-membership.ts check` exit 0 (custom: home, contact). No fidelity sources. Schema facts injected for `/` and `/contact/`, `schema_unit_ids: [home, contact]`. `form_keys` stamped on `contact`. `batch-lane.ts fit` exit 0 (`batch=1 pages=6 size=144982`). Candidate published as `_batch-assignments.yaml`.

## Framework defects

- pre-page-gate's automated command omits the required `--dist-root`, and the verifier has no pre-assembly mode, so Checks 16 and 18 can never pass at this phase.
