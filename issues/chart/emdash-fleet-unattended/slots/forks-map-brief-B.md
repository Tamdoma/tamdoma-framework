# Slot B: blind fork map, emdash-fleet-unattended (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/emdash-fleet-unattended/INTAKE.md` (#198, #200) and its Agent findings (your sysmap R13 leaning). Open fork: `forks/unit-runtime.md`. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md` `## Cross-chart rules`, corrected by `sysmap-rebuttal-B.md` R2, R3. Repo at origin/main 4df23a318.

Questions:
1. Q-exec (#198): how ExecStart is rendered so any repo path (space, `%`, `"`, `\`, `$`) reaches bun intact. Cite systemd.service and systemd.unit quoting and specifier rules (official man pages, version on this host via `systemctl --version`).
2. Q-path (#200): which executables every scheduled chain launches (backup, health, and their descendants: bun, wrangler, python3, git, node, others), and how each is found. Options: unit `Environment=PATH` captured at install, absolute paths at each spawn, or a mix. What breaks when the operator later moves bun (mise upgrade)?
3. Q-verify: the install verification ran in the session environment (wrong sensor). What check proves a unit works in the boot environment before login, without a reboot? For example `systemd-run --user` with a clean environment, or `systemctl --user show-environment` diffing. Run only read-only or disposable local probes, no real fleet timers, and say what each proves.
4. Any further fork, pitfall or wrong target.

Cite path:line for every claim. Write to `issues/chart/emdash-fleet-unattended/slots/forks-map-B.md`. Do not edit repo files or installed units. Do not open, grep or list `.env*` files (use `--exclude='.env*'`), and skip `.spec/orchestrator`.
