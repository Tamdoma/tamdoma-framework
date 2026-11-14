---
name: prep/offer-reservation
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Single-writer reservation of one offer's offer_slug, folders and routes
  before any extraction or assembly. Appends the offer's entry to offers.yaml
  (offers-v1) and refuses any offer_slug, folder, or route already reserved by
  another offer or already present in the built site.
inputs:
  required:
    - key: workspace
      type: string
      description: "Workspace name resolving [workspace] in the offers.yaml path"
    - key: offer_slug
      type: string
      description: "Bound offer slug; namespaces src/offers/<offer_slug>/, public/offers/<offer_slug>/, and routes /<offer_slug>*"
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root scanned for built-site collisions"
    - key: forms_source_ref
      type: string
      description: "Provision receipt path recorded verbatim as forms_source_ref (default /.spec/shared/business/integrations/formspark.yaml); never resolved or existence-checked"
    - key: variants
      type: array
      description: "Variant ids; each adds /<offer_slug>/v/<variant> to routes and sitemap_urls"
outputs_written:
  - path: "/.spec/workspaces/[workspace]/deliverables/development/offers.yaml"
    description: "Reservation registry (offers-v1) listing each offer's offer_slug, folders, routes, optional_routes, sitemap_urls, form_entries, forms_key_env, forms_source_ref"
outputs:
  - key: offers_yaml_path
    type: path
    description: "Resolved path to offers.yaml"
  - key: reservation
    type: object
    description: "The appended offer entry"
---

# Subroutine: prep/offer-reservation

## Purpose

Reserve one offer's offer_slug, folders and routes before content extraction and page assembly, and record the reservation in `offers.yaml` (`offers-v1`). This subroutine is the single writer of `offers.yaml` reservations; `finalize/forms-declaration` later replaces only the offer's `form_entries`. The gate, `offer-analytics-join` and `emdash-offer-join` read the file as the declared additions for this offer.

## When to Use

Invoke on the `offer-data-extraction-prep` route after `phases/environment-check` and before `prep/shared-data-prepass`, so every later offer artifact lands inside the reserved folders.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `workspace` | string | Yes | Workspace name resolving `[workspace]` in the offers.yaml path |
| `offer_slug` | string | Yes | Bound offer slug, kebab-case (e.g. `offer-b`) |
| `output_path` | path | Yes | Astro project root scanned for built-site collisions |
| `forms_source_ref` | string | Yes | Provision receipt path recorded verbatim as `forms_source_ref` (default `/.spec/shared/business/integrations/formspark.yaml`); never resolved or existence-checked |
| `variants` | array | Yes | Variant ids; each adds `/<offer_slug>/v/<variant>` to routes and `sitemap_urls` |

## Process

Run `scripts/reserve-offer.ts` once with all five required flags:

```bash
REPO_ROOT="$(git rev-parse --show-toplevel)"
bun "$REPO_ROOT/.claude/skills/dev-build-astro/scripts/reserve-offer.ts" \
  --workspace-root "$REPO_ROOT/.spec/workspaces/<workspace>" \
  --slug <offer_slug> \
  --variants <variants joined by ','> \
  --forms-source-ref <forms_source_ref> \
  --project-root <output_path resolved to an absolute filesystem path under REPO_ROOT>
```

- `--workspace-root`: the absolute workspace directory `$REPO_ROOT/.spec/workspaces/<workspace>` from `workspace`
- `--slug`: the bound `offer_slug`
- `--variants`: `variants` joined into a comma-separated list
- `--forms-source-ref`: `forms_source_ref` verbatim, in its repo-relative `/.spec/...` form — the provision receipt path is recorded as `forms_source_ref` and must not be resolved to an absolute filesystem path or existence-checked (provision creates the receipt later in `page-assembly-prep`, so it legitimately may not exist yet)
- `--project-root`: resolve `output_path` against `REPO_ROOT`, removing its repo-relative leading `/` when present; pass the resulting absolute filesystem path

The script:

1. Builds the offer entry:
   - `folders`: `src/offers/<offer_slug>/` and `public/offers/<offer_slug>/`
   - `routes`: `/<offer_slug>`, `/<offer_slug>/v/<variant>` per variant, `/<offer_slug>/disclaimer`, `/<offer_slug>/thank-you`
   - `optional_routes`: `/<offer_slug>/privacy` — always reserved so a later per-offer privacy page cannot collide. Join route checks require 200 on `routes`; on `optional_routes` they require 200 when the candidate emitted the page (prep records emitted optional routes) and tolerate 200 or 404 otherwise (5xx and transport errors still fail).
   - `sitemap_urls`: all of the above except `/<offer_slug>/thank-you`; keeping `/<offer_slug>/privacy` here is a pure allowance with no existence assertion
   - `form_entries`: `[]`; `finalize/forms-declaration` replaces it with the form keys it writes when the offer declares forms — a formless offer keeps `[]` and deploy skips its receipt check
   - `forms_key_env`: `formsKeyEnvFor(offer_slug)` — `FORM_ACCESS_KEY_<OFFER_SLUG>`, offer_slug upper-cased with `-` to `_`. This exported function is the single env-name rule shared with forms-declaration.
   - `forms_source_ref`: `forms_source_ref` input verbatim
2. Refuses when the offer_slug, any folder, or any route in `routes` or `optional_routes` is already reserved by another offer's entry in `offers.yaml`.
3. Refuses when any folder exists under the project root or any route resolves to an existing page under `src/pages/` or a `.page-map.json` route (built-site collision). A route resolves when `<route>.<ext>` or `<route>/index.<ext>` exists for `astro`, `md`, `mdx`, `ts`, `js`, `mts`, `mjs`, or `cjs`, covering both page files and endpoint sources, or when a `.page-map.json` entry's `route` equals it after trailing slashes are stripped.
4. On success, appends the entry to `offers.yaml` at `/.spec/workspaces/<workspace>/deliverables/development/offers.yaml`, creating the file and directory when absent.

## Collision Halts

Every refusal names the colliding value and its owner, and leaves `offers.yaml` untouched:

- `HALT: OFFER_SLUG_COLLISION` — `offer_slug` already reserved by another offer.
- `HALT: OFFER_FOLDER_COLLISION` — a reserved folder is already claimed by another offer or already exists in the project (e.g. `src/offers/<offer_slug>/`, `public/offers/<offer_slug>/`).
- `HALT: OFFER_ROUTE_COLLISION` — a reserved route is already claimed by another offer or already resolves to a page or endpoint source under `src/pages/` or a `.page-map.json` route.

## Output

- `/.spec/workspaces/<workspace>/deliverables/development/offers.yaml` (`offers-v1`):

```yaml
$schema: offers-v1
offers:
  - slug: offer-b
    reserved_at: "2026-10-01T09:00:00Z"
    folders: [src/offers/offer-b/, public/offers/offer-b/]
    routes: [/offer-b, /offer-b/v/a, /offer-b/v/b, /offer-b/disclaimer, /offer-b/thank-you]
    optional_routes: [/offer-b/privacy]
    sitemap_urls: [/offer-b, /offer-b/v/a, /offer-b/v/b, /offer-b/disclaimer, /offer-b/privacy]
    form_entries: []
    forms_key_env: FORM_ACCESS_KEY_OFFER_B
    forms_source_ref: /.spec/shared/business/integrations/formspark.yaml
```

## Validation Checklist

- [ ] `offers.yaml` carries `$schema: offers-v1` and the offer's full entry
- [ ] `forms_key_env` came from `formsKeyEnvFor(offer_slug)`, not a hand-edited name
- [ ] No offer_slug, folder, or route overlaps another offer's reservation or the built site
- [ ] A collision halted with the colliding value and owner named, and wrote nothing
- [ ] This run is the single writer; no batch worker writes `offers.yaml`
