# Brief: pages-replay

## What
dev-cf-pages-deploy tests answer Wrangler with real 4.54.0 answers:
- Both Pages Wrangler fakes answer from `data/recordings/wrangler-4.54.0/` through the shared replay helper (`.claude/skills/_shared/scripts/recording-replay.ts`). These are the offline world's generated `wrangler` bin (`test/offline-cloudflare/`) and `test/_helpers/wrangler-shim.mjs`. The offline world keeps its own state, and its REST fetch preload is unchanged, since REST is excluded under systemic structure 3a.
- Production argv covered: `--version`, `deploy --config` (first and existing Worker), `versions upload --config --tag --message`, `versions deploy <id>@100% --name --yes --message`, `deployments status --name --json` (deployed, and absent with the real 10007 answer) and `versions view <id> --name --json`.
- Fake branches with no production caller go and are not recorded: `whoami` (no caller after account-access), the offline world's `delete` branch, and the shim's `pages project list --json`, `pages project create`, `pages deploy` and `pages deployment list`. The whoami recording stays as regression evidence.
- `readActiveDeployment` treats the recorded 10007 answer as an absent Worker, so a pending first deployment reconciles (B F3, R3).
- The Pages pin stays at 4.54.0 (stub recordings 3a).

## Why
The Pages fakes claim 4.54.0 but invent answers. The offline world prints JSON for `whoami --json`, which real 4.54.0 refuses. That hid the fact that every real satellite deploy halts in preflight (#185, fixed by account-access). For an absent Worker it prints "has no deployments", where real 4.54.0 answers code 10007 (`data/recordings/wrangler-4.54.0/p1-deployments-status-absent/stderr.txt:3`). `readActiveDeployment` only matches "no deployments" (`scripts/deploy-core.ts:592`), and the pending record precedes the first deploy (`:520`, `:533`), so a crash between them makes the rerun throw.

## Done-criteria
1. Under test, every Wrangler call that Pages deploy, redeploy, reconcile and shutdown make is answered from a 4.54.0 recording. Adding a production Wrangler argv that has no recording fails `recording-missing` (deliberate break).
2. The Pages fakes answer no argv that lacks a production caller. A call to `whoami`, `delete` or any `pages ...` argv fails `recording-missing`.
3. A pending first deployment whose Worker was never created reconciles on rerun through the recorded 10007 answer and resumes. A `deployments status` failure of another kind (authentication, timeout, any other code) still halts. Shown red on the head before the repair.
4. A tagged redeploy reads its version ID from the recorded `versions upload` output, activates that ID, and reads back `deployments status` and `versions view` from recordings. A changed recorded exit code on `versions deploy` halts the run and leaves the pending record holding the uploaded version ID (deliberate break).
5. Every Pages Wrangler answer starts from a recording. A test injects a fault or a deliberate break by changing the answer inside the test, never the recording files. The one hand-written answer kept is the shim's `token:<CLOUDFLARE_API_TOKEN>` stderr that proves redaction.
