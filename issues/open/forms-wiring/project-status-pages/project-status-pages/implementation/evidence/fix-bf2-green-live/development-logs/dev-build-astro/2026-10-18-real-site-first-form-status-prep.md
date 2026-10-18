---
skill: dev-build-astro
result: PARTIAL
coverage:
  residue:
    - "phases/pre-page-gate automated check: verify-astro-architecture.js exits DIST_ROOT_MISSING without --dist-root, and no published build can exist before page assembly (a pre-page astro build fails SITEMAP_MISSING)"
inventory:
  - .spec/workspaces/website/context/development/f3-first-form-status/unit-specs/form-keys.yaml
  - .spec/workspaces/website/context/development/f3-first-form-status/unit-specs/_batch-assignments.yaml
  - website/f3-first-form-status/manifest.yaml
  - .temp/integrations/formspark/provision-input.json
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

# dev-build-astro: real-site-first-form-status-prep

Handoff `real-site-first-form-status-prep`, phase `development-page-assembly-prep`, route `page-assembly-prep`. Project `website/f3-first-form-status`, workspace `website`, no `offer_slug`.

## Chosen plan

The locked route, in order: plugin-dependency-setup, layouts, consent-lifecycle, gtm, ga4-direct, apply-config, forms-provision, pre-page-gate, compute-batch-assignments. Rationale: the route carries entries, so they run in array order with no substitution.

## Results

1. plugin-dependency-setup: the component map has no `contentArea.proseClasses` and no template classes were passed. No catalogue match. PASS, affected_files: [].
2. layouts: `src/layouts/BaseLayout.astro` already exists. It imports `../styles/app.css` and `../scripts/page-url`, derives canonical/og:url/twitter:url from `pageUrl`, renders `Analytics` in head, and mounts `motion-observer.js` with DOMContentLoaded, pageshow-persisted, and pagehide teardown. `src/data/shared/navigation.json` is absent, so no typed Header/MobileNav is generated. The component library has no `_variant-code`, so no variant mount. No changes.
3. analytics/consent-lifecycle: mode `none`, default `granted`, regions `[us_ca]`. consent_required is false (no eu/uk/br, regions non-empty), so granted-analytics-only is valid. `Analytics.astro` emits analytics_storage granted and all three ad signals denied. PASS.
4. analytics/gtm: `container.type` is `ga4-direct`. Not applicable, ended.
5. analytics/ga4-direct: `src/components/Analytics.astro` already matches the contract (gtag.js async, dataLayer + consent default before config, MPA `gtag('config')` plus pageshow-persisted restore, sink import, no hardcoded ID). No changes.
6. analytics/apply-config: config `$schema` analytics-config-v1 valid. `ga4.measurement_id` = `G-FIXTURE1` from `.spec/shared/business/integrations/google-analytics.yaml` passes `GA4_ID_PATTERN` and is not denylisted. Sink `src/data/analytics.public.json` already holds `ga4_measurement_id: G-FIXTURE1`, `spa_mode: false`. Layout imports Analytics. DONE. CSP hints: www.googletagmanager.com (script), www.google-analytics.com, analytics.google.com, region1.google-analytics.com (connect/img).
7. prep/forms-provision: one form-bearing section, `/contact/` section `form` (`action` literal plus `submitLabel`). Purpose `contact` confirmed in `goals/conversion.md` with explicit recipients. No attachment field. Input problems: none. Provision ran once at the repo root: `ok: true`, `status: ready`, entry `site/contact` form_id `DflCxYxDi`, protection `ready`, no actions/problems/info, `recipients_confirmation_unknown: []`. Artifact `.temp/integrations/formspark/provision-2026-10-18T10-05-05-640Z-3238833.json`. Published `form-keys.yaml` joined to receipt `botpoison_public_key`.
8. phases/pre-page-gate: manual checklist all pass (no pages.json, no services bundle, 3 per-page data files for 2 pages, 7 components, package scripts dev/build/preview present, composition section order matches data for both pages, every composition section has a `sections` entry with content). Automated check could not run, see residue.
9. prep/compute-batch-assignments: 7 components exist. `family-membership.ts check` exit 0: custom [contact, homepage], families {}, secondary []. No HOME canonical fidelity source in handoff and no page-mockups directory, so no `fidelity_source`. Schema facts injector exit 0 for `/` and `/contact/`; attached to both units and `schema_unit_ids: [homepage, contact]`. `form_keys` stamped on `contact` only; every form-bearing route has a key. Pass-through fields stamped on every unit; `offer_slug` omitted (unbound). `batch-lane.ts fit` exit 0 (`batch=1 pages=6 size=145142`). Candidate published as `_batch-assignments.yaml`. Total batches: 1.

## Finding

The pre-page-gate subroutine documents `verify-astro-architecture.js` without `--dist-root`, but the script requires `--dist-root` pointing at a published build. Before page assembly only `404.astro` exists, and an `astro build` fails in the sitemap finalizer (`SITEMAP_MISSING`). The automated check is unreachable at this phase. The trial build output (`dist-mpa/`, `.build-published.json`, `.astro/`) was removed.
