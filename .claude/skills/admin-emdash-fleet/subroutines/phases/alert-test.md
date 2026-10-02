---
name: alert-test
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Queue a test alert and prove the watch Worker delivers it to the site's alert inbox.
inputs:
  required:
    - key: workspace
      type: string
      description: Workspace name. The command runs from the client repo, which is its only other input.
outputs:
  - key: alert_test_passed
    type: boolean
---

# Alert test

Run with the working directory set to the client repo, after `watch-install` ran once on the account:

```bash
bun .claude/skills/admin-emdash-fleet/scripts/run-alert-test.ts --workspace <workspace>
```

## Steps

1. List the account's Worker scripts. When `emdash-fleet-watch` is absent, halt `FLEET_WATCH_MISSING` naming the one-time `admin-emdash-fleet watch-install` command. Nothing is queued in that case.
2. Write an alert to `_alerts/<id>.json` in the backup bucket: `source: "health"`, subject `Alert test`, body naming the worker and workspace, `alert_inbox` from the site's `worker.emdash.alert_inbox`.
3. Poll `_alerts/sent/<id>.json` every 60 s for up to 60 minutes. The worker writes it with `ok: true` and a `message_id` after the send returns one.

The test passes only when the sent record shows `ok: true` and a `message_id`. Inbox receipt itself is the operator's checkpoint.

## Outputs

- One line naming the delivered alert id.

## Halts

- `FLEET_WATCH_MISSING`: the watch Worker is not deployed on this account. Run the `watch-install` route once per account, then rerun.
- `AlertTestError`: no delivered sent record within 60 minutes. Check the bucket's `_alerts/failed/` entry for the alert id.
- `DeployHalt`: `INVALID_CONFIG` for a missing `--workspace` or `worker.emdash.alert_inbox`; wrangler read failures surface their own codes.
