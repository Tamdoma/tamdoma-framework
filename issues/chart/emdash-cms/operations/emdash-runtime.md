# Operations: emdash-runtime

Paths below are relative to `https://api.cloudflare.com/client/v4/accounts/{account_id}` unless stated otherwise. Fork citations are `issues/chart/emdash-cms/forks/<fork>.md`, section `## Probes`. "Existing" means the framework already makes this call today.

## emdash-deploy-profile

| Operation | Proof |
|---|---|
| `GET /workers/scripts` (permission read, Worker tag) | deploy-runtime P0 (200), S5 (Worker `tag`) |
| `GET /d1/database` and `GET /d1/database/{id}` (permission read, ID read-back) | deploy-runtime P0 (200), S5 (`GET /d1/database/{id}` 200) |
| `GET /r2/buckets` (permission read, bucket read-back) | deploy-runtime P0 (200) |
| `GET /access/apps`, `GET /access/service_tokens` (permission read) | deploy-runtime P0 (200) |
| `GET /storage/kv/namespaces` (permission read, KV ID read-back) | deploy-runtime S5 (200) |
| `GET https://api.cloudflare.com/client/v4/zones?name=<zone>` (sender domain's zone) | deploy-runtime S5 (200) |
| `GET https://api.cloudflare.com/client/v4/zones/{zone}/email/sending/subdomains` (sender check and Email Sending permission read) | deploy-runtime S5 (200, lists `sendemail.tamdoma.ai` enabled) |
| `GET /subscriptions` (Workers Paid and Images Paid check) | deploy-runtime S11 (200 after the operator added Billing Read, `workers_paid` and `images_v2_basic` both `Paid`). deploy-runtime S5 is the 403 without it. (A) |
| `wrangler --version` from `<project>/node_modules/.bin` (pin check 4.143.1) | deploy-runtime S5 (4.143.1) |
| `wrangler deploy --dry-run --outdir <tmp>` (compressed size) | deploy-runtime S5 (4087.16 KiB gzip) |
| `wrangler d1 create <name>` | deploy-runtime S2 Cloudflare resources ("created", prompt falls back to "no") |
| `wrangler r2 bucket create <name>` | deploy-runtime S2 Cloudflare resources |
| `wrangler kv namespace create <title>` | deploy-runtime S2 EmDash deploy, second try |
| `astro build` via the project build script, then read `.wrangler/deploy/config.json` and `dist/server/wrangler.json` | deploy-runtime S2 Cloudflare resources |
| `wrangler deploy` from the project root with no `--config` | deploy-runtime S2 EmDash deploy, second try |
| `wrangler deploy` with `send_email: [{name: "EMAIL"}]` | deploy-runtime S2 Cloudflare resources (`send_email` binding in the build). The missing-binding failure is deploy-runtime S5 `send_email` binding. |
| `wrangler secret put <NAME>` with the value on stdin | deploy-runtime S2 EmDash deploy, second try |
| `wrangler secret list` (read-back) | deploy-runtime S2 EmDash deploy, second try |
| `GET /workers/scripts/{name}/deployments` (active version) | deploy-runtime S2 first and second try, S5 |
| `GET /workers/scripts/{name}/settings` (bindings, vars, `EMDASH_SITE_URL` read-back) | deploy-runtime S5 (200, bindings, placement, vars) |
| git commit, push and remote head check of `wrangler.jsonc` (existing `commitExactFiles`, `pushProductionBranch`, `verifyRemoteProductionCommit`) | deploy-runtime S8 (`pushProductionBranch` and `verifyRemoteProductionCommit` with the token remote, head verified). (A,B) |
| `GET /builds/workers/{worker_tag}/triggers` (trigger audit) | deploy-runtime S5 (200) |
| `GET` and `PATCH /builds/triggers/{trigger_uuid}/environment_variables` `{SITE: {value, is_secret: false}, BUN_VERSION: {value, is_secret: false}}` in one body | deploy-runtime S8 (one PATCH with both keys, read-back shows both). (A,B) |
| `POST /builds/triggers/{trigger_uuid}/builds` `{branch}` and `GET /builds/builds/{build_uuid}` | deploy-runtime S5 (build to `success` in about 48 s) |
| `DELETE /builds/triggers/{trigger_uuid}` (preview trigger off), then `GET /builds/workers/{worker_tag}/triggers` read-back | operations S10 (200, then 0 triggers) (A,B,C) |
| `GET https://<worker>.<subdomain>.workers.dev/` with a 120 s first-response budget | deploy-runtime S2, "First request after deploy" |
| `GET https://<worker>.<subdomain>.workers.dev/_emdash/admin/setup` (no siteUrl refusal) | deploy-runtime S3 setup precondition |
| Go-live: push `wrangler.jsonc` with `vars.EMDASH_SITE_URL` set to the domain and `routes` `custom_domain: true`, then Builds deploy | deploy-runtime S4 Build 2 |
| Go-live: DoH `GET https://cloudflare-dns.com/dns-query?name=<host>&type=A` (existing `domain-readiness.ts`) | deploy-runtime S5 (A records returned), S4 NXDOMAIN rule |
| Go-live: workers.dev returns 404 with routes set, unless `workers_dev: true` | deploy-runtime S4, S5 |
| Cleanup: `DELETE /workers/scripts/{name}`, `DELETE /d1/database/{id}`, `DELETE /r2/buckets/{name}`, `DELETE /storage/kv/namespaces/{id}`, then list read-back | operations S10 (A,B,C) |
| Cleanup: GitHub `DELETE /repos/{owner}/{repo}`, then `GET /repos/{owner}/{repo}` 404 read-back | operations S10 (204, then 404) (A,B) |

## emdash-access-gate

| Operation | Proof |
|---|---|
| `POST /access/service_tokens` `{name, duration: "24h"}` | editor-access S2, S6 |
| `POST /access/apps` `{type: "self_hosted", destinations: [{type: "worker", worker_id}], policies: [allow email, non_identity service token]}` | editor-access S2, S6 |
| `GET /access/apps/{id}` (read back destinations and policies) | editor-access S2, S6 |
| `POST /access/apps` with `destinations: [{type: "public", uri: "<host>/_emdash/admin"}]` and `"<host>/_emdash/api"` (path-scoped allow) | editor-access S5 |
| `POST /access/apps` on `<host>/_emdash/api/media/file` with a `bypass` policy `include: [{everyone: {}}]` | editor-access S5 |
| `GET /access/apps` and `GET /access/service_tokens` (list read-back) | editor-access S3 gate removal, S5, verification S5 |
| `DELETE /access/apps/{id}` | editor-access S3 gate removal (202), S5, verification S5 |
| `DELETE /access/service_tokens/{id}` | editor-access S3 gate removal (200), S5, verification S5 |
| Anonymous `GET /`, `GET /_emdash/admin/setup`, `POST /_emdash/api/setup/admin` get 302 to `*.cloudflareaccess.com` (worker gate) | editor-access S2, S6 |
| `GET /` with `CF-Access-Client-Id` and `CF-Access-Client-Secret` gets 200 (worker gate) | editor-access S2 |
| Service-token headers as Playwright `extraHTTPHeaders` | editor-access S6 |
| Service-token headers as `EMDASH_HEADERS` for the `emdash` CLI | verification S5 |
| Path freeze: anonymous `/` 200, `/_emdash/admin` 302 to Access, `GET /_emdash/api/manifest` 302, `POST /_emdash/api/content/pages` 302, media file passes (bypass). Service token on `/_emdash/admin` reaches EmDash. | editor-access S5 |
| Placeholder Worker `wrangler deploy` with `routes: [{pattern, custom_domain: true}]` through `createWranglerRunner(account, dryRun, projectRoot)` with the deploy token | deploy-runtime S9 (project-local `node_modules/.bin/wrangler` 4.143.1 run in the project folder with the build token, domain `service` read back). This is the runner form L4 criterion 4 specifies. (A,B) |
| `GET /workers/domains` (custom domain read-back) | deploy-runtime S5 (200) |
| Cleanup: `DELETE /workers/domains/{id}`, `DELETE /workers/scripts/{name}`, then `GET /workers/domains` and `GET /workers/scripts` read-back | deploy-runtime S9 (both 200, both absent on read-back) (A,B) |
