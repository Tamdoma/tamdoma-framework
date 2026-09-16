# Report: selftest-shell-runtime

## Verdict

Runtime cost. The baseline failure on WSL2/bun 1.4.2 was reported as "5s timeout" (issues/seeds/8-hooks-selftest-has-6-failing-tests-on-a.md). The test spawns one `bun .claude/hooks/pretool/pretool-bash-astro-init.ts` process per command — 41 sequential `spawnSync` calls — against the default 5s `bun:test` timeout. Measured at HEAD `1f6f24744343354a872e1c0b570858b5bb3a384c` on this host: pass at 3387.63ms pre-edit, 3296.87ms post-edit. No assertion failed and no hook output was wrong; the loop outruns 5s on slower-spawn environments.

## Changed files and reasons

- `.claude/hooks/tests/write-lane-reachability.test.ts` :963 — `});` → `}, { timeout: 120000 });`. Gives the spawned-hook allow-list test the same 120s budget as the sibling spawned-hook test at :690, which carries that option for the same spawn-loop reason. Spawn loop, command list and assertions byte-identical; one hook invocation per command preserved.

## Commands run

- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t "spawned Bash hook allows canonical"` (pre-edit, clean HEAD): `(pass) ... [3387.63ms]` — 1 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` (post-edit): 35 pass, 0 fail, 14.98s.
- `AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c bun run hooks:parity && bun run contracts:verify`: parity 13 pass/0 fail; contracts ok (pre-existing `outputs_written` warnings in test-audit-backlink-portfolio only).
- `bun run hooks:selftest` (full suite, post-commit): 1440 pass, 0 fail, 8080 expect() calls, 37.50s.

## Base and head

- Base: `1f6f24744343354a872e1c0b570858b5bb3a384c`
- Head: `ef6e45b142a66d7ea1231cb4d70450392c5a0ec8` on `selftest-shell-runtime`

## Known limitations

- The baseline failure was observed on WSL2 and cannot be re-run on this host; the runtime-cost verdict rests on the baseline's own "5s timeout" label plus the HEAD measurement, not on a WSL2 reproduction.
- The 120s timeout leaves total suite time on slow environments high; reducing spawn cost is out of scope per the design (one hook invocation per command is locked coverage).

## Unverified criteria

None. All four done-criteria verified: verdict stated with observed output and measured timing; case passes in `bun run hooks:selftest` with the timeout justified by the verdict; every command still gets its own spawned invocation; parity and contracts exit 0.
