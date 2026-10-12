# Review A — check-scratch

Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`
Reviewed head: `13c68fc4d` (14 commits, 86 files, +1707/−634)

## Done-criteria check

1. **Writers off checkout `.temp`** — verified by live run: `bun run hooks:selftest` 3515 pass/0 fail, `git status --porcelain --ignored` identical before/after (`!! .env`, `.pi-command-logs/`, `node_modules/` only). Remaining `.temp` hits are contract strings, mkdtemp-anchored paths, or sibling-owned files (`run-*-proof`, `run-context-acceptance`, `run-satellite-*-replay`, `proof-34b`, `review-variants.mjs`) — all unchanged in the diff as the plan requires.
2. **Sensor** — `--check-scratch` on the guard: `!!`-line diff + recursive dirent walk of each ignored dir (P9 covered), `node_modules`/`.pi-command-logs` segment-excluded, `lstatSync` so symlinks never followed, non-git cwd → empty snapshot. Composes with the sentinel violation in one diagnostic; flag-off path unchanged. 7 new tests in `run-with-root-state-guard.test.ts`, all green.
3. **Wiring** — `hooks:selftest` runs through the guard (`-- --check-scratch`); `test:renderer-expectations` `.temp` positionals dropped, runner now defaults mkdtemp.
4. **Caller-named holders** — `--artifact` (`check-slot-scratch-run`, `check-effort-guard-live`), `--receipt` (`run-slot-scratch`), `--receipts`/`--scratch-root` (`run-effort-guard-live`), `--evidence-root` (capture scripts); defaults fresh mkdtemp.
5. **Capture env** — `TAMDOMA_CAPTURE_DIR` in `dispatch-costs` (unset → legacy `.temp`), set to `<consumer>/.temp` in `session-trace`/`run-effort-guard-live` spawns, read with fallback in `stop-excluded-worker`; `dispatch-costs-route.test.ts` proves all routes.
6. **Docs** — usage headers/READMEs updated; `architecture.md`/`framework-overview.md` claims about `.spec` sandboxing remain true; no documented behavior misstated.

## Contract checks

- `path-security.ts`, `step-commit.ts`, `dev-build-emdash/test/`, `integrations/` — untouched.
- Handoff/`log_path` `.temp` strings kept verbatim (`verify-connector-fixtures`, `apply-change-routes`, recorded fixtures).
- `spine.ts` link dir → `dirname(ctx.projectDir)/.temp` — lands in consumer `.temp` in a consumer, run root in a mkdtemp project; contract preserved.
- `resetTestSpecRoot` fix restores the saved env (the sensor-caught `.spec` leak); both reset semantics now tested.
- `fs.rmSync(symlink, recursive)` verified empirically to remove the link, not the target — the `record-mockup-*` symlink scheme is sound.

## Nits

- **N1 — kept-artifact default paths not printed.** `run-slot-scratch`/`check-slot-scratch-run`/`check-effort-guard-live` write their mkdtemp artifact without printing the path (they print the JSON body only). Deferred: flagged holders are the contract; defaults are throwaway. Promote if a caller actually needs the default path programmatically.
- **N2 — dangling symlink after `record-mockup-*` exit.** Exit cleanup removes the mkdtemp target but leaves `consumer/.temp/mockup-*` as a dead link; next run's `resetScratch` clears it. Cosmetic; promote only if consumer-side tooling trips on dead links.
- **N3 — `snapshotIgnoredEntries` lists every ignored dir's children.** A pre-existing ignored tree adds its whole child set to the baseline (correct but chatty). No consequence today; git collapse still hides new siblings under it correctly.

## Verdict

`ready` — all six criteria verified with live evidence; boundary/exclusion list respected; sibling-owned surfaces untouched.
