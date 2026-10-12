# Intake: satellite-favicon

## Scope
Each rendered satellite site ships its own favicon, separate from its logo, and the network audit fails when two sites in one network reuse a favicon.

Satellite render, image-slot bootstrap and network audit.

Grouping approved by operator 2026-10-12 ("1a"): seven charts from the 17 reports pulled 2026-10-12.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#215
- Operator: 2026-10-12 chart-issues door

## Source: Tamdoma/tamdoma-framework#215
# Satellite sites have no separate favicon and no check that favicons differ across a network

Source: Tamdoma/tamdoma-framework#215
URL: https://github.com/Tamdoma/tamdoma-framework/issues/215

Unverified intake.

## Observation
In `dev-render-satellite`, each satellite site's favicon is its logo
(`scripts/render-page.ts:491` links `rel="icon"` to `ctx.assets.logo`).
There is no separate per-site favicon, and the network audit
(`test-audit-satellite-network`) has no metric that checks whether two
sites in the same network share a favicon or branding mark.

A consumer fork added this locally: a per-site favicon mark library
(`.claude/shared/favicon-marks/`), a `favicon.mark_hash` field in the image
manifest, and a `favicon_mark_distinctness` pairwise audit metric.
Reference: commit `901adf18` in `Tamdoma/robert-b-payne`.

## Location
Satellite network workspace: `dev-render-satellite`,
`design-bootstrap-image-slots`, `test-audit-satellite-network`.

## Reproduction
Render any satellite network and inspect each site's `<head>` icon link.
The audit report contains no favicon or branding distinctness result.

## Expected behavior
Each site has its own favicon, separate from the logo, and the network
audit fails when two sites share one.

## Urgency
Shared branding marks across a satellite network can reveal that the sites
have one owner. Workaround: logos are seeded per site, so favicons usually
differ, but nothing enforces it.

## Source: operator 2026-10-12
46 new issues pulled. We need to consolidate and chart them out. Are they all new? When were they submitted? Use slot b consultant (active in this herdr tab already)

Slot b  wrote it now, so get it and consolidate

1a | 2a |

## Agent findings
Opening map by A and B at 23cd3d8c9, 2026-10-12: [map-merged](../audit-dispatch-contracts/slots/map-merged.md), [map-A](../audit-dispatch-contracts/slots/map-A.md), [map-B](../audit-dispatch-contracts/slots/map-B.md).

No existing chart covers favicons (A,B).
