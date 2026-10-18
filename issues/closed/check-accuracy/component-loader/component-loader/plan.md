# Plan: component-loader

One state- and root-aware component loader serves every check that reads component
Props (#276, shared owner D1). A map entry's `status` decides whether a file is
read at all; a `matched` entry's `astroComponent` resolves under the component
root its caller binds, never the map's folder. Every read failure is a named
`props-unavailable` finding, never a crash.

## Decisions

- D1. Shared loader at `.claude/skills/_shared/libraries/component-loader/index.js`
  (answers the design's open question). `_shared/libraries/<name>/` is the
  established cross-skill home (`meta-slice`, `file-route`, `sanctions-register`);
  both skills already import from it via `../../_shared/`. It replaces today's
  cross-skill require of `design-create-compositions/scripts/lib/candidate-binding.js`
  from `check-extracted-entries.js` — the new import distance is identical but the
  owner is now shared space, so there is no second copy and no second registry
  (system rule 4).
- D2. The loader owns the whole entry read, not just path resolution. It takes
  `componentPropsFor(componentId, mapEntry, componentRoot)`:
  - `status` absent or not `matched` (contract values `inline`, `needs-creation`)
    → `{ props: null }`, no filesystem touch. `null` means "Props unknown",
    matching today's `componentProps = {}` handling (empty map skips
    `props-misfit` membership checks).
  - `status: 'matched'`:
    - `componentRoot` absent → finding `componentId:unreadable`
    - `astroComponent` empty or non-string → finding `componentId:unreadable`
    - resolved path is a directory or missing → finding `componentId:unreadable`
    - file unparseable, or parseable `interface Props` yielding zero props →
      finding `componentId:unreadable` (keeps today's declared-Props rule)
    - otherwise → `{ props }`
  The finding is the same `props-unavailable` rule the CLI already emits; the
  target becomes `componentId:unreadable` — a stable, single token naming the
  entry — replacing `<comp>:<astroComponent>` (existing spine test updated).
- D3. A second export `componentFileFor(componentId, mapEntry, componentRoot)` →
  `{ path } | { finding: 'unreadable' } | null` shares the status/root/resolution
  branch without reading or parsing, for `verify-composition-coverage.js`
  `componentSourceFor` (raw source for the h1 purity check). Same loader, same
  path, per leaf architecture.
- D4. The Props parser (`loadComponentProps`, babel frontmatter
  `interface Props` parse) moves verbatim into the shared loader.
  `candidate-binding.js` re-exports it so its public surface and the
  composition-spine import are unchanged; the two CLIs stop importing the
  parser directly.
- D5. `check-candidate-bindings.js` gains optional flag `--component-root <dir>`.
  The Gate-12-specific behavior lives here per the brief: a `matched` entry with
  no bound root is a `componentId:unreadable` finding, so the flag stays optional
  (a halt would make the finding unreachable). `componentDir =
  path.dirname(componentMapPath)` is deleted — the map folder is never a root.
  `check-extracted-entries.js` gains the same optional `--component-root` flag
  (the extracted-entries sibling leaf wires its caller to pass it; this leaf owns
  the flag and the loader switch).
- D6. `verify-composition-coverage.js` gains optional `--component-root <dir>`,
  defaulting to `<project>/src/components`. `componentSourceFor` calls
  `componentFileFor`; a finding state or null skips the purity source exactly as
  missing-file does today (this script reports violations elsewhere; Props
  findings are the two checks' job).
- D7. Doc: `composition-validator.md` gains optional input `component_root` (the
  built components root; the caller binds `<project>/src/components`, or
  `<project>/src/offers/<slug>/components` when `offer_slug` is bound) and Gate
  12's invocation gains `--component-root <component_root>` with one line stating
  matched entries report `props-unavailable` when it is absent. No other doc
  changes: `check-extracted-entries`'s caller wiring is the sibling leaf's doc
  surface (excluded).
- D8. Fixture hygiene the new state rule requires: every fixture map entry that
  names an `astroComponent` must carry `status: "matched"` (contract-required
  field, currently absent in 21 action-check maps, ~19 extracted-entries fixture
  maps, and the spine `props-unavailable` test's inline map — without it they
  silently stop reading Props). Fixture runners pass the new flag.
- D9. `checks` coverage unchanged: proof is `bun test
  ./.claude/hooks/tests/composition-spine.test.ts` (new describe), the fixture
  runners (`node verify-action-check-fixtures.js`,
  `bun verify-check-extracted-entries-fixtures.ts`), and `akrogon verify`'s
  cheap check. No merge_checks or whole-suite requirement — none is named in the
  brief.

## Read-first

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
  — Gate 12 CLI; entry read at ~`componentDir` join (lines ~270–285)
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — copied
  read at ~lines 505–520; flag parser `parseArgs`
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  — `loadComponentProps` (lines 1169–1204) moves out
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` —
  `componentSourceFor` (lines 322–336) and arg parsing (lines 85–96)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
  — Gate 12 invocation and validator inputs
- `.claude/skills/design-create-components/kit/contracts.md` — entry schema
  (`status`, `astroComponent`; flat vs category-relative forms)
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — the
  two component roots (`src/components`, `src/offers/<slug>/components`)
- `.claude/hooks/tests/composition-spine.test.ts` — stage 5/7 CLI invocations and
  the existing `props-unavailable` case to extend
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`
  and `action-check-fixtures/` — Gate 12/13 CLI fixture runner + 21 maps
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`
  and `.claude/skills/dev-build-astro/test/check-extracted-entries/` — the other
  CLI's fixture runner + ~19 maps
- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-map.json`
  — real producer map; 8 `needs-creation` entries with `astroComponent: ""`

## Interfaces

- `componentPropsFor(componentId: string, mapEntry: unknown, componentRoot: string | undefined)`
  → `{ props: ComponentProps } | { props: null, finding?: { code: 'unreadable' } }`
- `componentFileFor(componentId: string, mapEntry: unknown, componentRoot: string | undefined)`
  → `{ path: string } | { finding: 'unreadable' } | null`
- `loadComponentProps(astroSource)` — moved verbatim; re-exported by
  `candidate-binding.js` (public surface unchanged)
- Finding rule stays `props-unavailable`; target format `componentId:unreadable`
- CLI flag `--component-root <dir>` on `check-candidate-bindings.js`,
  `check-extracted-entries.js`, `verify-composition-coverage.js`

## Waves

### Wave 1 — shared loader + both check callers + doc (one unit)

Paths owned:
- `.claude/skills/_shared/libraries/component-loader/index.js` (new)
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`

Wave 1 is the only wave (serial-solo: one unit → A implements the plan itself).
All other changed files are test/fixture files already committed on the leaf
branch by the plan phase; the implementation touches them only if the new tests
expose a mismatch.

## Done-criteria proofs

| # | Criterion | Test (new/changed) | Command | Expected after implementation |
|---|-----------|--------------------|---------|-------------------------------|
| 1 | Gate 12 runs to verdict on the real producer map; reads no file for unbuilt entries | New test `component-loader real map: needs-creation entries read no file` in `composition-spine.test.ts`: real recorded `_component-map.json` + minimal composition binding `comp-section-content`, `--component-root` bound | `akrogon run-check --name criterion-1 -- bun test ./.claude/hooks/tests/composition-spine.test.ts -t 'needs-creation entries read no file'` | exit 0 inside the test: CLI status 0, stdout empty, stderr empty (no EISDIR/crash) |
| 2 | Inline component with no separate file passes | New test `component-loader: inline entry with no separate file passes (no file read)`: map entry `status: 'inline'`, `astroComponent` pointing at a deliberately nonexistent path, section bound | same command with `-t 'inline entry with no separate file passes'` | CLI exit 0, no `props-unavailable` — the nonexistent path proves nothing was read |
| 3 | `matched` empty/directory/missing → named finding, never a crash | New tests `component-loader: matched unreadable entries are named findings` (3 cases in tmp scratch: `astroComponent: ""`, `astroComponent` naming a created directory, naming a missing file) | `-t 'matched unreadable entries are named findings'` | each: CLI exit 1, stdout contains `props-unavailable` and `comp-loader-target:unreadable`, stderr empty (no throw) |
| 4a | Same loader; `matched` resolves flat under bound root | New test `component-loader: matched entries resolve flat and category-relative under the bound root`: scratch `src/components/` holding `FlatCta.astro` + `sections/SectionStats.astro`; flat entry `FlatCta.astro` bound; binding prop not in `interface Props` | `-t 'resolve flat and category-relative under the bound root'` | `props-misfit` on the phantom prop proves Props were read from the flat path; a second run with valid props exits 0 |
| 4b | `matched` resolves category-relative under offer root | Same test, second scratch root `src/offers/spring/components/` with `sections/SectionStats.astro`; entry `sections/SectionStats.astro` | same test | `props-misfit` on phantom prop proves resolution under the offer root |
| 4c | `matched` with no bound root → named finding | Same test: omit `--component-root` | same test | exit 1, `props-unavailable` `comp-loader-target:unreadable` |
| 4d | extracted-entries check loads through the same loader | New test `component-loader: extracted-entries uses the shared loader`: run `check-extracted-entries.js` on the stage-7 recording inputs with `status: 'matched'` + `--component-root`; second run without the flag | `-t 'same state-aware loader'` | with flag: exit 0 (Props read); without: exit 1 with `props-unavailable` — identical finding surface proves the shared loader |

Existing-coverage adjustments (part of the test commit, not new criteria):
- Stage-5/7 CLI invocations in `composition-spine.test.ts` gain `--component-root`;
  stage-7 `check-extracted-entries` invocation gains `--component-root
  <family>/component-library`.
- Existing `props-unavailable` test: map entry gains `status: 'matched'`; expected
  target becomes `comp-section-content:unreadable`.
- `verify-action-check-fixtures.js`: pass `--component-root
  action-check-fixtures/components`; all 21 case maps gain `status: "matched"`.
- `verify-check-extracted-entries-fixtures.ts`: pass `--component-root <case dir>`;
  all case maps gain `status: "matched"`.

## Verification

- `akrogon run-check --name spine -- bun test ./.claude/hooks/tests/composition-spine.test.ts`
- `akrogon run-check --name action-fixtures -- node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`
- `akrogon run-check --name extracted-fixtures -- bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`
- `akrogon run-check --name cheap -- <config cheap check>` (typecheck + lint + guard own-modules)

## Red evidence (plan.synthesis, before implementation)

Each new criterion test is red on the live checkout; the missing behavior is the
`--component-root` flag plus the state-aware loader switch.

- criterion-1 (`check criterion-1: 1`): `unknown flag --component-root` HALT —
  the flag does not exist yet.
- criterion-2 (`check criterion-2: 1`): same `unknown flag --component-root`.
- criterion-3 (`check criterion-3: 1`): same `unknown flag --component-root`;
  without it a directory entry would still crash `readFileSync` with EISDIR.
- criterion-4 (`check criterion-4: 1`): same `unknown flag --component-root`.
- criterion-4d (`check criterion-4d: 1`): unbound run exits 0 today (reads the
  map's folder); after the switch it must exit 1 with `props-unavailable`.
- `akrogon run-check` named labels: `criterion-1`, `criterion-2`, `criterion-3`,
  `criterion-4`, `criterion-4d`; logs under `implementation/` in the leaf folder.

## Doc impact

- `composition-validator.md`: new optional input `component_root`; Gate 12 command
  gains `--component-root`; one line on the no-root finding.
- No other agent or human doc is affected: `coverage.md`/`content-extraction.md`
  invocation wiring belongs to the sibling `extracted-entries` leaf;
  blueprint gate tables and `verify-composition-coverage` doc mentions are
  unchanged (new flag is optional with a correct default).

## Open limitations

- `verify-composition-coverage.js` keeps its lenient skip when a component file is
  absent even with the root bound — the purity check's existing "skip on null"
  contract is preserved; named Props findings remain the two entry checks' job.
