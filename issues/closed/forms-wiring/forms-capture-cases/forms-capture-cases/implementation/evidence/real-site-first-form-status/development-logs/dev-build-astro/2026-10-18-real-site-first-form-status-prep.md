---
skill: dev-build-astro
result: PARTIAL
coverage:
  residue:
    - "phases/pre-page-gate automated verifier exit 0 (checks 16 and 18 require src/pages/index.astro and src/pages/contact.astro, which page assembly creates)"
local_plans:
  - phases/layouts
  - analytics/consent-lifecycle
  - analytics/ga4-direct
  - analytics/apply-config
  - prep/forms-provision
  - phases/pre-page-gate
  - prep/compute-batch-assignments
inventory:
  - /.spec/workspaces/website/context/development/f3-first-form-status/unit-specs/form-keys.yaml
  - /.spec/workspaces/website/context/development/f3-first-form-status/unit-specs/_batch-assignments.yaml
  - website/f3-first-form-status/manifest.yaml
  - .temp/integrations/formspark/provision-input.json
---

# dev-build-astro: real-site-first-form-status-prep

## Plan

chosen_plan: [phases/layouts, analytics/consent-lifecycle, analytics/ga4-direct, analytics/apply-config, prep/forms-provision, phases/pre-page-gate, prep/compute-batch-assignments]
rationale: locked page-assembly-prep route from the handoff objective. offer_slug is unbound, so the analytics entries run. analytics-config container.type is ga4-direct, so analytics/gtm does not apply.

## phases/layouts

BaseLayout.astro already present and conformant: frontmatter app.css import, pageUrl canonical/og:url/twitter:url, head slot, motion observer mounted with DOMContentLoaded, pageshow-persisted, pagehide teardown. Fonts are system-only (font-delivery.json), so no preload tags. No navigation.json, so the typed header is not instantiated and the layout nav slot fallback stays. No variant scripts in the component library. No files changed.

## Analytics

- consent-lifecycle: regions [us_ca] has no opt-in region, so mode none with default granted is valid. Analytics.astro grants analytics_storage only.
- ga4-direct: Analytics.astro present, reads src/data/analytics.public.json, MPA path with gtag config plus pageshow-persisted restore.
- apply-config: integrations ga4.measurement_id G-FIXTURE1 matches the sink. Sink holds ga4_measurement_id and spa_mode false. Layout renders Analytics in head. No files changed.

## prep/forms-provision

Inventory: one form-bearing section, /contact/ section 2 (comp-section-form, action + submitLabel bound). Purpose contact confirmed in goals/conversion.md, recipients stated there. No attachment field. Key site/contact, owner site.
Provision ran once: ok true, status ready, form_id DflCxYxDi, protection ready, no problems, actions, or unconfirmed recipients. Artifact: .temp/integrations/formspark/provision-2026-10-18T01-23-38-425Z-397123.json
Published form-keys.yaml (form-keys-v1) with botpoison_public_key from the receipt.

## phases/pre-page-gate

Manual checklist: PASS on all 8 checks. No pages.json, no centralized bundles, 3 per-page data files for 2 pages, 7 components, no inline HTML, section order matches compositions, dev/build/preview scripts present, every composition section has a content-bearing entry under sections in both data files.
Automated verifier: exit 1. It requires --dist-root, so the project was built first. The build hook fails with SITEMAP_MISSING because only 404 exists. Verifier run with the partial dist: checks 16 (composition parity) and 18 (CUSTOM page file strategy) fail with "No page file found" for home and contact. All other checks pass. These two checks test page-assembly outputs, so the gate cannot pass before page assembly. This is a gate contract defect, recorded as residue. The partial dist was removed.

## prep/compute-batch-assignments

- Phase gate: 7 components found.
- family-membership check: exit 0, custom [contact, home], no families, no secondary.
- Fidelity: no canonical handoff entry, no page-mockups directory, so no fidelity_source rows.
- Schema facts: injector exit 0 for / and /contact/. Attached per unit. schema_unit_ids [home, contact].
- Form keys: contact stamped with site/contact. No other form-bearing route.
- Pass-through fields stamped on every unit: composition_maps_path, component_map, data_files_path, design_system_path, site_url, thank_you_path, spec_path. offer_slug not bound, not stamped.
- batch-lane fit: exit 0 (batch=1 pages=6 size=145079). Candidate renamed to _batch-assignments.yaml.

Total batches: 1
