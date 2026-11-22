# Plan: checker-command

State one exact checker command in `finalize/coverage.md` whose every flag
binds a declared input or named handoff field, and adapt
`check-extracted-entries.js` so that command covers a manifest mixing custom
and template units with several batch logs, and an offer run whose census is
the landing deliverable folder with no writer manifest.

## Decisions

- D1. Composition resolves from the manifest row (design `checker-command`
  pick, final-check-D K4): a non-secondary unit's composition is the first
  `.json` entry in its `context_paths` that exists and parses to an object
  holding `sections` or `contentArea.sections` (production names
  `custom/<unit_id>.json` or `templates/<family>.json`; `meta-lookup.json` is
  a route-keyed map and never matches). When the row carries the
  `context_paths` key at all, no composition entry halts
  `INVALID_INPUT <unit>: context_paths names no composition`. Only when the
  key is absent does the `--composition` file-or-dir apply, keeping every
  existing fixture whose manifest lacks `context_paths` unchanged.
- D2. Batch logs resolve from `unit-outcomes.json` beside `--manifest`
  (the "existing record" of design LR4; `_content-batch-assignments.yaml`
  carries `unit_ids` only, no log path — recorded evidence at
  `git show 61909e327:website/unit-outcomes.json`, requests
  `development-data-extraction`). For each manifest unit the checker collects
  `evidence.log_path` across `requests[*].units[<unit>]`, resolves each path
  through `_shared/libraries/repo-paths/index.ts` `resolveRepoPathField`
  (existing-absolute, `.spec` root, else repo join — the same convention the
  outcome writer uses) and marks the unit logged when it appears in any
  resolved log's frontmatter `units[]`. A unit with no outcome record and no
  `--log` reports `missing-unit <unit> log:no-outcome-record`. `--log` stays
  as an explicit override so `--coverage-log` repairs and fixtures without
  outcome files keep working; a malformed resolved log keeps the existing
  `INVALID_INPUT` halt.
- D3. `--landing-census <dir>` + `--offer-slug <slug>` replace
  `--writer-manifest` and `--secondary` on offer runs (design B LR2:
  landing prep never writes a writer manifest). The checker calls the
  exported `loadCensus` from `_shared/scripts/family-membership.ts` — the
  same reader `prep/compute-content-batch-assignments` binds — which returns
  writer units (`landing-page`, `disclaimer`, `privacy-policy`; `path`
  relative to the census dir, offer routes via `offerRoutes`) plus the
  secondary id list (the census legal pages). `LandingCensusError`/census
  route errors map to `INVALID_INPUT`. The census form requires
  `--offer-slug` and is mutually exclusive with `--writer-manifest`.
- D4. `--writer-manifest`, `--composition`, `--log`, `--secondary` become
  optional (each is a fallback: manifest for non-offer runs, composition and
  log for units with no context/outcomes record, secondary for non-offer
  runs). Required stays `data`, `writer`, `component-map`, `manifest`, plus
  exactly one of `--writer-manifest` or `--landing-census`. Header comment
  documents the new flag set.
- D5. `coverage.md` frontmatter gains the declared inputs the command binds:
  `writer_content_path`, `component_map`, `composition_maps_path`,
  `landing_copy_path`, `ia_path` (optional) beside `manifest_path`,
  `output_path`, `offer_slug`, `team_data_path`. Step 4 gains the exact
  command, website form and offer form, with `--asset-root <output_path>`
  (a published `/media/x` resolves to `<output_path>/public/media/x`) and
  `--component-root <output_path>/src/components` on websites and
  `<output_path>/src/offers/<offer_slug>/components` on offers. `--secondary`
  binds the planner `secondary_pages.pages` unit-ID file (the compositions
  `_secondary-units.txt`, already stated in text); `--data` binds
  `<output_path>` (manifest `units[].path` resolves under it). No `--log`,
  `--composition` or `--writer-manifest` appears: the first two resolve
  inside the checker from records (D1/D2) and the third is offer-only.
- D6. Fixture runner `verify-check-extracted-entries-fixtures.ts` gains:
  optional `run.log` (absent → no `--log`; `unit-outcomes.json` beside the
  copied manifest supplies logs), fixture fields `landing_census` +
  `offer_slug` (present → census flags, no `--writer-manifest`), `writer`
  and `writer_manifest` optional (no `--writer-manifest` when unset and no
  default file), `--composition` passed only when declared or
  `composition.json` exists, and `@root` token substitution inside
  `unit-outcomes.json` so fixture log paths resolve under the temp copy.
- D7. New fixtures: `mixed-cohort` (manifest with `context_paths`: custom
  `homepage` + two `services-*` template members + unlogged third member;
  `unit-outcomes.json` two requests → `logs/log-b1.md`, `logs/log-b2.md`;
  `/media/` present and missing cases) and `offer-census` (`landing_copy/`
  deliverable folder with `prep/section-sequence.md`, census flags, no
  writer manifest; `{meta, content}` secondary data).

## Read first

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` —
  required flags + `main()` input handling (:802-820), the `--log` gate
  (:851-864), per-unit composition path (:921-927), `checkSecondaryUnit`
  (:760-800), usage comment (:1-76).
- `.claude/skills/_shared/scripts/family-membership.ts` — `loadCensus`
  (:243-262, census → WriterUnit[] + secondary ids), `CENSUS_ROUTE_SEGMENT`
  (:237-241).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — store shape
  (`requests[*].units[*].evidence.log_path`, :538-555) and `outcomesPath`
  (:161).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` —
  `resolveRepoPathField` (:178) for outcome `log_path` and `context_paths`.
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — Step 4
  (:61-79), frontmatter inputs (:5-24), validation checklist.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`
  — `context_paths` contract (:224-258), offer manifest location (:107),
  census command (:113-130).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:102`
  — `_secondary-units.txt` producer.
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`
  — runner contract (fields, expectStatus/Includes/Count/Evidence).
- `test/check-extracted-entries/pass-composition-dir/` — canonical small
  composition-dir fixture the mixed fixture derives from;
  `landing-full/` — census-shaped writer markdown and secondary data.
- Buffalo reference (read only): `git -C '<Buffalo repo>' show
  61909e327:.claude/skills/dev-build-astro/subroutines/finalize/coverage.md`
  (the lock's exact-command block) and `61909e327:website/unit-outcomes.json`
  (real outcome record shape).

## Interfaces needed

- `loadCensus` (already exported, family-membership.ts) + `LandingCensusError`
  type from `_shared/libraries/landing-census`.
- `resolveRepoPathField` (already exported, repo-paths/index.ts).
- `parseLogFacts` (already imported).
- No new shared files; all changes inside the checker, the fixture runner,
  fixtures and coverage.md.

## Checklist — one unit, serial-solo

Every wave holds one unit (one product file drives the doc line, and the
runner and fixtures serve only this leaf), so A implements the plan itself.

### Unit U1 (wave 1): per-row resolution + census input + command

Owns:

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`
- `.claude/skills/dev-build-astro/test/check-extracted-entries/mixed-cohort/` (new)
- `.claude/skills/dev-build-astro/test/check-extracted-entries/offer-census/` (new)
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md`

Changes:

1. Checker: D1 composition resolution, D2 outcome-log resolution, D3 census
   input, D4 optionals, usage comment.
2. Runner: D6 mechanics (existing file — `Test-Change` trailer on the test
   commit).
3. Fixtures D7.
4. coverage.md: D5 inputs + command block.

## Docs affected

- `coverage.md` — the deliverable surface (inputs, command, checklist line
  for the member set unchanged).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — header
  comment states the new input contract (in U1).
- No other agent or human doc changes: `compute-content-batch-assignments.md`
  already writes `context_paths`, `_secondary-units.txt`, census flags and
  `unit-outcomes.json`; `dev-extract-batch` needs no new read.

## Verification — done-criterion 1

Proof command: `bun run test:check-extracted-entries` (the runner the brief
names; real CLI invocation per fixture run, seconds; rerun on any edit to
the checker, its imports, or these fixtures). It runs every fixture
including `mixed-cohort` and `offer-census`; on main both new cases go red —
`mixed-cohort` halts `INVALID_INPUT missing --composition` and
`offer-census` halts `INVALID_INPUT missing --writer-manifest`, which is
the worker's invented-input failure the criterion names.

| Criterion part | Observation (fixture line) | Product failure it catches |
| --- | --- | --- |
| every manifest unit checks | `mixed-cohort` `data` run exits 0 with 4 units across one custom + two template members | a unit skipped or resolved to the wrong composition (single-composition reuse, `<unit_id>.json` lookup under a dir) |
| batch logs from the record | the run's 0 `missing-unit` findings while logs live only in `unit-outcomes.json` under two requests | a worker passed one invented `--log` or the checker demanded a log it cannot know |
| correct data per unit | `data-missing-media` run exits 1 with exactly one `unresolved-ref` on the template member's missing `/media/` value | wrong-unit data join or a media root that swallows missing files |
| present media resolves | `data` run passes with `/media/heater.png` present under the fixture asset root | `/media/x` → `/public/media/x` binding broken |
| offer census, no writer manifest | `offer-census` run exits 0: `landing-page` checked against `custom/landing-page.json`, `disclaimer` + `privacy-policy` checked as `{meta, content}` secondaries, `prep/section-sequence.md` consumed | census mode invented, wrong route map, secondaries forced through compositions or a writer manifest demanded |

### Conditions a decision can break (each got a case)

- D1: each unit must resolve *its own* row entry — the mixed fixture puts a
  custom entry and a template entry in different `context_paths`; a global
  composition leaves `services-plumbing`/`services-electrical` either
  missing (`<unit_id>.json` halt) or checked against the wrong family
  (findings on a clean run). The pass assertion is the case.
- D1: `meta-lookup.json` in `context_paths` must not be picked as the
  composition — both mixed rows carry it; a parse-shape match (not a
  basename guess) is the decision's mechanism.
- D1: a row with the `context_paths` key but no composition entry must not
  fall through to `--composition` — `services-electrical` carries
  `context_paths: [meta-lookup]` only; any template-file reuse fails the
  clean run with findings or the wrong-section halt. Traced: the
  `context_paths`-present branch halts with no fallback.
- D2: a unit must prove its own log — `services-sanitation` has no outcome
  record, so its `missing-unit log:no-outcome-record` line on the
  `data-missing-media`/`data-missing-log` run is the case (also bounds
  D2's union over two logs: the other three units emit no missing-unit).
- D2: `log_path` resolution must honor the repo-rooted `.spec` convention —
  production `evidence.log_path` is root-relative (`/.spec/...`); the
  runner's `@root` token writes absolute fixture paths, and absolute
  existing paths are the first arm of `resolveRepoPathField`, so the
  fixture exercises the resolver's main arm. Traced: the repo-root arm is
  unchanged shared code already covering production paths.
- D3: census units must carry writer `path` (markdown), `route` (join set)
  and secondary classification — `offer-census` exercises all three: a
  cross-page link href inside `privacy-policy.md` resolves through the
  census route map (`/offer-a/privacy` / `/offer-a/disclaimer` normalized),
  and the two legal units run `checkSecondaryUnit` (proven by the
  `data-bad-secondary` run failing `props-misfit content` only on
  `disclaimer`).
- D3: census mode must reject a missing `--offer-slug` or a
  `--writer-manifest` co-pass — traced: arg validation halts
  `INVALID_INPUT` before any file read; a case adds nothing the mode's
  own construction can't express (parseArgs has no unknown-flag verdict).
- D4: fixtures without `context_paths`/outcome records keep the old flags —
  every existing fixture's manifest lacks `context_paths`, every run
  passes `--log`; the whole suite staying green is the case.
- D5: the stated command must contain no invented input — proven
  functionally: the runner passes exactly the flags coverage.md states
  (`--secondary` bound to `_secondary-units.txt` inside the fixture; no
  `--log`/`--composition`/`--writer-manifest` on the command) and the
  runs pass. Wording of the command text itself is read by review B.
- D6: `@root` substitution must not rewrite production-shaped values —
  traced: substitution only fires inside `unit-outcomes.json` content,
  which holds no `@root` otherwise.
- Red evidence on unmodified head (run-check `checker-command-red-final`,
  exit 1, log `implementation/check-checker-command-red-final-1795247129503-1565887.log`):
  `mixed-cohort output (outcomes): stderr must be empty (no HALT): HALT:
  INVALID_INPUT: missing --composition`; `offer-census output (outcomes):
  HALT: INVALID_INPUT: missing --writer-manifest`; every pre-existing
  fixture [PASS].
- The all-green fixture run after implementation is the criterion's proof;
  `framework:verify:rest-b` already runs this suite under
  `merge_checks.verify` (`package.json:188`), so the plan adds no
  merge_checks.

## Open questions answered

- "How the command takes every batch log of the extraction run" → D2:
  `unit-outcomes.json` beside the manifest (rejected the
  `_content-batch-assignments.yaml` candidate: it holds `unit_ids` only, no
  log path).
- Batch log "from an existing record" (D LR4) → D2's outcome evidence.
- Offer `--secondary` source → none needed: `loadCensus` supplies the legal
  page list (D3).

## Implementation notes

- 2026-11-21: Bind the checker inputs in `finalize/completion-check.md`, the finalize route's receiving manifest, to satisfy the brief's observable outcome that the worker can run the command without inventing inputs (F1).
