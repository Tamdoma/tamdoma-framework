# admin-bootstrap-operator-ds Quick Reference

## Operator Surface

- Default bootstrap: creates `.claude/shared/design-systems/_operator/` once.
- Valid existing output returns a no-op result and writes no deliverable or audit-log files.
- `--force`: archives an existing `_operator/` before rebuilding.

No public persona override, dry-run flag, or mock-upstream flag is exposed.

## Shared Paths

- Deliverable: `.claude/shared/design-systems/_operator/`
- Audit log: `.claude/shared/design-systems/_operator-bootstrap-log.json`
- Lock file: `.claude/shared/design-systems/_operator.bootstrap.lock`
- Failure quarantine: `.claude/shared/design-systems/_operator.failed.<safe-iso>/`
- Valid force archive: `.claude/shared/design-systems/_operator.archived.<safe-iso>/`
- Invalid force archive: `.claude/shared/design-systems/_operator.invalid-archived.<safe-iso>/`

## Bootstrap Result

```json
{
  "bootstrapped": true,
  "output_path": ".claude/shared/design-systems/_operator/",
  "design_skill_version": "3.0.0",
  "persona_seed_canonical": "<sha256>",
  "archived_previous_to": null,
  "rollback_command": null
}
```

No-op results set `bootstrapped: false`, `reason: "deliverable already exists"`, and null provenance fields. Consumers that need current design-system provenance read `.claude/shared/design-systems/_operator-bootstrap-log.json`.

## Force Rollback

When `--force` archives a valid prior `_operator/` and the rebuild fails, the archive is restored automatically. When the prior output is invalid, the invalid archive is left in place and the failed output is quarantined for diagnosis.

## Manual Lock Recovery

Only delete `.claude/shared/design-systems/_operator.bootstrap.lock` when no bootstrap process is running and the lock timestamp is older than `bootstrap_lock_max_age_seconds: 600`.
