---
type: reference
title: dev-render-satellite quick reference
description: One-screen reminder of the render pipeline contract.
tags: [render, satellite, quickref]
---

- Render root: `07-build/dist` per site; assets under `dist/assets/<name>.<sha16>.<ext>`.
- Packages (renderer 1.12.0+): `05-design-system/site-design/` supplies chrome, per-kind templates, logo, mark and fonts. `scripts/site-package-render.ts` binds the pages and emits package font faces with their weight/style, preloading exactly the faces marked `first_screen`.
- Frozen rebuilds (below 1.12.0): already-built sites keep their recorded renderer, pooled assignments, profiles, fonts and chrome plan from the frozen version. New sites and package redesigns refuse pooled versions. No source pool or regeneration scripts remain.
- Rendered review: package sites compare measured font families with the package. A mismatch halts `RENDERED_PROFILE_DEFECT`; a missing measurement requires recapture. Pooled assignment/profile repair applies only to frozen sites. See [the verify subroutine](../../test-audit-satellite-network/subroutines/phases/rendered-review-verify.md).
- Carrier contract: `.bg-surface-{base,card,elevated}` on body/carriers; `.text-role-{body,heading,muted,link,inverse}` on text elements; rendered-page contrast is judged by the audit's measured check.
- Chrome: package markup and CSS own the header, footer and menu layout; `{{{nav}}}` supplies the native `<details>` menu toggle with nested lists and Escape/focus-leave handler; the optional `{{{nav_links}}}` emits `nav.site-nav` with `details.site-nav-group` disclosures. `{{{logo}}}` reserves the logo's viewBox dimensions before loading. Only frozen pooled sites read `03-ia/chrome-plan.json`.
- Halts: RAW_HTML_IN_PAGE, SCHEMA_PAYLOAD_MISSING, VARIANT_ASSIGNMENT_INVALID, RENDERER_VERSION_UNAVAILABLE, INPUT_MISSING, NETWORK_BUILD_FAILED, SATELLITE_BODY_BINDING_STALE (body edited after its review binding; fix = re-enter content-review); SEMANTIC_CONTRAST only in frozen versions <= 1.11.0.
- Audit: runPerSite is never edited; handoff carries site_root, network_config_path, ledger_path, optional recorded tool outputs.
- Ledger: site-render entry per site (deliverables=[build-record.json]); network-build entry after comparison.
- Photo gate (route `photo-gate`): `bun scripts/photo-gate.ts --network <id> [--sites a,b] [--reply done|skip|keep] [--placements <json>]`; keep confirms existing placements after edited page bodies (re-validates entries, rewrites `_content_hashes`, refuses `--placements`). Creates `06-images/pages/<slug>/` per affected site (skips thank_you, not_found, /404; peers get nothing), writes + prints `<networkRoot>/photo-request.md`, then prepares per lane: bundle prepare on pooled sites, source-pipeline prepare on package sites, and only folders/request/`photos.json` (no prepare or favicon) on package-era sites without a package.
- Photos contract: entries `{file, page, placement, target, decorative, alt?}`; targets `hero`, section id, or `<block>:before|after`; JPEG/WebP, max side 1600px; `_content_hashes` pins page bodies (`PHOTO_PLACEMENT_STALE` on drift).
- Photo derivatives: every placed photo emits `Bun.Image` WebP derivatives at 640/1024w (widths below the source) into `dist/assets/` plus the copied source as the final srcset candidate; photo `<img>` emits `srcset`+`sizes` (`100vw` eager / `auto, 100vw` lazy) and `fetchpriority="high"` on eager. Section backgrounds stay CSS `url()`.
- Gate halts: `PHOTO_RENDERER_UNSUPPORTED` (renderer < 1.2.0, names required version), `PHOTO_TARGET_UNRESOLVED`, `PHOTO_ENTRY_INVALID`, `PHOTO_PLACEMENT_INVALID` — all naming site, page and file where applicable. Skip or empty folders write empty `photos.json` and proceed.
- Package artifacts: `commitPackageFavicon` writes a 96px PNG raster of `mark.svg` with record `source: 'package'` and `mark_id: 'pkg-<sha16>'`. No catalog mark or variant assignment is generated. `input_hashes.design` is `sitePackageHash`. The save check is `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>` from the repo root.
