---
name: register
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Add the site to the fleet file and prove one backup for it, after the account backup bucket exists.
inputs:
  required:
    - key: workspace
      type: string
      description: Active workspace name. The client repo is the working directory.
    - key: EMDASH_FLEET_FILE
      type: string
      description: Environment variable holding the absolute path of the fleet file. Created when it does not exist.
outputs:
  - key: fleet_file
    type: string
  - key: backup_run_record
    type: path
---

# Register

Run with the client repo as the working directory:

```bash
bun .claude/skills/admin-emdash-fleet/scripts/run-register.ts --workspace <workspace>
```

Steps the script runs:

1. Resolve the site context and list the account's R2 buckets. When the backup bucket is absent, halt `FLEET_SETUP_MISSING`. The halt names the one-time command `admin-emdash-fleet setup`. Nothing is read or written before this check passes.
2. Read `EMDASH_FLEET_FILE`. Unset or empty halts `FLEET_FILE_MISSING`.
3. Read the fleet file, or start from an empty fleet when it does not exist. Add `{repo_root: <cwd>, workspace}` when absent, and write the file only then. Registering the same site again changes nothing. The read, add and write run under the exclusive lock file `<fleet file>.lock`, so concurrent registrations on one fleet file all survive. When the lock is not free within about 10 seconds, halt `FLEET_FILE_LOCKED` naming the lock path and age. Remove the lock file only after confirming no register is running.
4. Run `bun .claude/skills/admin-emdash-fleet/scripts/backup-site.ts --workspace <workspace>` once with the client repo as the working directory. Parse its last stdout line as the site result.
5. Read `_runner/backup/<worker>.json` back from the bucket and require `status: "ok"`. A failed run throws with the recorded error code and message.

Outputs: the fleet file at `EMDASH_FLEET_FILE` with this site listed, and the ok run record `_runner/backup/<worker>.json` in the account backup bucket. The script prints one summary line with the worker and run id.

Halt codes (`FleetHalt`): `FLEET_SETUP_MISSING`, `FLEET_FILE_MISSING`, `FLEET_FILE_LOCKED`. `BACKUP_BUCKET_ENV_EMPTY` and `RUNTIME_NOT_EMDASH` come from `siteContext`. A failed backup throws `RegisterBackupError`. Never print env values or tokens.
