# Planning Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/04p-lossy-annotation-summary/`

## User Intent Snapshot

- Requested change: The Lens review connector preserves client-uploaded image assets in the raw pulled payload but omits them from the summary it renders and from the parsed annotation type, so image annotations read as text-only and attachments are silently skipped.
- Outcome sought: An annotation carrying client-uploaded images reads as carrying them, in both the rendered summary and the parsed object.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Whether attached assets become a typed field on the parsed annotation or are surfaced only in the rendered summary.

## Observed Symptom

Annotations carrying client-uploaded images were treated as text-only and reported as not retrievable and requiring manual export from the review UI, while the assets were present in the pulled data and publicly downloadable.

## Expected Behavior

The connector's rendered summary signals for every annotation when client image assets are attached, with at least a count and asset references, and the parsed annotation object exposes those assets as a first-class typed field.

## Scope Of The Leaf

- `integrations/lens/shared.ts` - the parsed annotation type and the summary formatter. Primary edit surface.
- `integrations/lens/commands/pull.ts` - the pull path that already retains the assets in the raw payload.

Sibling boundaries:
- This leaf touches no file any sibling touches. It is the only leaf in either series under `integrations/`.

## Deliverables

1. An attached-asset branch in the summary formatter in `integrations/lens/shared.ts`.
2. A typed, enumerable attached-assets field on the parsed annotation type.
3. The markdown artifact emitted by `integrations/lens/commands/pull.ts` carrying the attached-assets indicator.
4. Verification against at least one real annotation with attachments and one without.

## Recommended Direction

Add an attached-asset branch to the summary formatter and promote attached assets to a typed first-class field on the parsed annotation, additively, keeping the raw target intact.

## Detailed Checklist

### W1 - Expose assets on the parsed type
- [ ] Read the raw pulled payload shape and locate where assets already survive.
- [ ] Promote attached assets to a typed first-class field on the parsed annotation.
- [ ] Keep the change additive; the raw target stays intact for existing consumers.

### W2 - Signal in the summary
- [ ] Add an attached-asset branch to the summary formatter emitting at least a count and asset references.
- [ ] Render the same indicator into the markdown artifact.
- [ ] Leave annotations without assets rendering exactly as before.

### Regression and preservation
- [ ] Authentication, the upload path, and the review API are unchanged.
- [ ] No claim that the connector cannot download assets.
- [ ] No previously-missed images placed into any consumer repo.
- [ ] Verified against one real annotation with attachments and one without.
- [ ] `bun run test:lens-connector` passes.

## Acceptance Criteria

Annotations with client-uploaded assets render a clear attached-assets indicator with count and references in the summary and markdown artifact, the parsed object exposes assets as a typed enumerable field, annotations without assets render unchanged with the raw target still available, and verification uses at least one real annotation with attachments and one without.

## Constraints And Exclusions

Does not change authentication or the upload path or the review API, does not assert the connector cannot download assets, excludes placing previously-missed images into any consumer repo, and must be additive so raw-target consumers keep working.

## Grounding Anchors

- `integrations/lens/shared.ts` - the parsed annotation type and summary formatter that drop the assets.
- `integrations/lens/commands/pull.ts` - the pull path where assets survive in the raw payload.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `lossy-annotation-summary` of series `satellite-producer-contracts` from consolidated seed `issues/open/lossy-annotation-summary.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
