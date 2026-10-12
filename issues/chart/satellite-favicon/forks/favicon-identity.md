# Favicon identity

## Question
Q1. Does "same favicon" mean byte-identical files, or the same underlying mark even when recolored?
Q2. When a new site joins a network, do existing deployed sites keep their marks?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- Satellite charts: [satellite-deploy-truth](../../satellite-deploy-truth/CHART.md), [satellite-current](../../satellite-current/CHART.md)

## Findings
- Favicon link uses the logo asset `.claude/skills/dev-render-satellite/scripts/render-page.ts:491` (A,B).
- SVG bootstrap writes logo, background and OG template only `.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs:22`; the v2 `svg_only` branch writes no image manifest `:1`, `:18`, so a manifest-only `favicon.mark_hash` would miss it (B).
- Pairwise metric type has no favicon metric `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:236` (B).
- Mark ID catches shared shapes but needs stable allocation; byte hash is easy to inspect but misses identical-looking marks with different serialization (B).
