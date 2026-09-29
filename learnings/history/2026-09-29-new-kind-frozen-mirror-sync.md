# Adding a page kind requires syncing frozen renderer mirrors and re-recording all expectations

## Case

contact-page implement (2026-09-29). Admitting `thank_you` through live schemas and
mappings was not enough: every shipped frozen renderer (1.0.0-1.1.0) halted
`IMAGE_BOOTSTRAP_TAXONOMY_DRIFT [thank_you]` when the shared fixture network
grew thank-you pages, because image bootstrap inside the bundle validates page
kinds against its mirrored `page-kind-slot-rules.json`. Separately the audit's
lighthouse sample floor (`sample_size < pageKindCount` halts
`LIGHTHOUSE_SAMPLE_TOO_SMALL`) forced a fixture config bump, which reseeded
every draw and changed all recorded dist/tokens hashes.

## Evidence

- `bun test ./dev-render-satellite/test/`: 11 fail, all `SCHEMA_INVALID` /
  `IMAGE_BOOTSTRAP_TAXONOMY_DRIFT [thank_you]` before the mirror sync; 32 pass
  after.
- `bun run test:renderer-expectations`: old-version hashes reproduce only after
  re-record against the reseeded fixtures; `tokens_sha256` drift proves the
  inputs (personas) changed, not bundle logic.
- Frozen `render.js` untouched in every old version; only mirrored data enums
  extended additively, so old inputs still render old outputs.

## Learning

A new page kind is a four-surface change: live kind lists, frozen data mirrors
in every shipped `renderers/<v>/assets/` plus resealed `closure.json`,
re-recorded `renderer-expectations/<v>.json` for every version, and the
lighthouse sample floor when the kind count grows. Budget a parity-sweep unit
for it; a kinds-only brief will strand every renderer and fixture suite red.
