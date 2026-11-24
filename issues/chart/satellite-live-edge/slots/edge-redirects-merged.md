# Merged notes: edge-redirects (#855)

## Q4. What the contract keeps without a charting proof (decides the rest)

- Cut every zone write (the `always_use_https` PATCH and the www mechanism) to Off route, keep read-only checks. (A) Reason: both are live account writes, 7a forbids live zone writes at charting, no recorded reply of either exists, the Take rule cuts unproven operations (A).
- Keep the www Worker (Wrangler deploy with a custom domain is machinery that runs in production), cut only the PATCH. (B,C) C keeps the http check halting anyway, with a remediation message naming the dashboard step and zone id. B adds a rule: never ship a halting check without its setter, so the PATCH and the http half of the check stay or go together (B).
- (b) park for an operator grant. Rejected (A,B,C): holds #852 and #853 behind a human step.
- Proofs that need no write (B P1, P2; C unasked and missed option): a public request to `http://<everis domain>/` showing 301, the zone GET `permissions` array once N2 lands, a recorded PATCH reply in the everis repo. A reading: no everis or gill network folder is committed or cloned here and the intake names no domain, so P1 and the recorded-reply search cannot run from the door.

## Q3. What proves the edge

- (a) request `http://<domain>/` and `https://www.<domain>/` with redirects off, require 301 or 308 to `https://<domain>/`, halt before `live`. (A,B,C)
- Where it runs: A: halt only on first deploy, record on live redeploys. B: run only where the setter ran (first deploy), so older networks never halt. C: wire it at the same sites as `checkUrlSmoke` in `deploy-core.ts`, never in `shutdown-core.ts` or pitch deploys.
- (b) report only. Rejected (A,B,C).
- Path check: C adds one non-root path; B says the fixed script's unit test proves path and query, live check stays at two requests.

## Q1. www mechanism

- (a) script-only redirect Worker on the `www.<domain>` custom domain. (A,B,C) B: one fixed script for all sites, name derived (`<site worker name>-www`) by one shared function deploy and decommission import, no new log field. C: record `cf_www_worker_name` in `deploy_log.json`.
- (b) zone Single Redirect. Rejected under the lock (A,B,C). B MO1: take (b) whenever token scopes are touched, it grows no stock and can carry an http rule too.
- (c) `run_worker_first`. Rejected (A,B,C): every asset request runs the script and the Free plan's 100,000 a day cap answers 429 past it.
- Missed option (C): static-assets-only `_redirects` Worker on www with `/* https://<domain>/:splat 301`. B and A: domain-level redirects in `_redirects` are unsupported (A: paths only).

## Q2. Owner

- (a) deploy, first deploy (`priorState` not `live`). (A,B,C) B: `versions upload` never attaches routes, so first deploy is the only place triggers change. C: run edge setup before the site Worker activates so crash reconcile needs no new field.
- (b) domain-ready. Rejected (A,B,C): GET-only contract, no Wrangler runner.

## Evidence

- `url-smoke` `emittedPageUrls` builds https apex URLs only (A,B,C). `renderWorkersStaticAssetsConfig` is assets only, `customDomains: [run.domain]` (A,B,C).
- Custom Domains page: a Worker on the apex does not get www requests, Cloudflare recommends a redirect rule plus proxied www record, custom domains create DNS and certificates (A,B,C).
- Single Redirect API needs Single Redirect Edit (A,B,C). #855: everis ruleset read 403 (intake, unverified).
- Always Use HTTPS is zone-wide, 301, `PATCH /zones/{zone_id}/settings/always_use_https`, Zone Settings Write or Workers Routes Write (B,C).
- No recorded wrangler deploy or PATCH reply in the repo (B for PATCH, A reading 2026-11-24 for both).

## Pitfalls and what removes them

- Quota counts one script per site: count two on first deploy (B R1, C 2).
- Name over 63 characters: derive and check in preflight (B R2, C 1).
- www host taken (CNAME, hand Worker): Wrangler fails, named operator step (B R3).
- Decommission leaves www DNS or certificate: unknown, same as apex today (B R4, C 5).
- `run-delete-worker.ts` releases the hosting ledger: the www delete omits `hosting_network_key` (B R5). C: teardown must read both names.
- Always Use HTTPS is zone-wide, so on an `existing` zone it changes other hostnames (B R7, NQ3).
- www unresolved counts as failed with a reason, not a crash (A). Settle www through its own DoH lookup, not apex addresses (C).
- `pinnedFetch` on http: probe or omit `tls` for http (B R13, C 2). B reads the code as scheme-preserving.
- Check on every deploy blocks older networks forever (B R10, A).

## Where slots differ

- Q4: A cuts both writes. B and C keep the www Worker as existing machinery. B couples the http check to the PATCH. C keeps the http check halting with the PATCH cut.
- Q3 placement: A records on live redeploys, B runs only where the setter ran, C wires beside every `checkUrlSmoke` call in deploy.
