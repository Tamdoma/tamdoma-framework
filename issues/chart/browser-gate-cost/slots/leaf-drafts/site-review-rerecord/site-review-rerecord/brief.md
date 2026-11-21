# Brief: site-review-rerecord

## What

Re-record `.claude/hooks/tests/fixtures/finished-site-review/recordings/` with `scripts/capture.ts` at the approved pin: align `capture.ts` `LAUNCH` and the two launcher-provenance assertions in `finished-site-review.test.ts` (`meta.source.model`, `session.argv`, today `claude-sonnet-5-5`) with it, and keep the `TEST_VERIFY_PIN` child-tier assertion (B):

- `unacceptable` cold, carrying the repair-loop-closure cases (issues/chart/repair-loop-closure/forks/rerecord-placement.md Taken and corrections): `capture.ts` `fabricateProducerTree` writes real page-map `sources`; two failing routes with different member ids share one template source and one assembly unit; both fail render-coverage in one `failing_checks` entry naming both routes; the exact assembly unit id and `path` are observed; upstream compose and writer findings go to the operator with the repair lane.
- `acceptable` cold, then a second round in the same `capture.ts` invocation on the same project, capture dir and store after an HTML-only edit to one route, with a dist whose published build identity matches after the edit; each round snapshots to its own recording dir with its own transcript and outputs, and both replay. `capture.ts` `preflight` runs before the cold round only, since its capture in another output dir would point the shared store at a removed dir; replay metadata keeps the original consumer lane for the warm snapshot, whose dir basename differs (`materializeRecordedPaths`) (B).

Consumes: `capture-review-reuse` (manifest `capture_id`, `reused`, `prior_review`, the checklist's carry rules); `page-unit-from-page-map` and `upstream-findings-to-operator` (repair-loop-closure; the page-map join and the operator redirect the `unacceptable` session must show).

## Why

The recordings predate the three leaves above, and a cold recording never exercises the reviewer's carry branch (signpost 5a: one re-record per recording family).

## Done-criteria

1. Carry round: the second `acceptable` recording shows at least one route `reused: true` with `prior_review`, the edited route `reused: false`, no capture read for a reused route, `site-review.json` `capture_id` equal to the manifest's, every manifest route listed with each carried entry equal to its `prior_review`, and the review log's `coverage_basis` `reused=<n>` equal to the manifest's reused count. Proof: replay in `finished-site-review.test.ts`; a live run, because only a real reviewer session shows the model carrying a prior review.
2. The `unacceptable` recording shows one render-coverage `failing_checks` entry whose `items` name both seeded member routes, with the assembly unit id and `path` the fixture manifest gives, both upstream producers' operator dispositions, and no staged compose or writer repair (rerecord-placement corrections; B). Proof: replay.
3. Each round's recording carries launcher provenance at the approved pin and replays green (B). Proof: `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`.
