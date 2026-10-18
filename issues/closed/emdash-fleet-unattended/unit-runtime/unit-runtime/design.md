# Design: unit-runtime

## Binding decisions, verbatim
### Unit runtime
Verbatim from [unit-runtime](../../../../chart/emdash-fleet-unattended/forks/unit-runtime.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/emdash-fleet-unattended/slots/forks-merged.md). B's rebuttal: none.

1. ExecStart: each argument quoted, with `\` as `\\`, `"` as `\"` and `%` as `%%`, behind the `:` prefix so `$` stays literal. WorkingDirectory: raw absolute path with `%` doubled, no quotes. Environment: the whole assignment quoted, `\`, `"` and `%` escaped (A,B).
2. Both units carry `Environment="PATH=..."` captured at install: Bun's directory first, then the install-time PATH. Install fails by name when bun, node, python3 or git does not resolve from that PATH. The children keep their spawns (A,B).
3. Install runs its local checks before enabling any timer (B).
4. A repo or fleet path containing a backslash is refused before install, naming the path, since Bun 1.4.3 cannot load scripts there (B P2, A).
5. The schedule-install procedure states that it is re-run after a runtime moves, before the old one is removed. No watcher (A,B).
6. Rejected: `process.execPath` for children only (A,B: misses node, python3, git), absolute paths at every spawn (A,B: more edits, Wrangler still needs node on PATH), a login shell in the unit (B).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case, rendered files (criterion 1): both real renderer outputs written as uniquely named disposable service files, loaded with `systemctl --user link --runtime`, started against harmless receiver scripts in a temporary repo tree, observed argv, cwd and PATH asserted, runtime links removed on success and failure (B F2).
- Real good case, descendants (criterion 2): `systemd-run --user --wait --pipe --collect --expand-environment=no` with `env -i`, carrying the PATH observed from the rendered unit, not a separately built one (B F2).
- Both run on a host with a systemd user manager and are recorded with revision, date and command, using existing commands and temporary files, with no real fleet run. Method proven by B P1-P5 (readiness `proofs`).
- Synthetic, labelled: the faked `exec` in `test/schedule-install.test.ts` for ordering, refusal and failure cases (criteria 3 and 4). `systemd-analyze verify` is not evidence, since it accepts the broken output (B P3).
- No outside account, secret or provider call. Units and scratch are disposable and cleaned on success and failure.

## Leaf architecture
Owned surfaces: `.claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts` (renderers at `:50-58` and `:72-80`, `installSchedule` at `:113-135`, its PATH capture and tool check), `test/schedule-install.test.ts`, `subroutines/phases/schedule-install.md`.

Literal interfaces: systemd ExecStart quoting and the `:` prefix, `Environment=`, `WorkingDirectory=` (systemd 262 `systemd.service(5)`, `systemd.syntax(7)`), `systemctl --user`, `systemd-run --user`, `UnitContext.bunPath` (`process.execPath`).

States and their consumers: the two `.service` files in the user unit directory. Consumers: the user manager at boot and the hourly and daily timers.

Exclusions: child spawns in `run-backup.ts`, `run-health.ts` and `backup-site.ts` stay unchanged. Wrangler root choice (`repoRoot` vs `appRoot`, off-route seed). A watcher for runtime moves. Re-installing on a real fleet host, which the operator does by re-running phase 26 after merge.

Dependencies: none.

Open for the plan: how the disposable-unit proof is run when no systemd user manager is present, as a separate recorded criterion proof outside `akrogon verify`.
