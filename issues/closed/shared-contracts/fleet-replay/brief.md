# Brief: fleet-replay

## What
admin-emdash-fleet checks the EmDash Wrangler pin and its tests answer Wrangler with real recorded answers:
- Each fleet command checks the project-local Wrangler against `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt` before its first Wrangler call in each project root its runner executes in. That includes the restored worktree the restore drill deploys from.
- The fleet tests answer every Wrangler call from `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/` through the shared replay helper from recording-replay. This consumes recording-replay's helper and its copied `emdash/` cases. The typed `respond` answers go.
- Production argv covered:
  - setup: `r2 bucket create`, `r2 bucket lock list|add`, `r2 bucket lifecycle list|add`, and the lock proof's `r2 object put|delete|get`;
  - backup: `d1 time-travel info --json`, `d1 export --remote --output`, `r2 object get|put`;
  - restore drill: `d1 create`, `d1 execute --remote --file ... --yes` (ordered success and the real FK-order failure), `d1 export`, `r2 bucket create`, `r2 object put`, `kv namespace create`, `deploy`, and the cleanup argv `delete --name --force`, `d1 delete -y`, `kv namespace delete --namespace-id -y`, `r2 object delete` read back by `r2 object get`, and `r2 bucket delete`;
  - health: `r2 bucket info --json`;
  - watch install: `deploy --config`.
- The FTS5 export sequence stays with emdash-fleet-snapshot, whose FTS5 export fork is open. This leaf replays only the recorded single `d1 export` argv (success and FTS5 refusal).

## Why
The fleet never checks its Wrangler version, though it runs the consumer repo's local binary (stub recordings Findings). Its tests answer Wrangler with typed strings such as `""` and "Delete complete". Stub recordings 2a binds the fleet to the EmDash pin and its recordings, and 4a names the restore drill's `d1 create`, `d1 execute` and `d1 delete` as argv that must replay real answers.

## Done-criteria
1. Every fleet command that runs Wrangler halts `WRANGLER_VERSION_MISMATCH` or `WRANGLER_NOT_INSTALLED` before its first Wrangler call in a project root other than the version check itself, read-only calls included, when that root's local Wrangler is missing or differs from the EmDash pin. (A,B) This holds for the restored worktree in the restore drill. Removing the worktree check lets a mismatched worktree deploy (deliberate break).
2. Under test, every Wrangler call made by fleet setup, register, backup, restore drill, health, alert test, watch install and both heartbeats is answered from an `emdash/` recording. Adding a production Wrangler argv that has no recording fails `recording-missing` (deliberate break).
3. A restore drill whose `d1 execute` meets the recorded real FK-order failure (exit 1, "no such table: main.media_folders") halts `EMDASH_RESOURCE_CREATE_FAILED`. It then removes every resource it created and confirms each removal by read-back.
4. Under the recorded locked delete (exit 0, "Delete complete.", object still readable), the setup lock proof reports the object as surviving from the get read-back, not from the delete exit code. The restore drill's object cleanup counts an object as gone only when the recorded get answers "The specified key does not exist."
5. Every fleet Wrangler answer starts from the recording for that argv. A test may change a recorded answer inside the test to inject a fault or a deliberate break (for example a different exit code, corrupted bytes, an unexpected error or secret-bearing output), never the recording files. (A,B)
