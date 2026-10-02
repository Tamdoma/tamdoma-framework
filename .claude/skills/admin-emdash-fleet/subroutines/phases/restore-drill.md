---
name: restore-drill
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Restore one backup into throwaway Cloudflare resources, prove it serves, and delete everything with read-back proof.
inputs:
  required:
    - key: workspace
      type: string
      description: Workspace name. The command runs from the client repo, which is its only other input.
  optional:
    - key: run_id
      type: string
      description: Backup run to restore, `sites/<worker>/<run_id>/`. Default is the newest successful run in the backup run record.
outputs:
  - key: restore_drill_evidence_path
    type: path
---

# Restore drill

Run with the working directory set to the client repo:

```bash
bun .claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts --workspace <workspace> [--run-id <run_id>]
```

Restoring the live database is an operator step. It is never scripted.

## Steps

1. Download the manifest and the export from the backup bucket. Without `--run-id`, the manifest key comes from `_runner/backup/<worker>.json`, which must show `status: ok`.
2. Check `git cat-file -e <deployed_commit>^{commit}` in the client repo. A missing commit halts `DEPLOYED_COMMIT_MISSING_LOCALLY` before anything is created. The script never pulls code from a remote.
3. Add a worktree at `deployed_commit` and run `bun install --frozen-lockfile`.
4. `export-tool.py reorder`, then `check`, on the downloaded export.
5. Create D1 `drill-<worker>-<ts>`, load the reordered file with `d1 execute --remote --file --yes`, re-export it, and require `export-tool.py sorted-equal` against the backup export. Failure halts `RESTORE_COMPARE_FAILED`.
6. Create R2 bucket `drill-<worker>-<ts>` and put every manifest media copy at its `storage_key`.
7. Create KV namespace `drill-<worker>-<ts>-session`.
8. Render the drill config with `renderEmdashDrillConfig` (workers.dev URL, no cron, no `send_email`) into `wrangler.jsonc` in the worktree, build with the project build command, require `assertEmdashDeployedConfig(<worktree>, EMDASH_DRILL_BINDINGS)` and no cron in the built config, then `wrangler deploy`.
9. Anonymous `GET /` must return 200. `GET /_emdash/api/media/file/<storage_key>` for the first manifest media entry must hash to the manifest sha1 (`MEDIA_HASH_MISMATCH` otherwise).
10. Read the drill Worker's settings and require no `send_email` binding.

The drill passes only when sorted-equal, the page 200 and the media sha1 all hold.

## Cleanup

Runs after success and after any failure. Order: `wrangler delete --name <drill> --force`, `d1 delete -y`, `kv namespace delete --namespace-id <id> -y`, `r2 object delete` per media key, `r2 bucket delete`, `git worktree remove --force`. Each delete is proven by a read-back, never by the command output: Worker, D1, KV and bucket by their account lists, objects by an `r2 object get` error that says the key is missing (`does not exist`, `not found`, `NoSuchKey` or `404`), the worktree by its path. The original error is rethrown when the drill failed. A resource still present after a passing drill halts `DRILL_CLEANUP_UNPROVEN`.

## Outputs

`<repo>/.spec/workspaces/<workspace>/infrastructure/restore-drill-<ts>.json`, rewritten after each resource is created so a crashed drill lists the names to clean. The final file holds the manifest summary, reorder and check results, sorted-equal statement counts, page status, media sha1 match, the drill config read-back and the cleanup read-backs. It holds no env values and no `d1 export` URLs. One summary line is printed.

## Halts

- `FleetHalt`: `DEPLOYED_COMMIT_MISSING_LOCALLY`, `RESTORE_COMPARE_FAILED` (also for a failed `reorder` or `check`), `MEDIA_HASH_MISMATCH`, `MEDIA_HASH_UNVERIFIABLE` (manifest lists no media), `DRILL_CLEANUP_UNPROVEN`.
- `DeployHalt`: a failed wrangler call, a resource missing from its list after create, a build failure, a failed entry proof, a non-200 page or media response, a cron in the built config, a `send_email` binding on the drill Worker, or an unsuccessful newest backup run.
