# Issue: emdash-operations

- [emdash-fleet-backup](emdash-fleet-backup/brief.md): new `admin-emdash-fleet` skill with a daily D1 export and dated media copy into a 30-day locked bucket on the main account, a manifest with bookmark and versions, backup alerts queued for the project inbox, a reordered one-file restore drill on throwaway resources, a `register` route, and a systemd user timer. It adds the `emdash-fleet-register` and `emdash-restore-drill` phases to the EmDash launch extension. (A,B,C)
- [emdash-health-run](emdash-health-run/brief.md): hourly health checks per site with state-change alerts to the project inbox, a per-account watch Worker that delivers alerts and flags a stale runner, and an alert-delivery test that runs as the `emdash-alert-test` launch phase. (A,B,C)
- [emdash-upgrade-route](emdash-upgrade-route/brief.md): the on-demand `upgrade` route in `dev-build-emdash`, covering path-scoped edit freeze, scheduled-publication check, recovery point, exact version bump with `migrate --check`, revert rollback, unfreeze and a restore drill. Freeze through rollback runs in one process that holds the Access credentials. (A,B,C)

## Human-only prerequisites
- `loginctl enable-linger <user>` on the agency machine that runs the fleet timers. Owner: operator. It is a system setting, so no agent runs it (operations Probes, S5). It must be recorded complete before `emdash-fleet-backup` and `emdash-health-run` open. On 2026-09-29 at 23:48 UTC, `loginctl show-user` read `Linger=no`.
