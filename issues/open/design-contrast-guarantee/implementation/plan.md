# Implementation Brief: design-contrast-guarantee

## Inherited Intent Snapshot

- **Requested change:** Guarantee WCAG AA contrast for every foreground/background pairing the generated layout can render, across all shipped color schemes and section-background variants.
- **Execution outcome sought:** Pending planning synthesis.
- **Why this implementation matters now:** Generated satellite sites shipped effectively invisible text (~1.0–1.5:1); the failure is generator-level and recurs on every future dark-scheme or dark-section site.
- **Constraints and exclusions:** WCAG AA stays the threshold; no per-site palette or design-pool restyling; no dist re-patching; forward-only fix.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Pending `I-ready` after implementation synthesis approval.

## Implementation Scope

To be derived from the approved planning synthesis.

## Non-Goals

Inherited from planning: no palette/pool restyling, no dist patches, no threshold change.

## Deliverables

To be derived from the approved planning synthesis.

## Risks

To be assessed during implementation planning.

## Ordered Execution Structure

To be written during implementation planning.

## Review Addendum

Pending.

## Regression Checklist

- [ ] The two observed failure shapes (dark-mode foreground/background desync; fixed link color on dark section) fail the gate as fixtures.

## Rollout Notes

Forward-only; live networks are not re-processed.

## Done Means

Pending implementation synthesis.

## Addendum Log

- 2026-07-21: Scaffold created at seed import; awaiting planning approval.
