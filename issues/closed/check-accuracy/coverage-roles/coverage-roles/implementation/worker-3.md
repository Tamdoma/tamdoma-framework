# Worker 3 — fixture composition maps + runner wiring (plan U3)

Commit: `1c7e84acc` on detached HEAD (parent `6515c91ef`).

## What changed

### Runner — `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`

1. `ExpectedFixture.unclassified?: number` added next to `skipped_paragraphs`.
2. `runFixtureBody` copies `<fixture>/composition-maps` into `<tmp>/project/composition-maps` when the source dir exists; `compositionMapsPath` is the joined tmp path.
3. `composition_maps_path: compositionMapsPath` written into producer handoff `inputs` and test-verify handoff `inputs`.
4. `expectedMismatch` compares `report.unclassified.length` when `expected.unclassified` is defined; message `expected N unclassified fields, got M`.
5. Nothing else touched.

Maps path is passed unconditionally. Only `halt-missing-src-data` has no `composition-maps/` dir and no `project/`; it halts on `project_path` first, so the extra input never reaches resolution.

### Fixture maps — `kit/fixtures/<fixture>/composition-maps/templates/`

template-composition-v1 shaped, `templateType: "fixture"`, `pages` = data-file stems covered, one section per data entry with `consumer` = `binding.consumer_id` = entry key, `binding.sources: []`, `binding.props: {}`, `binding.shown: []`, `conditional: false`.

| Fixture | Map file | pages |
| --- | --- | --- |
| fail-dropped-paragraph-nonfirst-route | family.json | home, about |
| fail-scalar-drop | home.json | home |
| fail-typed-drop | home.json | home |
| halt-missing-page-map | home.json | home |
| pass-collection-dynamic-no-route-field | drain-cleaning.json | drain-cleaning |
| pass-content-reference | home.json | home |
| pass-data-comments-emphasis | home.json | home |
| pass-nested-shared-final-segment | claim-thank-you.json | claim-thank-you (covers both nested files, same stem) |
| pass-restored | family.json | home, plumbing, nav |
| pass-secondary-archetypes | family.json | 404, form-error, thank-you |
| pass-typed-payloads | home.json | home |

`halt-missing-src-data`: no `project/`, no map added (brief section 4).

Shape assignment per entry (rules from brief section 4):

- `intro`, `story` (comp-section-body, `blocks[].shape: body-prose`) → `body-prose`.
- `hero` (comp-hero) → `hero`.
- home typed payload (`fail-scalar-drop`, `fail-typed-drop`, `pass-typed-payloads`): `prices` → `list-items` (`items[]` present; declared `blocks[].shape: card-grid` is ambiguous across stats/child-listing/service-area-grid, so fields decide); `features` → `body-prose` (`rows[]` not in vocabulary); `specs` → `body-prose` (`rows[][]`); `gallery` → `body-prose` (images without items does not satisfy the images+items rule; `src`/`alt` class as asset by the SectionImage rule regardless of declared role); `stats` → `body-prose` (`count`/`label`, no `stats[]`).
- `pass-secondary-archetypes`: three stems share one map with an empty `contentArea.sections` per the brief's special case; those files carry no `sectionId` entries, their prose classifies through the archetype rule.

Every leaf field in the maps resolves to a vocabulary role or to per-entry copy (rule 4); no invented role names.

## Evidence

```
check fixture-maps: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/coverage-roles/coverage-roles/implementation/check-fixture-maps-1792270423914-655017.log
```

(`akrogon run-check --name fixture-maps -- bun -e 'JSON.parse each map'` — all 11 map files parse, `ok`.)

Coverage assertion run ad hoc (bun -e, no file left behind): for every fixture, every `project/src/data/**/*.json` stem is in some map's `pages`, and every `sections` entry key is a `binding.consumer_id` in a covering map. Result: all 12 fixture dirs `ok`, no unbound entry, no uncovered stem.

Syntax: `Bun.Transpiler({loader:"ts"}).transformSync(verify-fixtures.ts)` → ok (6580 bytes).

## Expected red, not fixable here

- `report.unclassified` does not exist on HEAD (`scripts/lib/types.ts:39-40` has `skipped_files`/`skipped` only). Worker 2 adds `RouteReport.unclassified` / `RenderCoverageReport.unclassified`. Until then `verify-fixtures.ts` does not type-check.
- `tsc` is not installed in this worktree (`bun run hooks:typecheck` → `tsc: command not found`, exit 127), so no type-check could be recorded even as a red. Installing dependencies was out of scope.
- `verify-fixtures.ts` was not executed, per brief section 7; A runs it after worker 2 lands.
- `collect-all.test.ts` reviewed, not edited. It spawns the runner against a temp fixture root with (1) `seeded-halt` whose `project/` is empty and `expected.json` says pass, (2) `seeded-malformed` with broken JSON. Both paths produce a failing result and stay named in output, so the `composition_maps_path` wiring does not touch that test's interface.

## Risk noted for A's run

`pass-data-comments-emphasis/project/src/data/pages/home.json` has a root `cta` object (`{ "content": "This nested content string is never rendered on the page." }`) with no `sectionId`, so it is not a section entry and no map can bind it. Under D1 it only lands as copy if worker 2's walk treats root `content`-keyed records as copy, otherwise it reports `cta.content` as unclassified and this fixture turns red without `expected.json` support (brief forbids adding `unclassified` there). Flagging, not fixing: the classification call belongs to worker 2 / plan D1.

## Report lines

Changed files and reasons: `verify-fixtures.ts` (copy `composition-maps/` into tmp project, put `composition_maps_path` in both handoffs, add `ExpectedFixture.unclassified` + `report.unclassified.length` compare) and 11 new `kit/fixtures/*/composition-maps/templates/*.json` maps binding each data file's entries to consumers/roles.
Tests run: `check fixture-maps: 0` (all 11 maps parse via `akrogon run-check --name fixture-maps`); ad hoc stem/entry binding assertion over all 12 fixture dirs → all ok; `Bun.Transpiler` TS syntax check on `verify-fixtures.ts` → ok. Typecheck unavailable: `tsc` not installed (exit 127).
Known limitations: `verify-fixtures.ts` cannot type-check until worker 2 adds `RenderCoverageReport.unclassified` on HEAD; maps carry empty `binding.props`/`shown` so criterion 4's noncanonical shown props are not exercised by fixtures; `pass-data-comments-emphasis` root `cta.content` may report unclassified depending on worker 2's root-record rule.
Unverified criteria: acceptance 4 (end-to-end `verify-fixtures.ts` green) — needs worker 2's `runCoverage`/`extractDataFiles` signature and `unclassified` projection, so it was not run per brief section 7; A runs that proof.
