# Design: operator-photos

## Binding decisions, verbatim

### v2 photos (framework chart renderer-nav-chrome, operator 2026-09-28)
- Earlier note: "The photos will be created manually for now."
- QY: "2 - We need the gate part for the operator so that it asks the operator to input the photos for all websites in the satellite network at once. Some kind of a folder structure that the agent can create during that particular phase. This is optional of course. Just creates a small kind of warning that using images would be the best because the layouts will look different and better. But if there are no photos then the layouts might look a bit more stale, although they shouldn't with better models like Opus 5.5 (you)"
- QZ: "3 - This should be completely random. We don't want any patterns. Some images should be hero backgrounds, some should be normal pictures, some should be normal background pictures, etc. This should be completely randomized and up to the agent to deise them and to create them the best as possible and put them and integrate them into the design."

### Excluded decisions
- Header, nav and chrome copy belong to `site-nav` and `chrome-copy`.

## Merge notes
- (both) Photos are renderer inputs under `06-images`, which the build record and deployed snapshot already cover. Hand edits to dist are wiped on render (`site-dist.ts:385`).
- (both) Empty means no photo, never a placeholder.
- (B) Text over photos sits on an opaque token surface, because a translucent scrim cannot be measured by the current contrast check.
- "Completely random" is met by agent judgment with the network's used placements in view, not by a random number, so the result avoids patterns rather than landing on one by chance.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: criterion 9 runs the real phase, renderer and audit. The operator reply and placement lane are canned because they are human and agent.
- Negative and edge cases: criteria 1, 5 and 9.
- End to end: criterion 9's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` and runbook: the photo step.
- Photo step skill or subroutine, placement agent instructions, `photos.json` schema.
- `dev-render-satellite`: photo placements, target catalog, preview preparation, asset copy, new frozen version.
- `_shared/libraries/satellite-review-records.ts` and `test-audit-satellite-network/scripts/verify-rendered-review.ts`: photo finding type (B).
- `design-bootstrap-image-slots`: SVG-only model for v2, staleness check.
- `test-audit-satellite-network/scripts/audit-core.ts` shared-hash check, `checkImageSlotsAndExif` (C) and `rendered-satellite-review.md` placement mix and contrast.

Dependencies: none.

Scope: newly planned networks and existing networks explicitly upgraded to a photo-capable renderer (B).
