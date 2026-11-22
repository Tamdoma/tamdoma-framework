# Report: finding-producer

## Result

`check-extracted-entries.js` now names each finding's producer by the
artifact that is wrong, replacing the fixed `dev-extract-batch` stamp.

## Changes

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
  (commit `bcf68da33`): `producerOf` with `COMPOSITION_RULES`
  (`binding-missing`, `binding-invalid`, `n1-unresolved`) →
  `design-create-compositions` and `COMPONENT_RULES` (`props-unavailable`) →
  `dev-build-astro`, default `dev-extract-batch`; `report` gained an
  optional 5th arg defaulting to `producerOf(kind)`; the
  `checkSecondaryUnit` callback pins `PRODUCER` (secondary data is the
  extractor's contract); the value-binding `props-misfit` pass stamps
  `design-create-compositions` when `shown.includes(target) &&
  !hasProp(target)`; header comment updated. `props-misfit` deliberately
  sits in no rule set — its producer is decided per call site from the
  artifact the misfit blames.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/producer-routing/`
  (commit `675e8fed6d`, new): 9 blocking findings + 1 evidence line over 4
  units covering every producer arm.
- `fail-n1-ambiguous/fixture.json`, `fail-missing-unit/fixture.json`
  (commit `675e8fed6d`): producer column asserted in `expectIncludes`.

## Branch

- Base `AKROGON_BASE`: `afcdff6a9e` (rebased onto `origin/main`; earlier
  planning base `05b4d7a1b2` moved +4 commits, recorded here).
- Head: `bcf68da33` (test `675e8fed6d` → product `bcf68da33`).

## Commands run

- `bun run test:check-extracted-entries` (criterion-1 proof).
  - Red on unmodified head (planned): `producer-routing` missing
    `props-misfit badge design-create-compositions` and the other
    composition/component needles — all 9 lines stamped
    `dev-extract-batch`; `fail-n1-ambiguous` missing both
    `design-create-compositions` needles.
    Log: `check-producer-routing-red2-1795230701485-1557655.log`
    (exit 1, 2 cases failed).
  - Red under discarded temp edit stamping every finding
    `design-create-compositions` (planned condition check): every
    `dev-extract-batch` needle missing — `count`, `content`, `meta.title`,
    `unbound-unit` evidence, `missing-unit`; `fail-n1-ambiguous` passed
    vacuously under that stamp, so n1 binds the unmodified-head red only.
    Log: `check-producer-routing-temp-edit-red2-1795230694086-1556187.log`
    (exit 1).
  - Green on committed head `bcf68da33`: all fixtures pass.
    Log: `check-producer-routing-green-1795230775500-1630219.log` (exit 0).
- `akrogon verify` on `bcf68da33`: `verify leaf
  bcf68da33ce9adb7d23531fa14daff43a344764b: green`.

## Done-criteria

1. Fixtures varying the defective artifact while the kind stays
   `props-misfit` name the right producer (`count`/`content`/`meta.title`
   → `dev-extract-batch`, `badge` shown-not-in-Props →
   `design-create-compositions`); unreadable Props and missing variant
   file (`props-unavailable`) → `dev-build-astro`; `binding-invalid` →
   `design-create-compositions`; all non-extract cases failed on main.
   Proof: `check-producer-routing-red2` (failing on main),
   `check-producer-routing-green` (green on head).

## Known limitations

- The `props-misfit` findings dropped from the first `checkBinding` call
  keep no producer judgment by design (unchanged behavior): the
  composition's bound-props membership is re-judged on the value-binding
  pass where shown-membership is known.
- Buffalo's lock mapped `props-misfit` to `dev-build-astro`; the brief's
  per-artifact rule (`dev-extract-batch` for extracted-value and
  secondary-data misfits) won — noted for review as plan D5.

## Wall time

No slow or live run; every command sized seconds.

## check.fix 2026-11-21 — B's F1 (unreadable Props form case)

- Repair: commit `7923b05b5` adds `comp-extends` (`interface Props extends
  Base {}`, readable parse with unreadable Props) to `producer-routing`,
  asserting `plumbing promo-d props-unavailable comp-extends:unreadable
  dev-build-astro`; `expectCount` 9 → 10. Prior head `bcf68da33`, new head
  `7923b05b5`; base `afcdff6a9e` unchanged (refresh: already up to date).
- Proof: `check-extends-form-deliberate-break-…1870346.log` — red
  (`missing … promo props-unavailable comp-unreadable:unreadable
  dev-build-astro`, the `comp-extends` line stamped `dev-extract-batch`
  under the break, all other lines correct); rerun
  `check-extends-form-green-…1874254.log` exit 0 on `7923b05b5`.
- `akrogon verify` on `7923b05b5`: `verify leaf
  7923b05b5df2fb9c3d9e21870640ae26340b5e49: green`.
- plan.md `## Implementation notes` records the added case and corrects
  the suite-placement line (suite runs under `framework:verify:core`/
  `rest-b`, not `checks.cheap`).
