# Does push-resource ship link only?

## Question
The portal's `POST /v1/resources` accepts only `LinkResourceInput` (`kind: link`). Ship `push-resource` as link-only and rule the file kind out until the portal exposes it?

### Carries
- Report constraint: no portal-side changes.

## Findings
See ../slots/map-merged.md F4.
- (A) `openapi.json` `/v1/resources` POST request body is `LinkResourceInput` with `kind` const `link`; no file input schema exists. (B, verified) Same.

## Resolution
Operator 2026-09-12: "3a". `push-resource` sends link resources only. Reason: `POST /v1/resources` accepts only `LinkResourceInput`. Foreclosed: a file kind against a non-existent endpoint; file resources are new intake when the portal exposes them.
