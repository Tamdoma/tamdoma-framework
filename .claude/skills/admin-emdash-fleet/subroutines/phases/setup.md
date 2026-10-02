---
name: setup
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Create the backup bucket, lock and expire sites/, and prove the lock with a refused delete read back.
inputs:
  required:
    - key: repo_root
      type: path
      description: Client repository root holding `.spec` and the project-local wrangler.
    - key: workspace
      type: string
      description: Active workspace name for the record path.
outputs:
  - key: setup_record_path
    type: path
---

# Setup

Run once per backup bucket. Reruns are safe: an existing bucket, lock rule and expiry rule are not created again.

Run:

```bash
bun .claude/skills/admin-emdash-fleet/scripts/run-setup.ts --repo <repo_root> --workspace <workspace>
```

Steps the script runs:

1. Create the bucket when the account bucket list lacks it, then read the list again.
2. Add lock rule `backups-30d` on `sites/` with 30 day retention, then read `lock list` and parse the rule. A list that does not show it fails the run.
3. Add expiry rule `expire-31d` on `sites/` with 31 days, then read `lifecycle list` and parse the rule.
4. Lock proof on `sites/_lockproof/<ts>`: put, delete, get. Only the final get is evidence. The delete's output and exit code are never used.

Output: `<repo_root>/.spec/workspaces/<workspace>/infrastructure/fleet-setup-<ts>.json` with the parsed lock rule, expiry rule and lock proof (key, delete refused or not, get succeeded). It holds no env values.

The proof object cannot be deleted for 30 days, so the bucket cannot be deleted for 30 days either.

Halt codes (`DeployHalt`, phase `setup/*`): `EMDASH_RESOURCE_CREATE_FAILED` for any wrangler failure, a bucket missing after create, a rule missing from its list after add, or a failed proof put or get. `BACKUP_BUCKET_ENV_EMPTY` and `RUNTIME_NOT_EMDASH` (`FleetHalt`) come from `siteContext`. Halt on the first non-zero exit. Never print env values or tokens.
