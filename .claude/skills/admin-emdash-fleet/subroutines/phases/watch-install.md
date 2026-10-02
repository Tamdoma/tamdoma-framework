---
name: watch-install
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Deploy the emdash-fleet-watch Worker to the site account and prove it runs on its cron.
inputs:
  required:
    - key: workspace
      type: string
      description: Workspace of a client repo on the target account. The command runs from the client repo, which supplies the project-local wrangler and the account env.
outputs:
  - key: watch_installed
    type: boolean
---

# Watch install

One-time install per account. The watch Worker reads the backup bucket's queued alerts and sends them through its send_email binding; it has no HTTP route.

Run with the working directory set to a client repo on the target account:

```bash
bun .claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts --workspace <workspace>
```

## Steps

1. Resolve the workspace's site context for the account and backup bucket, and the registry account's sender domain.
2. Render `wrangler.jsonc` into a temp dir: name `emdash-fleet-watch`, main the kit's `fleet-watch/worker.ts`, R2 binding `BACKUP` on the backup bucket, `send_email` binding `ALERT`, vars `FROM_EMAIL` (`alerts@<sender domain>`) and `FROM_NAME` (`<account label> alerts`), cron `*/10 * * * *`, `workers_dev: false`.
3. Deploy with the client repo's project-local wrangler through `deploy --config`.
4. Read back `GET /workers/scripts/emdash-fleet-watch/settings` (the ALERT send_email and BACKUP r2 bindings must be present), the subdomain endpoint (`workers.dev` must be off) and `GET /workers/scripts/emdash-fleet-watch/schedules` (the `*/10 * * * *` cron must be listed).
5. Poll GraphQL `workersInvocationsAdaptive` every 60 s for up to 60 minutes until the first cron invocation appears; the first run after a deploy can lag.

## Outputs

- One line reporting the observed wait for the first invocation.

## Halts

- `WatchInstallError`: a read-back is missing the ALERT or BACKUP binding, `workers.dev` is enabled, the cron is absent, or no invocation appeared within 60 minutes. The error message names the failed read-back.
- `DeployHalt`: `INVALID_CONFIG` for a missing `--workspace` or a registry entry without `emdash.email_sender_domain_env`, `EMDASH_SENDER_DOMAIN_INVALID` when that env is unset, `WRANGLER_NOT_INSTALLED` or `WRANGLER_DEPLOY_FAILED` for the deploy.
