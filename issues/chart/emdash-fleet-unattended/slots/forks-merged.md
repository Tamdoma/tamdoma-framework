# Merged fork map: emdash-fleet-unattended

Sources: [forks-map-A.md](forks-map-A.md), [forks-map-B.md](forks-map-B.md). Repo at origin/main 4df23a318, systemd 262.

## System
- ExecStart and WorkingDirectory interpolate raw paths (`run-schedule-install.ts:56-57`, `:78-79`). systemd splits on whitespace, expands `%` specifiers and `${}` (A,B; B P1).
- Units set no PATH. Children find `bun`, `python3`, `git` and the project-local Wrangler's `node` (via `/usr/bin/env node`) through PATH (A,B; B P5 on pinned wrangler 4.143.1).
- Wrong sensor: install verification starts the real service after login, when the user manager already holds the login PATH (`:119-127`). Tests fake command responses (`test/schedule-install.test.ts:15`, `:33`) and `systemd-analyze verify` accepts the broken output (A,B; B P3).
- Timers are enabled before the service is checked (`:122-127`) (B).
- Bun 1.4.3 cannot load a script under a path containing a backslash, even without systemd (B P2).

## Forks
- Q-exec: ExecStart arguments quoted and escaped (`\\`, `\"`, `%%`) with the `:` prefix to stop `$` expansion. WorkingDirectory stays unquoted with `%` doubled. Environment quoted whole with `\`, `"` and `%` escaped (A,B; three rules from B).
- Q-path: unit `Environment="PATH=..."` captured at install: Bun's directory first, then the install-time PATH. Install fails when bun, node, python3 or git does not resolve from it. Absolute paths at every spawn rejected (A,B).
- Q-verify: local checks run first, then timers are enabled. Proof uses disposable units with a cleaned child environment (`systemd-run --user --wait --pipe --collect`, `env -i`), not the live manager (A,B; method B).
- Runtime moves: schedule-install is re-run after a runtime moves, stated in the procedure. No watcher (A,B).
- Backslash paths: refuse before install by name, since Bun cannot load them (B finding, A proposes refusal).

## Off route
- Health and heartbeats give Wrangler `repoRoot` while backup uses `appRoot` (`backup-site.ts:279`, `health-site.ts:137`). Subdirectory fleets may lack Wrangler at the chosen root. A separate seed (B R4).

## Proposed leaves
1. unit-runtime (#198, #200).
