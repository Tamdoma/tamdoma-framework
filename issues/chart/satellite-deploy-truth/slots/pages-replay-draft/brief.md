# Brief: pages-replay

## What
dev-cf-pages-deploy tests answer Wrangler with real 4.54.0 answers:
- Both Pages Wrangler fakes answer from `data/recordings/wrangler-4.54.0/` through the shared replay helper from recording-replay. These are the offline world's generated `wrangler` bin (`test/offline-cloudflare/`) and `test/_helpers/wrangler-shim.mjs`. This consumes recording-replay's helper and its copied `wrangler-4.54.0/` cases. The offline world keeps its own state, and its REST fetch preload is unchanged, since REST is excluded under systemic structure 3a.
- Production argv covered: `--version`, `whoami --json` (the real refusal, exit 1), `deploy --config` (first and existing Worker), `versions upload --config --tag --message`, `versions deploy <id>@100% --name --yes --message`, `deployments status --name --json` (deployed, and absent with the real 10007 answer) and `versions view <id> --name --json`.
- Fake branches with no production caller go and are not recorded: the offline world's `delete` branch, and the shim's `pages project list --json`, `pages project create`, `pages deploy` and `pages deployment list`.
- The Pages pin stays at 4.54.0 (stub recordings 3a).

## Why
The Pages fakes claim 4.54.0 but invent answers. The offline world prints JSON for `whoami --json`, which real 4.54.0 refuses. That hid the fact that every real satellite deploy halts in preflight (satellite-deploy-truth F1). For an absent Worker it prints "has no deployments", where real 4.54.0 answers code 10007 (report S1). Stub recordings 4a requires real answers for every production argv a fake answers and removal of fake branches with no production caller.

## Done-criteria
1. Under test, every Wrangler call that Pages deploy, redeploy, reconcile and shutdown make is answered from a 4.54.0 recording. Adding a production Wrangler argv that has no recording fails `recording-missing` (deliberate break).
2. The Pages fakes answer no argv that lacks a production caller. A call to `delete` or to any `pages ...` argv fails `recording-missing`.
3. No Pages test depends on a `whoami --json` body that 4.54.0 never prints. The account-identity check runs on recorded real answers only.
4. A tagged redeploy reads its version ID from the recorded `versions upload` output, activates that ID, and reads back `deployments status` and `versions view` from recordings. A changed recorded exit code on `versions deploy` halts the run and leaves the pending record holding the uploaded version ID (deliberate break).
5. Every Pages Wrangler answer comes from a recording or is a hand-written negative input that the handoff review kept by name.
