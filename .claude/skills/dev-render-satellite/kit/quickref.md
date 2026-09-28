---
type: reference
title: dev-render-satellite quick reference
description: One-screen reminder of the render pipeline contract.
tags: [render, satellite, quickref]
---

- Render root: `07-build/dist` per site; assets under `dist/assets/<name>.<sha16>.<ext>`.
- Variants: header_nav, hero, hierarchy, columns, footer; header_nav+hero spread across the network (distinct pairs, seeded by network_id+version), other slots seeded from site_id+seed+slot; recorded file wins if valid.
- Carrier contract: `.bg-surface-{base,card,elevated}` on body/carriers; `.text-role-{body,heading,muted,link,inverse}` on text elements; AA asserted at build.
- Halts: RAW_HTML_IN_PAGE, SCHEMA_PAYLOAD_MISSING, VARIANT_ASSIGNMENT_INVALID, SEMANTIC_CONTRAST, RENDERER_VERSION_UNAVAILABLE, INPUT_MISSING, NETWORK_BUILD_FAILED.
- Audit: runPerSite is never edited; handoff carries site_root, network_config_path, ledger_path, optional recorded tool outputs.
- Ledger: site-render entry per site (deliverables=[build-record.json]); network-build entry after comparison.
