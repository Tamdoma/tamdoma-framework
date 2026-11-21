# Re-record of the finished-site-review recording family

## Question

Q9 Where does the paid re-record of `.claude/hooks/tests/fixtures/finished-site-review/recordings/` go?

### Carries

Signposts 5a; needs row N1.

## Findings

- Model-facing inputs change in #777 (`render-coverage.md` derivation, `finished-site-review.md` Step 4 bullet), #779 (Step 4) and #793 (browser-gate-cost: capture_id/reused) (A,B,D).
- `finished-site-review.test.ts` asserts the recorded `write-batch` and `design-compose-batch` producers in `repairs[]` (D).
- `scripts/capture.ts` `fabricateProducerTree` writes `sources: []` for every page-map row (B F1).
- D withdrew L6 from this chart (rebuttal Q3).

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 9a. The browser-gate-cost chart owns one re-record leaf for this family, blocked by this chart's `page-unit-from-page-map` and `upstream-findings-to-operator` leaves and its own #793 leaf; it carries the `capture.ts` sources fix, the expectation flip in `finished-site-review.test.ts`, and the recorded-run proof of #777's and #779's Done when; under an operator grant (N1). Carried to browser-gate-cost as a handover instruction. Rejected 9b: two paid runs and a grant wait here.

Correction 2026-11-20 (slots/final-check-B.md F6): the fixture in `capture.ts` gives each route its own static page and a slug-matching unit id, so a sources fix alone does not separate the new join from the old slug guess. The re-record leaf seeds two failing routes with different member ids that share one template source and one assembly unit, and requires one repair entry holding both routes.

Correction 2026-11-20 (slots/final-check-2-D.md F2): the two seeded routes fail `render-coverage`, and the assertion reads that run's `failing_checks` entry (one entry whose `items` name both routes, per #777 D2). Review judgments stay one entry each in `repairs.json`, merged at dispatch.

Correction 2026-11-20 (slots/leaf-review-B.md F3): `checkFinding` checks only a nonempty `unit_id`, so the re-record must observe the exact assembly unit id and `path`, plus both routes in one entry; a successful emit alone does not prove ownership.
