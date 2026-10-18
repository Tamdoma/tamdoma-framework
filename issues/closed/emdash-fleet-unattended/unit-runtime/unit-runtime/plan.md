# Plan: unit-runtime

Date: 2026-10-18, slot A synthesis. `debate: no` — built directly from the brief and locked design (Taken 1–6).

## Read first

- `.claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts` — the only product file; renderers at :44–80, `installSchedule` at :113–135.
- `.claude/skills/admin-emdash-fleet/test/schedule-install.test.ts` — faked `exec` suite; updated expectations committed at 0957e80.
- `.claude/skills/admin-emdash-fleet/test/unit-runtime-proof.ts` — live disposable-unit proof committed at 0957e80.
- `.claude/skills/admin-emdash-fleet/scripts/run-backup.ts` — `childEnv` (:101) and `bunSpawn`; spawns keep `env: childEnv(process.env)`, untouched.
- `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts` — bare `python3` (:89) and `git` (:96, :118) spawns; untouched.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — `wranglerBinPath` spawns `<root>/node_modules/.bin/wrangler`, a `#!/usr/bin/env node` shim; needs `node` on PATH.
- `.claude/skills/admin-emdash-fleet/subroutines/phases/schedule-install.md` — procedure doc (criterion 5).
- systemd 262 `systemd.service(5)`/`systemd.syntax(7)`: `:` prefix disables env substitution; quoting inside `ExecStart`; `WorkingDirectory=` unquoted; `Environment=` quoted assignments; `%` specifier escaping by doubling.
- `learnings/LESSONS.md` — no reusable lesson applies (closest: `bun test` needs `./` prefix, used below).

## Decisions

- D1. `UnitContext` gains `unitPath: string` — the PATH baked into both services. The entry point builds it as `dirname(process.execPath)` first, then each non-empty, non-duplicate entry of `process.env.PATH`. Renderers emit `Environment="PATH=<escaped unitPath>"`; the whole assignment is one quoted string with `\`→`\\`, `"`→`\"`, `%`→`%%`.
- D2. One local helper `quoteExecArg` produces `"..."` with `\`→`\\`, `"`→`\"`, `%`→`%%`. `ExecStart` = `:` + space-joined quoted argv: `:<q(bunPath)> <q(scriptPath)> --fleet <q(fleetPath)>`. `WorkingDirectory=` keeps the raw path with `%`→`%%` only, no quotes (Taken 1).
- D3. `installSchedule` order: (a) refuse `ctx.consumerRepo` or `ctx.fleetPath` containing `\`, naming the path in the error, before any `deps` call (Taken 4 — Bun 1.4.3 cannot load a script under a backslash path); (b) resolve `bun`, `node`, `python3`, `git` via `deps.exec(["which", tool])` under `ctx.unitPath` — wrapped in `ScheduleInstallError` naming the tool (Taken 2); (c) `checkLinger`; (d) write the four units; (e) `daemon-reload`; (f) start and `show`-check each service; (g) only then `enable --now` each timer and `list-timers` it (Taken 3). No disable command exists anywhere.
- D4. `which` invocation carries the captured PATH so the check tests what the unit will use: `exec` runs `env PATH=<unitPath> which <tool>` via the real `spawnExec` (the `env` binary is `/usr/bin/env`, always present). In `ScheduleDeps` terms this stays one `exec` call per tool so the faked suite keys on `which <tool>`; the real `spawnExec` runs `env -i PATH=... which <tool>`. The deps-facing shape is `exec(["which", tool], env)` — decided concretely: extend `ScheduleDeps.exec` with an optional `env` parameter and emit `exec(["which", tool], unitPath)`; `spawnExec` prepends `env -i PATH=<unitPath>` when `env` is given. Test fake signature already takes `(cmd)` and ignores env, so the committed tests stay valid.
- D5. Service-check failure stops the install before any `enable --now` — achieved by the existing throw (ScheduleInstallError), only reordered (f) before (g). Timers enabled before the invocation are never disabled: no disable verb is emitted (criterion 4, B F3).
- D6. Criterion 5: two edits in `schedule-install.md`: (a) append to the Run section's trailing paragraph that the script is re-run when the checkout moves, before the old checkout is removed, since unit paths point at the running checkout (Taken 5); (b) fix step 4's numbered order — it currently describes enable-then-check, and must read services checked first, timers enabled after (D3). SKILL.md needs no change: its table shows only the unchanged invocation line.
- D7. The live disposable-unit proof (open question in design) is `test/unit-runtime-proof.ts`: rendered real units linked into the user manager with `systemctl --user link --runtime`, started once, argv/cwd/PATH observed from receiver output and `systemctl show -p Environment`; `env -i` children via `systemd-run --user --wait --pipe --collect --expand-environment=no` resolve bun/node/python3/git through `childEnv`; pinned wrangler (`wrangler-emdash-version.txt`, installed into scratch) launched under a node-less PATH fails 127. It is a criterion-proof script outside `akrogon verify`, not part of `test:emdash-fleet` (filename lacks `.test.`). Hosts without a user manager exit 1 naming the requirement — an operator-side proof run, matching the design's "separate recorded criterion proof".
- D8. Child spawns (`run-backup.ts`, `run-health.ts`, `backup-site.ts`, wrangler-runner) are unchanged — the unit's `Environment=PATH` fixes resolution; `childEnv` already passes `PATH` through.
- D9. No watcher for runtime moves (Taken 5, rejected).

## Interfaces

- `UnitContext` = `{ consumerRepo, fleetPath, bunPath, unitPath }` (all `string`).
- `ScheduleDeps.exec` gains optional second arg `env?: string` used only for `which` resolution; `spawnExec` honors it.
- systemd: `ExecStart=:` + quoted argv; `WorkingDirectory=` raw with `%%`; `Environment="PATH=..."` (escaped); `systemctl --user {link --runtime, daemon-reload, start, show -p Environment -p Result -p ExecMainStatus, enable --now, list-timers, stop}`; `systemd-run --user --wait --pipe --collect --expand-environment=no`; `env -i`; `which`.
- New file: `.claude/skills/admin-emdash-fleet/test/unit-runtime-proof.ts` (proof script, already committed red).

## Waves — serial-solo

Every unit touches `.claude/skills/admin-emdash-fleet/test/schedule-install.test.ts` or depends on a unit that does; no wave can hold two units. A implements the plan itself, no workers.

- Wave 1, U1: renderers + context. Owns `run-schedule-install.ts` (UnitContext, `quoteExecArg`, both `renderService`s, `Environment` line) + proof script refinements if needed. Prereq: none (tests already committed).
- Wave 2, U2: install guards and order. Owns `run-schedule-install.ts` `installSchedule` + `spawnExec`/`ScheduleDeps.exec` env parameter. Depends on U1 (same file; `unitPath` and `which` calls only make sense on the new ctx).
- Wave 3, U3: doc line + live proof run. Owns `subroutines/phases/schedule-install.md` (one appended sentence, Run section) and the recorded green run of `unit-runtime-proof.ts`. Depends on U1+U2 (proves the implemented renderers).

## Checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `run-schedule-install.ts`: `unitPath` on ctx, `quoteExecArg`, `:`-prefixed quoted ExecStart argv, `%%` WorkingDirectory, `Environment="PATH=..."` | 1, 2 |
| 2 | `run-schedule-install.ts`: backslash refusal on both ctx paths before any call | 3 |
| 3 | `run-schedule-install.ts`: `which`-resolution of bun/node/python3/git under `ctx.unitPath` before writes | 3 |
| 4 | `run-schedule-install.ts`: service start+show checks before `enable --now`; no disable verb | 4 |
| 5 | `import.meta.main`: build `unitPath` = bun dir first + dedup `PATH`; pass into ctx | 1, 2 |
| 6 | `test/unit-runtime-proof.ts`: live run green on this host | 1, 2 |
| 7 | `subroutines/phases/schedule-install.md`: re-run sentence in Run section + step 4 order fix (services before timers) | 5, 4 |

Docs affected: `subroutines/phases/schedule-install.md` only. SKILL.md shows only the unchanged invocation line; no index, README or agent file names the unit internals.

## Acceptance evidence

| Criterion | Proof command | Boundary observed | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `akrogon run-check --name live-unit-proof -- bun ./.claude/skills/admin-emdash-fleet/test/unit-runtime-proof.ts` | Real `systemctl --user` manager starts rendered units under a repo+fleet path holding space, `%`, `"`, `$`, `#`, `+`; receiver writes observed `process.argv`/`cwd`; `systemctl show -p Environment` returns `PATH=<captured>` | minutes (wrangler fetch) | any change to renderers, `unitPath` build, or systemd version |
| 2 | same command | `env -i` transient units resolve bun/node/python3/git through `childEnv` with only the unit PATH; pinned wrangler exits 127 when node's dir is removed | minutes | same |
| 3 | `akrogon run-check --name criterion-tests -- bun test ./.claude/skills/admin-emdash-fleet/test/schedule-install.test.ts` | faked `exec` records calls: backslash ctx throws naming the path with zero calls; `which` failure throws naming the tool with zero writes/systemctl calls | seconds | changes to `installSchedule` or `ScheduleDeps` |
| 4 | same command | recorded call sequence places `start`+`show` before `enable --now`; failure paths emit no `enable --now` and no `disable` | seconds | same |
| 5 | `akrogon run-check --name doc-procedure -- grep -n 're-run\|re-run' .claude/skills/admin-emdash-fleet/subroutines/phases/schedule-install.md` plus review-read of the sentence | doc states the re-run-before-removal rule | seconds | doc edits |

Red-first evidence (recorded this pass, commit 0957e80):

- `check criterion-tests: 1 .../check-criterion-tests-1792275421917-3417272.log` — 14 red: the three new render assertions, all five refusal cases, both ordering cases, and the old unquoted expectations now updated to the locked forms.
- `check live-unit-proof: 1 .../check-live-unit-proof-1792275426837-3418667.log` — `systemctl --user start` on the old renderer's unit fails `200/CHDIR` (`Failed at step CHDIR spawning /usr/bin/bun`), the exact #198 failure: `WorkingDirectory` split at the first space.

## Blockers and limits

- None: no credentials, no provider calls. The live proof needs this host's user manager (present: `systemctl --user list-timers` OK, systemd 262) and one `bun add wrangler@4.143.1` fetch (verified reachable, 1.0s).
- Limit preserved: the proof exercises receiver scripts, not the real backup/health bodies, and no cold boot — the real host gets the units when the operator re-runs phase 26 (schedule-install) after merge.

## Implementation notes

- 2026-10-18 check.repair B: extend the procedure's re-run instruction to runtime moves before removing the old runtime, as required by brief criterion 5 and design Taken 5, which D6 omitted.
