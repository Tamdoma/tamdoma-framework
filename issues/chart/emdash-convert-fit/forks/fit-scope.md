# Fit scope

## Question
Does conversion add a fit check with a minimum contract, a migration, or preserve integrations?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 4a: fit check before the first write
- [form-uploads upload scope](../../form-uploads/forks/emdash-scope.md) Taken 2026-10-15: a site with a recorded `worker.uploads` is refused until EmDash has forms and attachments. Deploy halts it with `UPLOAD_SCOPE_UNSUPPORTED` as the backstop. The fit check should list it up front, and a later path that keeps uploads proves old email links still work. EmDash sites have no forms today (no form block in `dev-build-astro/kit/emdash/block-map.json`).

## Findings
- Fails after 12 phases (A,B,C) [map-merged](../slots/map-merged.md)
