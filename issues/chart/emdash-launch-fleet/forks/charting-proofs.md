# Charting proofs

## Question

Which outside contracts and key parts do the leaves rely on, observed once at charting.

## Findings

All runs by A on 2026-11-28, main at 7197f08c06, read-only, from the framework repo root through `akrogon run-check --holder <chart>/direct -- bun <scratchpad probe>`. Identity: registry account `tamdoma-primary`, its account id and Workers Builds API token read from the process env (values never printed). Nothing written, nothing to clean up.

- P1 R2 bucket paging (`direct/check-cf-read-probes-1795883620142-50684.log`, `direct/check-cf-read-probes-2-1795883638402-53548.log`): `GET /accounts/{id}/r2/buckets` on a 10-bucket account returns all 10 with `result_info: {total_count}` and no cursor. `?per_page=1` returns `result_info.cursor` and `per_page`; `&cursor=<value>` returns the next bucket. `?per_page=9` then the cursor returns the last bucket with no `cursor`. Limits: this account never exceeds the default page; the default page size is not observed.
- P2 Service token lifetime (same log): `GET /access/service_tokens` shows two leftover framework gate tokens with `duration: "24h"` and `expires_at` = `created_at` + 24 h, so the create call's `duration` sets the lifetime. Doc: Cloudflare API reference "Create a service token" (developers.cloudflare.com, read 2026-11-28): `duration` optional, default `8760h`. Limits: no token created (a write); the default itself is doc-only.
- P3 Access answers (`direct/check-access-denial-shape-1795883647041-54724.log`): two Access-gated hosts answer an anonymous GET and a GET with made-up `CF-Access-Client-Id/Secret` identically: 302 to `tamdoma.cloudflareaccess.com` with `www-authenticate: Cloudflare-Access resource_metadata=...`. Doc: Cloudflare changelog 2026-10-02 (strict service token authentication): strict mode answers 401 or 403 to a failed service token. Limits: no host with a service-token policy was reachable, so a bad-token 401/403 was not observed.
- P4 Invocation statuses (first log): GraphQL `workersInvocationsAdaptive` grouped by `status`, 7 days, whole account: `success` 89017, `clientDisconnected` 73, `scriptThrewException` 6.
- P5 EmDash 1.0.1 source (`node_modules/emdash/src/astro/middleware/auth.ts`, `routes/api/health.ts`): non-public `/_emdash/api` routes answer their own 401 `NOT_AUTHENTICATED` without a session; `/_emdash/api/health` is public. The kit pins `"emdash": "1.0.1"` since its only commit (`git log -- .claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json`: cb905b04c1 2026-09-30). The placeholder worker answers 200 on every path (`dev-build-emdash/kit/placeholder-worker/index.ts`).

Budget: no paid call (n 0, m 0).

## Taken

A's record under full autopilot: the observations above are the charting proofs; nothing cut.
