# access-gate fixtures

paths-check-record.json: captured 2026-09-30 from the live TAMDOMA account path-freeze proof against emdash-gate-proof.tamdoma.ai.

Capture command:

```bash
bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts check --plan paths --admin-email-env TAMDOMA_EMDASH_ADMIN_EMAIL --allow /_emdash/admin --allow /_emdash/api --bypass /_emdash/api/media/file --project-root /tmp/emdash-gate-proof --project-config deploy.yaml --registry /tmp/emdash-gate-proof-registry.yaml
```

The record contains no client_id, client_secret, or CF-Access keys; gate credentials are redacted by construction.
