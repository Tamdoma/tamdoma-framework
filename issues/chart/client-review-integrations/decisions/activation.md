# When does the integration flip to active, and who supplies the live inputs?

## Question
`status: planned` at land with fixture tests, and a final leaf flips to `active` after `doctor` round-trips against the deployed portal. The deployed base URL and the issued API keys in the framework's gitignored `.env` are operator-supplied. Is that the shape, and is the deployed portal with issued keys available now?

### Carries
- Contract: `status` enum active/planned/disabled (`integrations/_internal/config.ts:146`); the secret-env index collects env names from active integrations.
- Standing rule: a human-only prerequisite is named and completed before the leaf that needs it opens.

## Findings
See ../slots/map-merged.md F5.
- (both) `planned` until doctor round-trips, then `active`. (A) The base URL and keys are physical operator inputs; nothing in the repo names a deployed portal URL.

## Resolution
Operator 2026-09-12: "4a". Land `status: planned` with fixture tests; a final leaf flips to `active` after `doctor` passes against the deployed portal. Deployed base URL is known: `https://portal-api.tamdoma.ai` answers `GET /v1/schema` with apiVersion v1 (probed 2026-09-12). The two issued API keys in the framework `.env` are the operator-supplied human prerequisite, completed before the activation leaf opens. Foreclosed: requiring active in the first leaf.
