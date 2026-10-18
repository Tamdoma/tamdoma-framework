# Review A: component-loader

Reviewed head `6cee2f53f` on base `96edc7a12f6d` (leaf branch `component-loader`).
Diff: `94034ed90` (tests/fixtures) + `6cee2f53f` (loader, two CLI switches,
coverage reader, validator doc).

## Evidence run

- All four brief criteria proven green by A's report and confirmed by the
  kept logs (`implementation/check-criterion-{1,2,3,4,4d}-*.log`, `check
  criterion-*: 0`), full spine (76), both fixture runners, and `verify cheap: 0`.
- Independent re-runs this pass: `check regressions-red: 1`,
  `check writer-proof-red: 1` (logs under `implementation/`).

## Fixes

### F1. Two `check-extracted-entries` test invocations left without `--component-root`; `merge_checks` red at merge

- Realistic source: the leaf's own diff — `check-extracted-entries.js` now
  treats a `matched` entry with no bound root as `props-unavailable`. Two
  hook-test call sites that run the real CLI over the spine family's
  `status: 'matched'` map were not updated to pass the flag:
  - `.claude/hooks/tests/extracted-entries-regressions.test.ts` `checkEntries`
    helper (line ~26): no `--component-root`. `check regressions-red: 1` — 2
    fail: expected `props-misfit` outputs are preceded by seven
    `props-unavailable …:unreadable` findings.
  - `.claude/hooks/tests/writer-proof.test.ts` spawn at line ~250: same
    omission. `check writer-proof-red: 1` — "recorded pair passes with zero
    findings" fails with `props-unavailable …:unreadable`.
- Consequence today: `hooks:selftest` fails on this head; `checks` (`cheap`)
  does not cover these files but `merge_checks` (`framework:verify` →
  `framework:verify:fast` → `hooks:selftest`) does, so the leaf goes red at
  merge.
- Gap it hits: failed check command (merge_checks) + the leaf's own criterion
  4 boundary (`check-extracted-entries` consumers must bind the root). Repair
  is mechanical and mirrors the stage-7 update already landed: pass
  `--component-root <family>/component-library` in `checkEntries` and in the
  writer-proof spawn (composition-spine map's components live under
  `family/component-library/`).

## Nits

### N1. `check-extracted-entries` flags any flag as optional; a production run without `--component-root` now reports every `matched` entry `props-unavailable`

- Concern: `coverage.md`/`content-extraction.md` invocations carry no
  `--component-root`; an agent following today's doc emits
  `props-unavailable <comp>:unreadable` on every matched entry instead of
  reading Props, until the sibling `extracted-entries` leaf wires its caller.
- Deferred because: the sibling leaf owns its caller wiring by design
  ("The extracted-entries leaf wires its own caller"), the finding output is
  the designed failure surface (a finding, never a crash), and the ordering
  dependency is declared (`blocked-by` semantics say the sibling depends on
  this leaf).
- Promote to Fix if: the sibling leaf lands and live callers still emit
  `props-unavailable` on matched entries.

## Test-Change trailers (A's summary for the record)

- `94034ed90`: 44 per-file trailers, one per touched test/fixture path,
  citing leaf D8 (contract-required `status: matched` + `--component-root`
  wiring). All fixture maps needed `status` per the `_component-map.json`
  contract — cited source holds.
- `6cee2f53f`: trailer for `composition-spine.test.ts` citing the
  bound-prop-name correction — inside the plan's exception (A correcting one
  wrong expectation in a planned test).

## Doc check

`composition-validator.md` updated in the same diff (input frontmatter, input
table, Gate 12/13 invocations, `props-unavailable` rule text). Repo-wide grep
for `check-candidate-bindings|props-unavailable` in docs finds only a recorded
fixture log — no live doc describes the old target or signature. No `AREA.md`
in the diff.

## Verdict

`fix` — one blocking finding (F1), plus N1.
