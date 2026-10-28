# Report: staged-run-argv

## Result

Done-criterion met: the three staged-run cases in `.claude/hooks/tests/verify-aliases.test.ts` launch `run-verify-stages.ts` as an argv list through a checkout path containing a space, keep every existing exit-code, marker-file and stage-report assertion, and pass.

## Changed files

- `.claude/hooks/tests/verify-aliases.test.ts` — added module-level `spacedHolder` tmpdir (`mkdtemp` prefix `spaced checkout `), symlinked `sourceRoot` into it as `checkout`, derived `spacedRunner` from `stageRunner`; seeded `spacedHolder` into `cleanupPaths`; deleted the `verify` script key from the three staged-run fixtures and switched their launch to `spawnSync('bun', [spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'], { cwd: root })` plus a `spacedRunner` contains-`' '` guard in each case. `stageRunner` kept for the untouched no-stage-groups case. +10/−7.

## Commands run

- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/verify-aliases.test.ts -t 'stage'` on script-string-through-spaced-path edit: **red**, 3 staged cases fail, `Module not found "/var/tmp/.../spaced"` — `check staged-run-red: 1` `implementation/check-staged-run-red-1793144861045-4091075.log` (planning-pass defect evidence).
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/verify-aliases.test.ts -t 'stage'` on argv version: **green**, 6 pass — `check staged-run-green: 0` `implementation/check-staged-run-green-1793144882654-4112145.log`.
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/verify-aliases.test.ts` (criterion proof, full file, seconds): **green**, 28/28 — `check verify-aliases-final: 0` `implementation/check-verify-aliases-final-1793144971633-4149733.log`, run on head `ff44d56cd` after rebase.
- `akrogon verify` on head `ff44d56cd`: **green** (`verify leaf ff44d56cd45474b573ea5d7048a247b1b251046c: green`).

## Base and head

- Refresh: fetched `origin`, rebased `staged-run-argv` `96430dcf6` (base `4fe1c399d`) onto `origin/main` `713182777`, producing head `ff44d56cd`; no conflicts. `AKROGON_BASE` refreshed to `713182777`.
- Proof rerun rule applied: the rebase changed head/base, so the criterion proof reran green on `ff44d56cd` (log above).

## Criterion → evidence

1. Spaced-path staged-run cases keep exit codes, markers, stage reports → the three existing cases, run green through the spaced symlinked runner on `ff44d56cd` (`verify-aliases-final` log); red-before evidence in `staged-run-red` log.

## Limitations

- None. The no-stage-groups case still launches the unspaced `stageRunner` directly, by design (out of the defect shape).
