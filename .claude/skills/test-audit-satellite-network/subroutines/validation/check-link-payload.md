---
name: validation/check-link-payload
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Compare the planned client-link set against rendered per-route counts.
inputs:
  required:
  - key: site_root
    type: path
    description: Site artifact root.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/check-link-payload

## Purpose

Confirm the built site renders exactly the client links the 0.2.0 link plan places, and nothing else on the client domain.

## Inputs

- `04-content/link-plan.json`
- `03-ia/sitemap.json`
- `07-build/dist/**/*.html`
- `satellite-network-config.json`
- `04-content/link-rank-windows.json` (0.1.0) — the content stage's window-assignment record; its `windows` array lists `{site_id, slug, window {start, length}, planned, fixed}` per ranked page, the expected `ranked_window` each top-N brief and repair carries.

## Steps

1. Run `scripts/check-link-payload.ts` with the handoff path.
2. Count, on every sitemap route, each `<a>` whose host equals `client_url` host or is a subdomain of it (repeats included).
3. Apply the `site_placement` rule per route:
   - `footer`: every route exactly one client anchor inside `<footer>` with the planned `anchor_text`.
   - `home`: the homepage route exactly one client anchor outside `<footer>`, all other routes zero.
   - `rank`: the `rank_topn_slug` route exactly one client anchor with the planned anchor text. When the printed run covers the client's rank, the anchor sits inside the `<li>` whose zero-based index is that one-based rank in the sitemap `providers` row minus the list's `start` — the client's `<li>` inside the one `<ol>` whose items name `providers`. When the printed run excludes the client's rank, the client is absent from the list and the anchor sits in a body paragraph outside the list, header, navigation and footer; a footer or in-list anchor fails. All other routes zero.
4. Halt when the rendered set differs from the planned set; the check details name the site and every offending route (missing, extra, wrong position, or wrong anchor text).

## Outputs

- Check evidence in `deploy-readiness.json`.

## Halt Conditions

- `CLIENT_LINK_PAYLOAD_MISSING`
- `MISSING_INPUTS`
