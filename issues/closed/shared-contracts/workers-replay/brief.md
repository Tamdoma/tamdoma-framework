# Brief: workers-replay

## What
dev-cf-workers-deploy tests answer Wrangler with real recorded answers:
- Every Wrangler process call in the Workers deploy tests is answered by the shared replay helper from recording-replay. Standard deploys read `data/recordings/wrangler-4.143.1/standard/` and EmDash deploys read `data/recordings/wrangler-4.143.1/emdash/`. This consumes recording-replay's helper and its copied `standard/` and `emdash/` cases.
- The Bun.spawn fakes that answer Wrangler with `{}` or with typed text go for Wrangler argv. Today these are `installWranglerDeploySuccess`, the Wrangler half of the bring-up and upload spawn stubs, and the EmDash profile `installSpawnStub` for Wrangler argv. Calls to git, openssl and build commands keep their current handling.
- Production argv covered: `--version`; EmDash `d1 create`, `kv namespace create` (success and the real 10000 denial), `r2 bucket create`, `deploy --dry-run --outdir`, `deploy` and `secret put`; standard `r2 bucket create`, `r2 bucket lifecycle list` (new bucket and configured), `r2 bucket lifecycle add` and `deploy --config`.
- The go-live custom-domain attach `deploy --config <temp>` has no recording, because custom domains were outside the capture grant. It keeps its typed answer, labelled as the unrecorded exception, until a custom-domain capture is approved (handoff review 3a).

## Why
The Workers tests answer `{}` to every Wrangler call (stub recordings Findings), so a flow passes whatever Wrangler really prints. Stub recordings 1a says the shared replay helper replaces the Workers Bun.spawn `{}` fake, and 4a says every production argv a fake answers has real recordings and an unrecorded argv fails.

## Done-criteria
1. Under test, every Wrangler call made by standard bring-up, EmDash bring-up, EmDash preflight and upload bucket setup is answered from a recording of the matching pin directory. Adding a production Wrangler argv that has no recording fails `recording-missing` (deliberate break).
2. EmDash allocation that meets the recorded real KV denial (exit 1, "Authentication error [code: 10000]") halts `EMDASH_TOKEN_PERMISSION_MISSING` naming `kv`, and makes no later Cloudflare change.
3. Upload bucket setup on the recorded new-bucket lifecycle list adds the expiry rule exactly once. On the recorded configured list it adds nothing. The default multipart abort rule a new bucket already carries is never taken for the expiry rule.
4. The EmDash bundle check reads its gzip size from the recorded real dry-run output and passes within the cap. A changed recorded exit code on `deploy` makes EmDash bring-up halt `WRANGLER_DEPLOY_FAILED` (deliberate break).
5. No Workers test answers a Wrangler argv with `{}`. Every Wrangler answer starts from the recording for that argv. A test may change a recorded answer inside the test to inject a fault or a deliberate break (for example a different exit code, corrupted bytes, an unexpected error or secret-bearing output), never the recording files. The go-live custom-domain attach, which has no recording, keeps a typed answer labelled as unrecorded. (A,B,C)
