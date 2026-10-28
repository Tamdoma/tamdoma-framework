# Review A: staged-run-argv

- Base reviewed: `713182777f99969486c04b98fb63b62845edf1c7`
- Head reviewed: `ff44d56cd`
- Diff: `.claude/hooks/tests/verify-aliases.test.ts` +10/−7, one commit.

## Findings

None.

## Evidence

- Diff matches plan D1–D4 exactly: `spacedHolder` = `mkdtemp` with a space in the directory name, `sourceRoot` symlinked in as `checkout`, `spacedRunner` derived from `stageRunner`; holder seeded into `cleanupPaths`; the three staged-run fixtures drop the `verify` key and launch `[spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core']` with `cwd: root`; every existing exit-code, marker-file and stage-report assertion kept; `stageRunner` retained for the untouched no-stage-groups case.
- Criterion proof green on the reviewed head: `check verify-aliases-final: 0` `implementation/check-verify-aliases-final-1793144971633-4149733.log` (28/28 pass).
- Red-before evidence inside the same file's boundary: `check staged-run-red: 1` `implementation/check-staged-run-red-1793144861045-4091075.log` shows `Module not found "/var/tmp/.../spaced"` under the script-string launch, matching brief's mechanism (#425).
- `akrogon verify` on `ff44d56cd`: green (`verify leaf ff44d56cd...: green`), covering the printed `cheap` check.
- Commit `ff44d56cd` carries a valid single-line `Test-Change:` trailer citing path, leaf criterion and reason.
- Criterion condition coverage: each case guards `spacedRunner` contains `' '`, so a spaced-path regression fails in the same process; the launch is argv, so no shell can split the path — the defect's mechanism cannot be exercised, which is the point.
- `rmSync(recursive, force)` on `spacedHolder` removes the symlink, not `sourceRoot` (standard Node semantics; verify on a fresh checkout confirms the suite passes end-to-end).
- Docs: no documented behavior changed — the changed surface is an internal test-fixture launch; no doc page describes it and no `AREA.md` is in the diff.

## Verdict

ready
