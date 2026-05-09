# Per-Site Deploy

Run the complete deploy pipeline for one site:

```bash
bun .claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts "$ARGUMENTS"
```

This path owns account selection, preflight, project creation, deploy upload, custom-domain attachment, liveness, deploy log emission, deploy-index update, and ledger transition.
