# Split

## Question

Q1. How does the chart's work split into leaves?

- (a) One leaf: template container selection, generator, conversion pack, adapter unpack and route threading. Reason: one review. Cost: two independent outcomes wait on each other, and the template fix (every role on sections-form template pages) idles behind the listing work.
- (b) One issue, two parallel leaves: `template-section-source` (both template paths in `build-seed.ts` read the section container by fill-local's rule) and `child-listing-round-trip` (block map, pack, unpack). Reason: each outcome can be checked alone, and the files do not depend on each other. Cost: the grouped listing on a template page is proven end to end only after both land.

### Carries

- SKILL.md Drain split rule: only an actual dependency orders work.
- slots/merged/map.md P2 and the forks role-scope and groups-encoding.

## Findings

- `template-section-source` changes `dev-build-emdash/scripts/build-seed.ts` template loops only. `child-listing-round-trip` proves its round trip on custom pages (which already unwrap `sections`, `build-seed.ts:420`) and offer collections, so it does not need the other leaf.
- Dissent: none (no consultant exchange. The map batch named both causes as independent).

## Taken

A's pick under Full autopilot, 2026-12-14, not operator words: (b), decided by the Drain split rule and the standing value speed. Rejected: (a) orders independent work by presentation.
