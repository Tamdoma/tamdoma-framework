# Implementation report: unit-runtime

Serial-solo run (every wave holds one unit — all units share `run-schedule-install.ts` / the test file). No workers, no sub-briefs.

## Base and head

- Refresh 2026-10-17: prior base `edf36f806` → new base `162fa4a30` (origin/main); prior head `3875fcecb` → rebased head `6e9ad8be2`. Clean rebase, no conflicts.
- Committed head: `6e9ad8be2a98468b52c4d8a1d4d3c71d38168579`.

## Changed files

| Commit | Files | Reason |
|---|---|---|
| `d5dae6b17` (was `0957e802d`) | `test/schedule-install.test.ts`, `test/unit-runtime-proof.ts` (new) | Planned criterion tests, committed red-first in plan.synthesis |
| `712b13e14` (was `83e686d57`) | `scripts/run-schedule-install.ts`, `test/schedule-install.test.ts` | Quoted `:`-prefixed ExecStart argv, `%%` WorkingDirectory, `Environment="PATH=..."` from captured `unitPath` (bun dir first); backslash refusal before any call; `which`-resolution of bun/node/python3/git under `ctx.unitPath` before writes; both service checks before any `enable --now`. Test corrections: `"--fleet"` is one quoted argument, `%` doubles to `%%`, a failed service check emits zero enables (A's allowed corrections, cited in trailer) |
| `6e9ad8be2` (was `3875fcecb`) | `subroutines/phases/schedule-install.md`, `test/unit-runtime-proof.ts` | Doc: numbered order now lists refusals → writes → daemon-reload → service checks → timer enables, and states the re-run before the old checkout is removed. Proof script fixes: real four-arg argv, normalized cwd, `DBUS_SESSION_BUS_ADDRESS` dropped for `systemd-run` (run-check stubs it to `/nonexistent`), node-less PATH is an empty scratch dir since `/usr/bin/node` exists |

## Commands and results

| Command | Commit | Result | Log |
|---|---|---|---|
| `akrogon run-check --name criterion-tests -- bun test ./.claude/skills/admin-emdash-fleet/test/schedule-install.test.ts` | `6e9ad8be2` | 26 pass 0 fail (~seconds) | `check-criterion-tests-1792275619703-3492185.log` |
| `akrogon run-check --name live-unit-proof -- bun ./.claude/skills/admin-emdash-fleet/test/unit-runtime-proof.ts` | `6e9ad8be2` | proof OK (~14s incl. wrangler fetch) | `check-live-unit-proof-1792275622556-3492425.log` |
| `akrogon run-check --name doc-procedure -- grep -n 're-run\|Only after both service checks' ...` | `6e9ad8be2` | both lines present | `check-doc-procedure-1792275622649-3492670.log` |
| `akrogon verify` | `6e9ad8be2` | `verify leaf: green` | `check-cheap-1792275653257-3492843.log` |

Red-first records from plan.synthesis: `check-criterion-tests-1792275421917-3417272.log` (14 red), `check-live-unit-proof-1792275426837-3418667.log` (`200/CHDIR`, the real #198 split).

## Done-criteria → proof

1. Rendered units on a path holding space, `%`, `"`, `$`, `#`, `+` start with exact argv and working directory — live proof: receiver JSON argv/cwd matched exactly; `systemctl show -p Environment` returned the captured PATH; `Result=success`, `ExecMainStatus=0` for both units.
2. Unit carries the captured PATH; `env -i` transient units resolved bun, node, python3, git through `childEnv`; pinned wrangler 4.143.1 exited 127 on a PATH with no node directory — live proof output "wrangler pin: 4.143.1 (node-less PATH exit 127)".
3. Install refuses backslash repo/fleet paths before any call and unresolvable tools (all four named) before any write — faked-exec tests.
4. Neither timer enables until both service checks pass; a failed check issues no `enable --now` and no `disable` — faked-exec ordering tests.
5. Procedure states the re-run before old-checkout removal — `schedule-install.md:40`.

## check.fix repairs (2026-10-18)

Reviewed head: `6e9ad8be2`. B repaired F2 (doc runtime-move instruction) in `b3bd111f9` and handed F1 to A.

- F1 repair, `8529fe3d5`: criterion 2's cleaned-child section in `unit-runtime-proof.ts` now launches `bun --version`, `node --version`, `python3 --version` and `git --version` under `env -i` through `childEnv` with the PATH observed from the rendered service (was `which` resolution only). Trailer cites B's finding. `Test-Change` trailer on commit.
- Proof rerun: `check live-unit-proof: 0 check-live-unit-proof-1792275850875-3571782.log` — all four launches green inside transient `systemd-run` units (~13s). Criteria 1, 3, 4 proofs unchanged since their inputs did not change (`check-criterion-tests-1792275619703`, `check-doc-procedure-1792275773495` for criterion 5).
- `akrogon verify` on `8529fe3d5`: `verify leaf 8529fe3d5f9addcb01e417db89191c154463a668: green` (`check-cheap-1792275887678-3574583.log`).
- Handed-off head: `8529fe3d5f9addcb01e417db89191c154463a668` on base `162fa4a30` (branch was already on current origin/main; refresh moved nothing).

## Limitations

- The live proof exercises receiver scripts, not the real backup/health bodies; no cold boot, no real fleet install. The operator installs on the fleet host by re-running phase 26 after merge.
- The live proof requires a systemd user manager and a one-time `bun add wrangler@4.143.1` fetch; it fails by name where either is absent. It is a criterion proof outside `akrogon verify`, as designed.
- Unverified: none. All five criteria carry green proof on `6e9ad8be2`.
