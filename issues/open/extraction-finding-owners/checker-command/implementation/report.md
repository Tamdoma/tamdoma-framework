---
phase: implement
status: complete
pass: implement
slug: checker-command
repo: framework
plan_sha: c50b1290aa4eea9114e63e1579143836d73242c5
worker_outcome: passed
wave: serial-solo
---
# Implementation Report: checker-command

## Unit summary

- Serial-solo slot A; plan executed directly (single unit U1).

## What was delivered

- `check-extracted-entries.js`: each manifest unit's composition resolves
  from its `context_paths` row (first `.json` entry that exists and parses
  to an object holding `sections` or `contentArea.sections`); the
  `--composition` file-or-dir applies only to a row without the key.
  Batch logs resolve per unit from `unit-outcomes.json` beside the
  manifest (union of `evidence.log_path` via `resolveRepoPathField`);
  `--log` stays an override. A unit with no outcome record and no `--log`
  reports `missing-unit` `log:no-outcome-record`. `--landing-census` +
  `--offer-slug` supply writer units, routes and the secondary list via
  the shared `loadCensus`, replacing `--writer-manifest`/`--secondary` on
  offer runs.
- `coverage.md`: frontmatter declares `writer_content_path`,
  `component_map`, `composition_maps_path`, `landing_copy_path`, `ia_path`
  (the last two blueprint-variant-scoped); Step 4 states the exact website
  and offer command forms binding only those inputs/handoff fields.
- `verify-check-extracted-entries-fixtures.ts`: resolves `writer_manifest`
  per fixture, supports `landing_census`/`offer_slug`/`outcomes`/`log`/
  `asset_root` fields, substitutes `@root` in copied manifest.yaml and
  unit-outcomes.json, and passes `--composition`/`--log`/`--writer-manifest`
  only when the input exists.
- New fixtures: `mixed-cohort` (custom homepage + template family in one
  manifest, logs from outcomes) and `offer-census` (offer run through the
  census path); each carries a passing run and a named-failure run.

## Tests run

- `bun run test:check-extracted-entries` — all fixtures PASS
  (evidence: `implementation/check-checker-command-final-1795247330709-1604975.log`,
  exit 0; `implementation/check-checker-command-proof3-1795247317173-1595597.log`, exit 0)
- `akrogon verify` — green at `89669c7ab`
- Red proof on the pre-fix tree: `implementation/check-checker-command-red-final-1795247129503-1565887.log`
  — `mixed-cohort` halted `missing --composition`, `offer-census` halted
  `missing --writer-manifest` (exit 1)

## Files changed

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md`
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`
- `.claude/skills/dev-build-astro/test/check-extracted-entries/mixed-cohort/**`
- `.claude/skills/dev-build-astro/test/check-extracted-entries/offer-census/**`

## Decisions made

- D1–D7 as written in plan.md; no plan deviations. The
  `context_paths`-shapes-composition check scans `.json` entries in order
  and picks the first that exists and parses to a `sections`/`contentArea`
  object — matching prep's published shapes without name heuristics.

## Known limitations

- `--landing-census` and `--writer-manifest` are mutually exclusive;
  combining them halts `INVALID_INPUT`.
- A `context_paths` `.json` entry that is syntactically valid but not a
  composition is skipped rather than halted (mirrors the
  composition-shape contract, not a path-name heuristic).

## check.fix — 2026-11-21 (F2)

Review B handed F2: the fixtures did not exercise the documented
invocation — the map entries carried a `components/` prefix that only
resolved under a substituted root, and the website run never passed
`--secondary`. Repaired in `28e9fc061c`:

- Runner gains per-run `component_root` (same override shape as
  `asset_root`), so each fixture run binds the documented
  `--component-root` for its own output tree.
- `mixed-cohort`: stubs moved to `output/src/components/` and
  `output-missing-media/src/components/`; map entries are now
  `comp-section-*.astro`; each run binds
  `<data>/src/components`; fixture declares `_secondary-units.txt`
  (empty list, comment only) so the website run passes `--secondary`
  exactly as Step 4 states.
- `offer-census`: map entry is `landing-hero.astro` resolving under
  `<data>/src/offers/offer-a/components` per run.

Proof after repair: `bun run test:check-extracted-entries` all fixtures
PASS (`implementation/check-checker-command-f2-suite-1795248256893-2130826.log`,
exit 0); `akrogon verify` green at `28e9fc061c`.

## check.fix — 2026-11-21 (merge blocker F1)

B's merge verify turned red on `input-manifest-vocabulary > live
subroutine manifests carry no unlisted required-vs-optional conflicts`:
the finalize manifests require `component_map` and `offer_slug` while the
parent declares both optional. Repaired in `4645c3612a`:

- `offer_slug` elevated to a skill-level `variants.required` for
  `advertising-landing-page`/`landing-pages/advertising-landing-page` —
  bound at admission for offer builds, so the declaration is honest.
  Side benefit: it cleared the two catalogued prep `offer_slug`
  conflicts, now removed as stale.
- `component_map` catalogued in `KNOWN_REQUIRED_OPTIONAL_CONFLICTS`
  (`finalize/completion-check`, `finalize/coverage`): mockup-analysis
  produces it inside the build, so the parent cannot require it at
  admission — same debt class as the 13 existing entries.

Proof: narrow vocab test PASS
(`check-checker-command-vocab2-1795269462849-716226.log`), full
validate-handoff-schema suite 299/299
(`check-checker-command-vocab-full-1795269470002-717662.log`), handoff
resolver 139/139 (`check-checker-command-handoff-1795269496683-732563.log`),
planned checker suite all PASS
(`check-checker-command-suite-final-1795269513288-746194.log`);
`akrogon verify` green at `4645c3612a`.

## check.fix — 2026-11-21 (merge blocker F5)

B's second merge verify turned red on
`producer-consumer-bindings.test.ts` `live: the four skills carry no
variant keyed on subroutines or target`: a fixed-count assertion
expected exactly one `dev-build-astro` variant, but the F1 repair's
landing-blueprint `offer_slug` variant is a valid second. Repaired in
`8d86482f6`: the guard now requires every dev-build-astro variant to
key on `blueprint` and requires the website variant (a `when.blueprint`
list containing `local-business-website`) to survive, dropping the
fixed total — dead-key guard and website coverage preserved.

Proof: targeted test PASS on the rejected head's reproducing command
(`check-checker-command-f5-1795279436502-1456381.log`), full file 26/26
(`check-checker-command-f5-full-1795279439297-1457782.log`); `akrogon
verify` green at `8d86482f6`.

### Merge failure reproduction verified by slot B

- Original command: `akrogon verify --attempt d9886258-0952-415a-85ba-b2f2247d8abb` ran `bun run framework:verify` and exited 1 on `35a4fd0d442ec00b3dfa86194371291f449172d2`, based on `f83fcb082f423a647198da6584b41e1e3463d829`. The vocabulary check reported four unlisted finalize conflicts for `component_map` and `offer_slug` in the completion and coverage subroutines. `implementation/check-verify-1795269329634-243983.log`.
- Slot B reran `bun test --timeout=30000 --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'live subroutine manifests carry no unlisted required-vs-optional conflicts'`. It reproduced all four failures on the rejected head (exit 1) and passed on `4645c3612a13abbf51fccb9dea6740b954756122` with the same base (exit 0). `implementation/check-checker-command-merge-f1-rejected-head-1795269653928-892971.log` and `implementation/check-checker-command-merge-f1-repaired-head-1795269653701-895207.log`.

### F5 merge failure reproduction verified by slot B

- `akrogon verify --attempt 015652ef-676e-4483-aca3-a775010479e9` ran `bun run framework:verify` and exited 1 on `c09695a0f496cd044b4cac341071a7f610466e5a`, based on `6c41df5204dd4388ce05b8d054e482157a3a467c`. The producer/consumer binding test reported `Expected: 1 / Received: 2` for the blueprint variant count. `implementation/check-verify-1795279335140-1014345.log`.
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/producer-consumer-bindings.test.ts --test-name-pattern 'live: the four skills carry no variant keyed on subroutines or target'` reproduced the count failure on the rejected head (exit 1) and passed on `8d86482f6e1d6105cd7ec58ff422f9471dff202d` with the same base (exit 0). `implementation/check-checker-command-merge-blueprint-variant-count-1795279389915-1440529.log` and `implementation/check-checker-command-review-f5-repaired-head-1795279546060-1575862.log`.
