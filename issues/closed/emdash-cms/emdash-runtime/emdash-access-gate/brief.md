# Brief: emdash-access-gate

## What
`dev-cf-workers-deploy` gains three things:
- Cloudflare Access calls in `cf-rest.ts`: service token create, list and delete, and Access app create, read, list and delete, with inline allow, `non_identity` and bypass policies.
- A gate library, `scripts/libraries/access-gate.ts`, that opens, proves and closes a gate. `openGate` returns the service token's client ID and secret in memory only. They are never written to disk, logged, printed or put in the gate record. Two helpers turn them into request headers: `accessHeaders(credentials)` for `fetch` and Playwright `extraHTTPHeaders`, and `emdashHeadersValue(credentials)` for the `EMDASH_HEADERS` env value of a child `emdash` CLI process.
- A CLI, `scripts/run-access-gate.ts`, with two subcommands:
  - `check`: open a gate from a plan, prove it and close it in one process. It serves the live proofs below.
  - `close`: delete the apps and token named in an open gate record and prove it by list read-back. It is the recovery path after a crashed gated run, and needs no secret.

Every open writes a gate record (app IDs, token ID, plan, proofs, times) next to the project deploy config before any gated work starts. Every created object is read back before it counts. Every deletion is proven by a list read-back.

This leaf accepts these promises to other leaves:
- L8 `emdash-launch` imports `openGate` (whole-Worker plan), `proveGate` and `closeGate`, and runs the gated launch in the same process that opened the gate. It passes `accessHeaders(credentials)` to L4's bring_up, to the Playwright setup context and to its HTTP checks, and `emdashHeadersValue(credentials)` to `site import`.
- L13 `emdash-upgrade-route` imports `pathFreezePlan(host, allowPaths, bypassPaths, adminEmail, projectConfig)`, `openGate(client, plan, recordPath)`, `proveGate` and `closeGate` for the edit freeze. L13 runs freeze through rollback in the one process that holds `credentials`. Only `closeGate`, which needs only the gate record, may run as a separate later step. No Access secret is ever written to disk. (A,B,C)

## Why
The launch needs the whole Worker closed to the public from the EmDash deploy until the import verifies. The upgrade needs admin and API paths closed while public pages and images stay open. Both are Access apps with the agency admin email and one service token. One tested implementation serves both, so neither leaf rewrites Access calls. Keeping the service-token secret in memory means no secret file can leak or be read into an agent's context.

## Done-criteria
1. `bun test .claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` passes:
   - Request bodies match the proven shapes: service token create, worker-destination app create (editor-access S2 and S6), public-path allow apps and a more specific bypass app (editor-access S5).
   - `openGate` halts with `ACCESS_READBACK_MISMATCH` when the read-back app lacks a destination or policy.
   - `closeGate` halts with `ACCESS_DELETE_UNPROVEN` when the list still shows the app or token after a delete that returned success.
   - `openGate` halts with `ACCESS_GATE_ALREADY_OPEN` when a gate record without `closed_at` exists.
   - A path-freeze plan halts with `ACCESS_FREEZE_WORKERS_DEV_ENABLED` when the project deploy config has `workers_dev_post_go_live: keep_enabled`.
   - An empty admin email halts before any call, both as a plan builder argument and as the env value named by `check --admin-email-env`. (A,C)
   - The gate record, the evidence and every captured log line contain neither the client ID nor the client secret. The test greps them for the values the fake client returned.
2. Live, `TAMDOMA` account: `run-access-gate.ts check --plan worker` on a throwaway placeholder Worker `emdash-gate-proof`. The gate record shows three results. Anonymous `GET /`, `GET /_emdash/admin/setup` and `POST /_emdash/api/setup/admin` get 302 to `*.cloudflareaccess.com`. `GET /` with `accessHeaders(credentials)` gets 200. Then the same process closes the gate, and the record shows the app and token absent from both lists.
3. Live, same account: the placeholder Worker gets the custom domain `emdash-gate-proof.tamdoma.ai`. Then `check --plan paths --allow /_emdash/admin --allow /_emdash/api --bypass /_emdash/api/media/file` runs. The record shows these results:
   - anonymous `GET /`: 200
   - anonymous `GET /_emdash/api/media/file/x`: answered by the Worker, not an Access redirect
   - anonymous `GET /_emdash/admin`, `GET /_emdash/api/manifest` and `POST /_emdash/api/content/pages`: 302 to `*.cloudflareaccess.com`
   - `GET /_emdash/admin` with `accessHeaders(credentials)`: answered by the Worker, not an Access redirect

   Then the same process closes every app and the token and proves them absent.
4. A unit test runs `run-access-gate.ts close` against a written open gate record and a fake client. It deletes the recorded app and token IDs, proves them absent by list, and sets `closed_at`, using no credentials.
5. Cleanup deletes the placeholder Worker and its custom domain. A list read-back shows both absent.
6. `bun run skills:typecheck` passes with `access-gate.ts`, `run-access-gate.ts` and `test/access-gate.test.ts` added to its file list. `hooks:typecheck` does not cover skills. (A,C)

## Credentials
- `<LABEL>_CF_ACCOUNT_ID`: the Cloudflare account ID, from the dashboard account home.
- `<LABEL>_CF_WORKERS_BUILDS_API_TOKEN`: the deploy token. It needs Access: Apps and Policies Edit and Access: Service Tokens Edit (added by the operator under My Profile > API Tokens), plus the existing Workers Scripts Edit for the placeholder Worker and its custom domain.
- `<LABEL>_EMDASH_ADMIN_EMAIL`: the agency admin email allowed through the gate. It is set per agency in the client repo `.env`. The probe identity is `hello@tamdoma.ai`. The library takes the value as an argument. The CLI reads the env named by `check --admin-email-env`, so this leaf reads no registry `emdash` block. The live runs pass `--admin-email-env TAMDOMA_EMDASH_ADMIN_EMAIL`. (A,C)
- Created at run time and held in memory only: the Access service token's client ID and secret. They are deleted with the token at close.
- Human-only prerequisite: the operator has opened Zero Trust once on the account. It is recorded before this leaf opens.
