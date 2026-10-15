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
- Round 1, 2026-10-13: merged notes [round1-merged](../slots/round1-merged.md) from [round1-B](../slots/round1-B.md), [round1-C](../slots/round1-C.md), with rebuttals [B](../slots/round1-rebuttal-B.md), [C](../slots/round1-rebuttal-C.md).
- Each site draws its logo in its own colours from 8 families (`generate-logo.mjs:8-17`), so a byte check almost never fires on a shared shape (A,B,C).
- Seeded `pick` reshuffles existing sites when a list grows (`hash.mjs:11-13`). Assign-once precedent `variant-assignment.ts:209-232` (C).
- Reference favicon code exists at robert-b-payne `901adf18`, added by `6f0b4a40` and `bea3f707`. Its generator is reusable, its manifest-only evidence path is not (B; A verified).
- Allocating unused marks to newcomers needs a network-level input at generation, because bootstrap loads one site at a time (`run-bootstrap.mjs:14-20`) (C X4).

## Taken
Operator 2026-10-13: "1a | 2a".
- Q1 1a: a recoloured copy of the same mark is reuse. Each site records its mark identity. The network audit fails when two sites in one network share a mark, when a site's record is missing, or when the record does not match the favicon its HTML links. A byte-hash halt on the shipped favicon stays as a backstop. Reason: a person comparing sites sees the shape, not the colours, and per-site colours make a byte-only check pass forever.
- Q2 2a: live sites keep their recorded mark. A new site is allocated a mark unused in its network, which needs the network's used marks as an input at generation. Reason: a live favicon changes only by operator decision, and a recorded assignment stops library growth from reshuffling sites. What happens when no unused mark is left is Q4.
