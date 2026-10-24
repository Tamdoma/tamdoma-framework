---
type: reference
title: dev-render-satellite quick reference
description: One-screen reminder of the render pipeline contract.
tags: [render, satellite, quickref]
---

- Render root: `07-build/dist` per site; assets under `dist/assets/<name>.<sha16>.<ext>`.
- Variants: header_nav, hero, hierarchy, columns, footer; hero+columns and header_nav+footer spread across the network (distinct pairs per site, seeded by network_id+version, halts VARIANT_SPREAD_EXHAUSTED when a pool is too small), other slots seeded from site_id+seed+slot; recorded file wins if valid.
- Profiles: variant-assignment.json carries a seeded `profile` id (schema 1.1.0) drawn from `profiles.json` — 16 visual profiles, distinct on every axis, spread like the pair pools and filtered by the site's persona theme mode (halts VARIANT_PROFILE_SPREAD_EXHAUSTED / VARIANT_PROFILE_UNKNOWN / VARIANT_PROFILE_MODE_UNSUPPORTED; pool twins halt PROFILE_POOL_DUPLICATE). The profile's woff2 faces copy into `dist/assets/fonts/` with `licenses.json` and one `<link rel="preload" as="font">` per page; `--profile-*` vars and per-profile pinned offsets (header-measurements.json) drive the emitted stylesheet. Regenerate `fonts/`+`fonts.json` via `scripts/write-fonts.ts` and `header-measurements.json` via `scripts/measure-header-offsets.ts` after profile or chrome changes.
- Rendered review: a measured profile mismatch halts `RENDERED_PROFILE_DEFECT` naming site/page/field (missing measured profile requires recapture); a judged look-alike `assignment` finding carrying `profile` goes through `scripts/apply-review-repair.ts`, which draws a replacement held by no peer and keeps the other slots. A second judged profile fail in the same cycle halts `REVIEW_PROFILE_BOUND`; see [the verify subroutine](../../test-audit-satellite-network/subroutines/phases/rendered-review-verify.md).
- Carrier contract: `.bg-surface-{base,card,elevated}` on body/carriers; `.text-role-{body,heading,muted,link,inverse}` on text elements; AA asserted at build.
- Chrome plan: `03-ia/chrome-plan.json` per site pins header_behaviour (pinned|pinned-bar|static) + mobile_menu (drawer|overlay|sheet); absent halts CHROME_PLAN_MISSING, unparseable/shape-wrong/site_id-mismatch halts CHROME_PLAN_INVALID; never read from variant-assignment.json.
- Halts: RAW_HTML_IN_PAGE, SCHEMA_PAYLOAD_MISSING, VARIANT_ASSIGNMENT_INVALID, RENDERER_VERSION_UNAVAILABLE, INPUT_MISSING, NETWORK_BUILD_FAILED, SATELLITE_BODY_BINDING_STALE (body edited after its review binding; fix = re-enter content-review); SEMANTIC_CONTRAST only in frozen versions <= 1.11.0.
- Audit: runPerSite is never edited; handoff carries site_root, network_config_path, ledger_path, optional recorded tool outputs.
- Ledger: site-render entry per site (deliverables=[build-record.json]); network-build entry after comparison.
- Photo gate (route `photo-gate`): `bun scripts/photo-gate.ts --network <id> [--sites a,b] [--reply done|skip|keep] [--placements <json>]`; keep confirms existing placements after edited page bodies (re-validates entries, rewrites `_content_hashes`, refuses `--placements`). Creates `06-images/pages/<slug>/` per affected site (skips thank_you, not_found, /404; peers get nothing), writes + prints `<networkRoot>/photo-request.md`, runs bundle prepare per site.
- Photos contract: entries `{file, page, placement, target, decorative, alt?}`; targets `hero`, section id, or `<block>:before|after`; JPEG/WebP, max side 1600px; `_content_hashes` pins page bodies (`PHOTO_PLACEMENT_STALE` on drift).
- Hero derivatives: a `hero-background` photo emits `Bun.Image` WebP derivatives at 640/1024w (widths below the source) into `dist/assets/` plus the copied source as the final srcset candidate.
- Gate halts: `PHOTO_RENDERER_UNSUPPORTED` (renderer < 1.2.0, names required version), `PHOTO_TARGET_UNRESOLVED`, `PHOTO_ENTRY_INVALID`, `PHOTO_PLACEMENT_INVALID` — all naming site, page and file where applicable. Skip or empty folders write empty `photos.json` and proceed.
