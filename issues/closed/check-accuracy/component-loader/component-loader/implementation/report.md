# Implementation report: component-loader

Serial-solo run (plan holds one wave of one unit). Base `96edc7a12f6d`; head
`6cee2f53fe3c`. Branch was rebased onto `origin/main` before implementing
(prior base `916a0e59b5f0`, prior head `2d776b51d`; test commit preserved).

## Changed files

- `.claude/skills/_shared/libraries/component-loader/index.js` (new): one
  state- and root-aware loader — `componentFileFor` (status/root/resolution),
  `componentPropsFor` (full Props read incl. parse), `loadComponentProps`
  (moved verbatim from candidate-binding).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`:
  Props parser removed, re-exported from the shared loader (public surface
  unchanged).
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`:
  `--component-root` flag; entry read switched to `componentPropsFor`; the
  `path.dirname(componentMapPath)` join and the readFileSync EISDIR crash are
  gone; `props-unavailable` target is `<component>:unreadable`.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`: same
  flag and same loader switch (its caller wiring to pass the flag belongs to
  the sibling extracted-entries leaf).
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`:
  `--component-root` (default `<project>/src/components`); `componentSourceFor`
  resolves through `componentFileFor`.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`:
  optional `component_root` input; Gate 12/13 invocations gain
  `--component-root`; finding contract updated.
- `.claude/hooks/tests/composition-spine.test.ts` + 41 fixture
  `component-map.json` + two fixture runners (plan D8/test commit): the five
  criterion tests and `status: "matched"` on `astroComponent`-bearing fixture
  entries so the state rule keeps reading Props.

## Commands and results

- `check criterion-1: 0` — `bun test ./.claude/hooks/tests/composition-spine.test.ts
  -t 'needs-creation entries read no file'` on `6cee2f53f`: the real producer
  map (`declared-surfaces/recordings/components/output/_component-map.json`,
  8 `needs-creation`/`""` entries) reaches a clean verdict, no file read.
- `check criterion-2: 0` — `-t 'inline entry with no separate file passes'`:
  inline entry with a deliberately nonexistent path passes; nothing read.
- `check criterion-3: 0` — `-t 'matched unreadable entries are named findings'`:
  empty / directory / missing `astroComponent` each exit 1 with
  `props-unavailable` `comp-loader-target:unreadable`, stderr empty (no crash).
- `check criterion-4: 0` — `-t 'resolve flat and category-relative under the
  bound root'`: flat under `src/components`, category-relative under
  `src/offers/spring/components` (phantom-prop `props-misfit` proves Props
  were read), and no bound root → `props-unavailable` `<comp>:unreadable`.
- `check criterion-4d: 0` — `-t 'same state-aware loader'`:
  `check-extracted-entries.js` bound run exits 0, unbound exits 1 with
  `props-unavailable` — identical loader surface.
- `check spine: 0` — full `composition-spine.test.ts`, 76 pass.
- `check action-fixtures: 0` — `verify-action-check-fixtures.js`, all 22 cases.
- `check extracted-fixtures: 0` — `verify-check-extracted-entries-fixtures.ts`,
  all 19 cases.
- `verify cheap: 0` — `akrogon verify` green on head `6cee2f53f` (receipt in
  `implementation/check-cheap-*.log`).

Logs: `implementation/check-*-<ts>-*.log` under this leaf folder.

## Done-criteria map

1. Gate 12 verdict on the real producer map, no reads for unbuilt entries →
   criterion-1 (green).
2. Inline component passes → criterion-2 (green).
3. Matched empty/directory/missing → named finding, no crash → criterion-3
   (green).
4. One loader for both checks; matched resolves flat/category-relative under
   the caller-bound root (shared and offer); no bound root → named finding →
   criterion-4, criterion-4d (green).

## Known limitations

- `verify-composition-coverage.js` keeps its lenient purity skip when the
  source is absent (existing null contract preserved; named Props findings
  stay with the two entry checks).
- `check-extracted-entries.js` callers must pass `--component-root`; wiring
  that invocation is the sibling extracted-entries leaf's owned surface.
- No unverified criteria.
