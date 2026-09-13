# Rebuttal A: test-runner-and-prune

## Verdict

Substantive agreement with one real fork. B's verified mechanics (bunfig read from cwd only, `bun file.test.ts` hard-errors on `bun:test` imports, `--isolate` re-runs preload per file, integrations suite unaffected) match the design's assumptions and my position; nothing there forks.

## The one fork: per-file scripts after rename

B keeps `test:handoff-fixtures` and `hooks:analytics-contracts` as scripts switched to `bun test <renamed file>`. That violates done-criterion 4 verbatim: "no npm script lists individual hook test files except `hooks:parity`". A `bun test <file>` script is still a script listing an individual hook test file. The correct resolution is deletion:

- `test:handoff-fixtures`: delete the script and drop it from `hooks:verify:core`; the renamed `handoff-fixtures.test.ts` is discovered by `bun test .claude/hooks/tests`. The one external reference is `.claude/docs/validation.md:51`, which names `test:handoff-fixtures` as the command — update that line to name `hooks:selftest`.
- `hooks:analytics-contracts`: delete; no caller references it outside package.json.
- `test-workspace-paths` in `framework:verify:core`: delete the direct invocation; `workspace-paths.test.ts` is discovered by the suite.

B's own criterion-4 grep ("no script lists individual hook test files except `hooks:parity`") would fail under B's own script list, so this is a defect in B's position, not a preference.

## Conceded defects in position A (no debate needed)

- `hooks:typecheck:state-fixtures` lists `test-state-fixtures.ts` and `test-temp-project-root.ts` by path — update to the renamed `state-fixtures.test.ts` / `temp-project-root.test.ts`. It is a `tsc` invocation, not an npm test script, so criterion 4 does not apply; keep it.
- `hooks:analytics-contracts` exists and must be handled (deleted, per the fork above); position A missed it.
- `test-parallel-tracker` covers `hook-state-tracking.ts` — B's naming is more precise; adopt it.
- B's R6 (a stray `*.test.ts` under `fixtures/` would be discovered and run) is a real check: keep `fixtures/` free of that suffix.
- B's R7 restates the locked design (explicit `resetHookState()` between cases, never automatic) — agreed, already in both positions.

## No other forks

B's assert-mapping table, timeout guidance, bunfig-cwd caveat, and checksums-after-rebase ordering all agree with position A or restate the design. The synthesis should adopt B's script-sweep list minus the two kept scripts, plus the `validation.md` reference update.
