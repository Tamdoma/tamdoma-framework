# Blind fork notes (Slot C): `edge-redirects`

Scope: `#855` — ensuring deployed satellites redirect `http://` and `www.` permanently to the canonical `https://<domain>/` apex, checked before `live`, within current token scopes and charting proof constraints.

---

## Q1: How does a deployed satellite send `https://www.<domain>/` to `https://<domain>/` with a permanent redirect?

### 1. Pick, reason, and cost

**Pick: (a)** — Deploy a second, minimal redirect Worker per site bound to `www.<domain>` (`custom_domain: true`) through the existing Wrangler runner using the token deploy already holds (`#worker:edit`, `#dns_records:edit`); record its name (e.g., `cf_www_worker_name`) in `deploy_log.json`, account for it in deploy quota preflight, and delete it alongside the site Worker in decommission (`teardown-core.ts` / `run-delete-worker.ts`).

**Systems reasoning (loops, stocks, flows):**
- **Protects the apex's unlimited free static-assets architecture.** Cloudflare Workers Static Assets serves matched static files free and unlimited—zero Worker invocations. Keeping the apex site Worker pure static assets (`renderWorkersStaticAssetsConfig`, no script, no `run_worker_first`) isolates the apex from Cloudflare's Free-plan 100,000 requests/day Worker ceiling (Error 1027 / HTTP 429). Only `www` traffic hits the redirect Worker, and `shutdown-core.ts` (Stage-1 link removal/restore) plus `versions upload` redeploys of the site Worker remain untouched.
- **Works today with existing tokens and proven machinery (Signpost 7a).** On `everis-milpitas-ca-2026-11`, deploy tokens held `#zone_settings:edit`, `#worker:edit`, and `#dns_records:edit`, returned 403 on zone dynamic redirect rulesets, and already proved that a per-account redirect Worker on `www.<domain>` answers 301 on 5 of 5 sites. Using Wrangler `custom_domain: true` automatically creates the proxied `AAAA 100::` DNS record and provisions the edge certificate—zero custom DNS API code.
- **Closes the decommission stock leak #855 warned about.** Hand-made `www` Workers were invisible to teardown; recording `cf_www_worker_name` as an optional nullable field in `deploy_log.json` and teaching `teardown-core.ts` + `run-delete-worker.ts` to delete both Workers ensures clean retirement *and* leaves a backward-compatible path to drop the second Worker later if tokens ever gain `Dynamic URL Redirects Write`.

**Cost and what it could break or invite later:**
- **Doubles the Worker stock per site** (2 Workers per site instead of 1): doubles consumption against `assertProjectQuota` (default `hardLimit: 25`, Cloudflare Free limit `100` Workers/account—low pressure on 1-site-per-account fresh networks, relevant on shared accounts) and adds a second Wrangler deploy + second teardown delete per site.
- **Worker name length limit (63 chars):** Naively appending `-www` to a 61–63 char `<network_id>-<site_id>` exceeds Cloudflare's 63-char Worker name limit (`deploy-log.schema.json` `maxLength: 63`).
- **Custom Domain deletion residue (platform quirk):** Cloudflare's docs note that deleting a Worker/Custom Domain does *not* automatically delete its generated Advanced Certificate, and community reports show deleting a Worker without unbinding its Custom Domain can occasionally leave read-only `AAAA 100::` DNS records (this already applies to the apex site Worker; `(a)` adds a second custom domain binding to the same path).
- **Couples deploy and decommission:** `teardown-core.ts:651` currently derives `workerNameForSite` from `network-config.json` rather than `deploy_log.json`, and `run-delete-worker.ts` releases the hosting ledger after deleting a single Worker—both must be updated together or `www` Workers will leak on teardown.

### 2. Rejected options

- **(b) Zone Single Redirect rule (`http_request_dynamic_redirect`) + proxied `www` DNS record:**
  - *Architecturally cleaner long-term, but blocked today:* Cloudflare's own Custom Domains docs recommend Single Redirect + proxied `AAAA 100::` for `www -> apex`, and it avoids a second Worker stock entirely. **However**, it requires `Dynamic URL Redirects Write` token scope, which returned **403** on `everis` (#855). Adopting `(b)` violates Signpost 7a ("with the token it already holds"), forces manual token re-scoping across every Cloudflare account in the hosting pool, and introduces two unproven Cloudflare write APIs (`dns_records` POST + `rulesets` PUT) that cannot be proved while N2 is pending and live zone writes are forbidden.
- **(c) Add a `main` script + `www` custom domain + `run_worker_first: true` to the site Worker:**
  - *Severe billing/availability regression:* Cloudflare's official docs (`workers/static-assets/billing-and-limitations/`) explicitly state that with `run_worker_first`, **every** request to the apex site (HTML, CSS, JS, images, bots) invokes the Worker script, counts against the Free plan's 100,000/day limit, and returns **429 / Error 1027** instead of falling back to static assets when exceeded. Trading unlimited free static serving for a daily outage cliff across every satellite site just to redirect `www` is a structural downgrade.
  - *High blast radius in repo code:* Forces `ASSETS` binding + `main` script generation into `renderWorkersStaticAssetsConfig`, touching `deploy-core.ts` (`versions upload` redeploys), `shutdown-core.ts` (Stage-1 link removal/restore), and pitch deploys. *(Note: `(c)` could theoretically redirect `http://` in JS too without `always_use_https`, but still pays the per-asset Worker invocation tax on every request.)*

### 3. Evidence

| Tier | Source | Date | Finding |
|---|---|---|---|
| `better-than-training` (inspected code) | `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (`renderWorkersStaticAssetsConfig`), `dev-cf-pages-deploy/scripts/deploy-core.ts`, `scripts/shutdown-core.ts` | 2026-11-24 | Satellite sites deploy as static-assets-only Workers (`customDomains: [run.domain]`, no `main` script); `shutdown-core.ts` re-renders the same config during Stage-1 link removal/restore. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (`assertProjectQuota`), `data/deploy-log.schema.json` | 2026-11-24 | `assertProjectQuota` projects `+1` script (not `+2`); `deploy-log.schema.json` enforces `additionalProperties: false` and `cf_worker_name` `maxLength: 63`. |
| `better-than-training` (inspected code) | `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` (`workerNameForSite`, `buildCfWorkerDeleteHandoff`, `runStage2`) & `scripts/run-delete-worker.ts` | 2026-11-24 | `teardown-core.ts` reads only credentials from `deploy_log.json` (not worker name), deletes one Worker per site, and `run-delete-worker.ts` immediately releases the hosting-ledger row. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ (updated Nov 12, 2026) & https://developers.cloudflare.com/workers/platform/limits/ | 2026-11-24 | Static asset requests are free and unlimited; `run_worker_first` invokes the Worker on every matching request, counts toward the 100,000/day Free limit, and returns 429/Error 1027 without falling back to assets. Free plan allows 100 Workers/account. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ | 2026-11-24 | Custom Domains automatically create DNS records and certificates; recommends Single Redirect + `AAAA 100::` for `www -> root`; warns Advanced Certificates are not auto-deleted on Custom Domain removal. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-api/ | 2026-11-24 | Creating/editing zone `http_request_dynamic_redirect` rulesets requires `Dynamic URL Redirects Write` (or equivalent Rulesets write) permission. |
| `operator` | `INTAKE.md` (#855) & `forks/signposts.md` (Signpost 7a, 8a; N2 pending) | 2026-11-23 | On `everis-milpitas-ca-2026-11`, deploy tokens held `#zone_settings:edit`, `#worker:edit`, `#dns_records:edit`, returned 403 on dynamic redirect ruleset, and per-account `www` redirect Workers answered 301 on 5/5 sites. |

### 4. Pitfalls and removals

1. **`www` Worker name exceeds Cloudflare's 63-character limit.**
   - *Removal (part of option):* Derive `cf_www_worker_name` through a helper shared with `renderProjectName` that guarantees `<= 63` chars (e.g., truncate base to 59 chars or hash-suffix + `-www`, deterministic and collision-free).
2. **`assertProjectQuota` undercounts by 1 on first deploy.**
   - *Removal (part of option):* Check both `run.projectName` and `run.wwwWorkerName` against `projectList` so `projected` adds `+2` when neither exists (or `+1` if one already exists).
3. **Decommission leaks the `www` Worker or releases the hosting ledger early.**
   - *Removal (part of option + done-criterion):* Record `cf_www_worker_name: string | null` as an optional field in `deploy_log.json` (`deploy-log.schema.json` + `contracts.ts`, keeping older logs valid in `cast-satellite-status-report`). Update `teardown-core.ts` to read `cf_www_worker_name` (and `cf_worker_name`) from `deploy_log.json` and pass both to `run-delete-worker.ts` (or delete `cf_www_worker_name` before releasing the hosting ledger), treating 404/10007 as `already_absent`.
4. **Redirect Worker fails to preserve path and query string (or uses 302 instead of 301).**
   - *Removal (part of option + done-criterion):* Script constructs `const u = new URL(request.url); u.protocol = "https:"; u.hostname = "<apex>"; return Response.redirect(u.toString(), 301);` (3 lines, preserves exact pathname + search, 301 permanent) and unit-test root + subpath + query string.
5. **Orphaned read-only `AAAA 100::` DNS record if Worker is deleted without unbinding Custom Domain.**
   - *Removal (probe before handoff / follow-up):* Note as an existing Workers Custom Domain teardown behavior (applies to apex too); if ever observed on teardown, unbind custom domains before `DELETE /workers/scripts/{name}`.

### 5. Unasked questions and missed options

- **Missed option (stronger variant of `a`):** A **static-assets-only `_redirects` Worker** on `www.<domain>` whose asset directory contains a single `_redirects` file: `/* https://<domain>/:splat 301`. Cloudflare's official Workers Static Assets Redirects docs (`https://developers.cloudflare.com/workers/static-assets/redirects/`, read 2026-11-24) state that `_redirects` supports `/* https://.../:splat 301` and "Redirects are always followed, regardless of whether or not an asset matches the incoming request." That variant uses the exact existing `renderWorkersStaticAssetsConfig` (zero JS script, zero Worker invocations even under `www` bot storms, immune to 100k/day limits). *Caveat requiring a quick probe before adopting:* confirm Wrangler 4.54.0 accepts an assets dir containing only `_redirects` and whether `_redirects` preserves arbitrary `?query=string` on splat redirects (the docs mark query-parameter *matching* unsupported without explicitly confirming query pass-through).
- **Unasked question:** Should account-pool onboarding add `Dynamic URL Redirects Write` to newly minted Cloudflare tokens going forward? Doing so costs zero code today and unlocks migrating from `(a)` to `(b)` later, retiring the second-Worker stock completely.

---

## Q2: Which step owns zone HTTPS (`always_use_https` on) and the `www` redirect, and when does it run?

### 1. Pick, reason, and cost

**Pick: (a)** — Deploy (`dev-cf-pages-deploy`), on the first deploy of a site (`priorState === "domain_ready"`, not on `live` redeploys), before activating the site Worker and before liveness, using the token it already holds.

**Systems reasoning (loops, stocks, flows):**
- **Clean ownership boundary (serving edge belongs to deploy, acquisition belongs to purchase).** `dev-cf-domain-purchase/scripts/domain-ready.ts` is strictly GET-only (one `GET /zones` + one NS lookup), has zero Wrangler dependency, no Worker naming, no quota tracking, and no `deploy_log.json`. `dev-cf-pages-deploy` already owns every serving-edge asset: Wrangler runner, Worker names, quota preflight, `deploy_log.json`, liveness, and `url-smoke`. Keeping both Workers and edge HTTPS in deploy keeps one site's serving edge under one roof.
- **Covers `existing`-mode and `new`-mode domains uniformly.** `existing` domains skip `purchase-domains.ts` completely and only adopt their zone read-only; putting edge setup in deploy guarantees identical HTTPS + `www` behavior regardless of how the domain entered the ledger.
- **Ordering before site-Worker activation makes crash reconciliation (`deploy_pending.json`) free.** In `deploy-core.ts:579-605`, if edge setup (`www` Worker + `always_use_https` once enabled) runs on `priorState === "domain_ready"` *before* `deployWorker` activates the site Worker and records `uploaded_version_id`, then any crash during or after site-Worker activation can reconcile via `reconcilePendingSite` → `finishActivatedDeploy` with the guarantee that edge setup already ran—zero extra state fields in `deploy_pending.json`.

**Cost and what it could break or invite later:**
- Because it runs only on first deploy (`priorState === "domain_ready"`), a live site whose zone setting or `www` Worker is later manually broken in the Cloudflare dashboard won't self-heal on a `versions upload` redeploy—though Q3a will catch the breakage loudly if live checks run on redeploys.
- First deploys on `everis`-style pre-existing live networks (Signpost 8a: not migrated) remain untouched.

### 2. Rejected options

- **(b) Purchase's `domain-ready.ts` when the zone first reads active:**
  - *Breaks a clean read-only contract:* `per-network.md:51` explicitly defines `domain-ready.ts` as GET-only ("sends only GET requests to Cloudflare. It never registers, never spends and makes no zone"). Making it mutate zone settings and deploy a Worker via Wrangler collapses the separation between purchase and deploy.
  - *Splits one site's Workers across two skills:* Forces `dev-cf-domain-purchase` to import Wrangler, Worker naming templates, Worker quota checks, and write Worker names into `purchase_log.json` while `dev-cf-pages-deploy` writes the apex Worker name into `deploy_log.json`—splitting decommission's source of truth across two logs.
  - *Cannot verify the edge at purchase time:* Before deploy, the apex Worker does not exist yet, so `domain-ready.ts` cannot smoke-test that `http://` and `www.` actually land on the live canonical apex.

### 3. Evidence

| Tier | Source | Date | Finding |
|---|---|---|---|
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts` & `subroutines/phases/per-network.md` | 2026-11-24 | `domain-ready.ts` performs only `GET /zones` + NS lookup, holds no Wrangler runner, and has no Worker naming or quota logic. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`runSingleSiteDeploy`, `reconcilePendingSite`, `finishActivatedDeploy`) | 2026-11-24 | First deploy (`priorState === "domain_ready"`) runs `deployWorker` (`wrangler deploy`), while live redeploys (`priorState === "live"`) run `versions upload` + `versions deploy` (which cannot attach custom domains). |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` & `domain-ready.ts` | 2026-11-24 | `existing`-mode sites bypass `purchase-domains.ts` and only read-only adopt the zone in `domain-ready.ts`. |
| `operator` | `forks/signposts.md` (Signpost 7a, 8a) & `INTAKE.md` (#855) | 2026-11-23 | Signpost 7a assigns HTTPS + `www` redirect + checks to deploy with its existing token; Signpost 8a scopes to new walks only. |

### 4. Pitfalls and removals

1. **Non-idempotent rerun after a first-deploy crash before site Worker activation.**
   - *Removal (part of option):* `wrangler deploy` on the deterministic `cf_www_worker_name` and `PATCH always_use_https: "on"` are both idempotent; running them before `deployWorker` means a crash-and-rerun safely re-applies both without duplicating resources.
2. **Pitch deploys (`runPerPitchDeploy`) must NOT create a `www` redirect Worker or touch zone HTTPS.**
   - *Removal (part of option + done-criterion):* Scope edge setup strictly inside satellite `runSingleSiteDeploy` (never `runPerPitchDeploy`, which deploys to `workers.dev` or subfolders on shared hosts).
3. **`dry_run: true` must not invoke live zone PATCH or real Wrangler deploys.**
   - *Removal (done-criterion):* Follow `run.dryRun` (Wrangler runner already stubs on `dryRun`, and any future `always_use_https` PATCH must skip on `dryRun`).
4. **Zone ID lookup when `always_use_https` is later enabled.**
   - *Removal (part of option):* `purchase_log.json` already records `zone.id` (`domain-ready.ts:195`), and `deploy-core.ts:159` already reads `purchase_log.json` (`readDomainPurchaseLog`)—so `always_use_https` won't even need an extra `GET /zones` lookup when its leaf lands!

### 5. Unasked questions and missed options

- **Unasked question:** On a `live` redeploy of a site that *should* already have `www` + HTTPS, what happens if Q3a fails because someone turned off `always_use_https` or deleted the `www` Worker out-of-band? Halting with a clear error message naming the missing redirect is right, and having a documented operator recovery (or allowing first-deploy repair when `cf_www_worker_name` is absent) avoids stranding a redeploy.
- **Missed option:** Run `www` Worker deployment only when `priorState === "domain_ready"` *or* `priorLog?.cf_www_worker_name == null` (still skipping on normal redeploys where `cf_www_worker_name` is already recorded). That keeps normal redeploys zero-overhead while self-healing if a site is ever retried after partial setup.

---

## Q3: What proves the edge at deploy?

### 1. Pick, reason, and cost

**Pick: (a)** — Extend the deploy's live verification (after liveness / alongside `url-smoke`) to request `http://<domain>/` and `https://www.<domain>/` with `redirect: "manual"` and require a permanent redirect (`301` or `308`) whose resolved `Location` equals `https://<domain>/` (plus one non-root path check on `www` to prove path preservation). Either failing halts the deploy before transitioning the site to `live`.

**Systems reasoning (loops, stocks, flows):**
- **Installs the missing balancing feedback loop.** #855 shipped broken on 5 of 5 sites precisely because `liveness` and `url-smoke` only checked `https://<domain>/` and emitted apex URLs, allowing unredirected `http://` (200) and dead `www.` (NXDOMAIN) to enter the `live` stock silently. Halting before `transitionToLive` prevents broken edge states from ever being certified `live`.
- **Tests real observable edge behavior, not internal configuration assumptions.** Checking the public HTTP/HTTPS responses end-to-end catches every failure mode in one check: missing DNS, unprovisioned `www` TLS cert, wrong SSL mode (`Off`), `always_use_https: off`, misconfigured redirect Worker, or redirect loops/302s.

**Cost and what it could break or invite later:**
- **Additional DNS/TLS settle time at deploy:** `www.<domain>` is a newly attached Custom Domain whose DNS record and TLS certificate propagate asynchronously after `wrangler deploy`, adding a few seconds (bounded by existing settle/retry settings) to first deploy.
- **Hard interaction with Q4a (critical!):** If Q4a cuts the `always_use_https` PATCH to Off route while Q3a halts on `http://<domain>/` answering 200, then every new zone whose Cloudflare default has `always_use_https: off` will halt at Q3a until the operator enables Always Use HTTPS manually (or the Off-route leaf lands). That is fail-closed and matches #855's expected behavior ("or the deploy reports that it does not"), *provided* the halt message gives exact dashboard/API remediation.
- **Emergency teardown hazard if applied blindly to `shutdown-core.ts`:** Stage-1 shutdown (`link-removal-only`) calls `checkLiveness` and `checkUrlSmoke` (`shutdown-core.ts:222-223`) on older live sites (including pre-fix sites). If edge-redirect checks ran inside `checkUrlSmoke` unconditionally, a legacy site with `always_use_https: off` could block emergency client-link removal during teardown!

### 2. Rejected options

- **(b) Report only (record answers in `deploy_log.json` and let the site go `live`):**
  - *Broken feedback loop:* Nobody audits passing deploy logs on a 10-site automated run. Allowing a site with `http://` answering 200 or `www.` refusing connections to become `live` and exit `DONE` guarantees the defect re-enters production silently—reproducing #855 under a prettier log.

### 3. Evidence

| Tier | Source | Date | Finding |
|---|---|---|---|
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` (`emittedPageUrls`, `checkUrlSmoke`) | 2026-11-24 | Only requests URLs emitted in `dist/` (all `https://<domain>/...`), pinned to apex `addresses`; never requests `http://` or `www.`. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (`resolveLivenessAddresses`, `checkLiveness`) & `_shared/libraries/cf-transport/transport.ts` (`pinnedFetch`) | 2026-11-24 | Liveness settles only `run.domain` via DoH (A records, type 1) with retries for DNS/TLS propagation. `pinnedFetch` sets `Host` header and replaces hostname with IP while passing `tls: { serverName }`. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (lines 222-223) & `scripts/deploy-core.ts` (`maybeHashIdenticalUpdate`, `runPerPitchDeploy`) | 2026-11-24 | `shutdown-core.ts` and `maybeHashIdenticalUpdate` call `checkUrlSmoke`; `runPerPitchDeploy` calls `checkLiveness`. Edge redirect checks must NOT leak into pitch deploys or block Stage-1 link-removal teardown. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/ | 2026-11-24 | Confirms Always Use HTTPS redirects all `http://` requests to `https://` at edge (301) and requires SSL/TLS encryption mode not set to `Off`. |
| `operator` | `INTAKE.md` (#855) | 2026-11-23 | Expected behavior: "A deployed satellite answers http and www with a permanent redirect to its canonical https apex URL, or the deploy reports that it does not." |

### 4. Pitfalls and removals

1. **False positive if `https://www.<domain>/` reuses apex `addresses` instead of settling `www.<domain>` via DoH.**
   - *Removal (part of option):* Settle `www.<domain>` independently via `resolveLivenessAddresses("www." + domain, ...)` before fetching `https://www.<domain>/`. Reusing apex IPs would bypass DNS and could mask an NXDOMAIN `www` record on Cloudflare's edge IPs! Also apply bounded retry on TLS handshake errors while the new `www` Custom Domain cert provisions.
2. **`pinnedFetch` passing `tls: { serverName }` on plaintext `http://` URLs in Bun.**
   - *Removal (probe before handoff):* Run a 1-line public read-only probe in Bun (`pinnedFetch("http://developers.cloudflare.com/", "<resolved-ip>", { redirect: "manual" })`) to verify Bun's `fetch` accepts `tls` on `http://` cleanly; if not, omit `tls` in `pinnedFetch` when `url.protocol !== "https:"`.
3. **Flaky failures from strict status-code or relative/trailing-slash `Location` comparison.**
   - *Removal (part of option):* Accept HTTP `301` or `308` (permanent redirects), resolve `Location` against the request URL via `new URL(location, requestUrl).toString()`, and assert exact match to `https://<domain>/` (and `https://<domain><testPath>` for a path-preservation check).
4. **Blocking Stage-1 teardown (`shutdown-core.ts`) or breaking pitch deploys.**
   - *Removal (part of option + done-criterion):* Keep edge-redirect verification as an explicit satellite-deploy step (or an opt-in flag on `checkUrlSmoke` enabled by `deploy-core.ts`, NOT by `shutdown-core.ts` or `runPerPitchDeploy`). Verify in tests that `shutdown-core` and `runPerPitchDeploy` never request `http://` or `www.`.
5. **Skipping checks under `skip_liveness_check` / `dry_run` and running them on `finishLivenessFollowUp`.**
   - *Removal (done-criterion):* Wire the edge check into the exact same three sites as `checkUrlSmoke` in `deploy-core.ts` (`finishLivenessFollowUp`, `finishActivatedDeploy`, and the non-network tail of `runSingleSiteDeploy`), respecting `dryRun` and `skipLiveness`.

### 5. Unasked questions and missed options

- **Unasked question 1:** Should Q3 also check **path preservation** (e.g., `https://www.<domain>/robots.txt` or an emitted sitemap path like `https://www.<domain>/about` → `https://<domain>/about`, and `http://<domain>/about` → `https://<domain>/about`)? Checking only `/` misses a broken redirect rule/Worker that collapses every deep link to `/` (an SEO catastrophe for inbound links). One extra request on an existing emitted path catches it cleanly.
- **Unasked question 2:** Should Q3 also check `http://www.<domain>/` (or rely on `http://<domain>/` + `https://www.<domain>/`)? Checking `http://<domain>/` and `https://www.<domain>/` independently isolates `always_use_https` from the `www` Worker cleanly; `http://www.<domain>/` is a 2-hop composition of the same two mechanisms (`http://www` → `https://www` → `https://apex`), so testing both primitives avoids flaky multi-hop coupling while proving full coverage.
- **Missed option:** Record the observed `http` and `www` status + `Location` inside `deploy_log.json`'s `url_smoke` (or `edge_redirects`) block *while still halting on failure*—giving operators auditable proof of what passed without sacrificing Q3a's fail-closed gate.

---

## Q4: Charting proof given Signpost 7a (no live zone writes at charting) and pending N2 (Cloudflare read)

### 1. Pick, reason, and cost

**Pick: (a)** — Keep everything reachable with existing proven machinery and read-only checks (the `www` redirect Worker deployed via Wrangler custom domains, decommission cleanup, and Q3a's public read-only HTTP/HTTPS redirect checks); cut the unproven `always_use_https` PATCH to Off route with `#855` left open for that single remaining piece.

**Systems reasoning (loops, stocks, flows):**
- **Prevents one small blocked write from stalling three independent value streams (Theory of Constraints / flow).** Parking the entire `satellite-live-edge` chart for a throwaway-zone write grant (`b`) holds up `#852` (real recurring yearly charges hidden at approval), `#853` (phantom preflight contract and mid-run partial-spend risk), AND the `www` redirect Worker + edge smoke check of `#855`. Cutting only the unproven `always_use_https` PATCH lets 90% of the chart ship immediately while respecting Signpost 7a ("no live zone write at charting") and N2 (pending).
- **Still closes the silent-production-bug loop immediately.** Because Q3a ships *now* and halts loudly when `http://<domain>/` answers 200 (naming the exact fix: enable Always Use HTTPS in zone SSL/TLS settings), no future network can ever silently enter `live` with HTTP serving 200 again—immediately fulfilling `#855`'s expected behavior ("or the deploy reports that it does not") and making the remaining Off-route `always_use_https` leaf trivial to validate on the very next real deploy or grant.

**Cost and what it could break or invite later:**
- **Immediate operator friction on the next fresh network:** Until the Off-route `always_use_https` PATCH lands, Q3a will halt on every fresh zone whose Cloudflare default has `always_use_https: off`, requiring the operator to flip `Always Use HTTPS` ON per account in the dashboard (or run a one-liner PATCH) and rerun deploy. That friction is visible and bounded—far safer than silently going `live` broken, and a clear prompt to supply the N2 / write grant for the remaining leaf.
- **Leaves `#855` partially open:** Requires tracking a clean follow-up leaf for the ~15-line `PATCH /zones/{zone_id}/settings/always_use_https` call.

### 2. Rejected options

- **(b) Park the chart for an operator grant to run one reversible zone write on a throwaway zone:**
  - *High cost of delay on unrelated risk:* Stalls `#852` (hidden recurring billing commitments on every new network) and `#853` (broken preflight) alongside `#855`'s proven `www` Worker and read-only checks, all waiting on a human-only throwaway-zone grant that Signpost 7a explicitly declined for charting.
  - *Violates Signpost 7a's charting contract:* Signpost 7a already locked "charting proofs make no purchase and no live zone write" and N2 already states that proofs needing unavailable Cloudflare access are cut at handoff rather than stalling the chart.

### 3. Evidence

| Tier | Source | Date | Finding |
|---|---|---|---|
| `operator` | `forks/signposts.md` (Signpost 7a, Needs row N2) | 2026-11-23 | Signpost 7a forbids live purchases and live zone writes during charting; N2 (Cloudflare read) is pending, with rule: "If it stays pending, the proofs that need it are cut to recorded responses at that chart's handoff review." |
| `operator` | `INTAKE.md` (#852, #853, #855) | 2026-11-23 | #852 involves ongoing unapproved recurring yearly charges; #855 expected behavior explicitly accepts halting/reporting when http/www do not redirect; #855 also already observed `always_use_https: on` working on 5/5 `everis` zones with `#zone_settings:edit`. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/ | 2026-11-24 | Documents `PATCH /zones/{zone_id}/settings/always_use_https` with `{"value":"on"}` requiring `Zone Settings Edit` and SSL mode != `Off` (stable v4 API, not beta). |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` & `subroutines/validation/liveness/index.ts` | 2026-11-24 | Wrangler custom-domain deploy and public DoH + `pinnedFetch` HTTP checks are already proven in production and testable with recorded/local fakes without any live Cloudflare write. |

### 4. Pitfalls and removals

1. **Operator surprise when the next fresh deploy halts on `http://<domain>/` answering 200 because `always_use_https` was cut to Off route.**
   - *Removal (part of option + named operator step):* Make the Q3a halt error message explicit and actionable: `"http://<domain>/ answered 200 instead of 301/308 to https://<domain>/; enable Always Use HTTPS in Cloudflare SSL/TLS -> Edge Certificates (or PATCH /zones/<zone_id>/settings/always_use_https) and rerun deploy."` (Including `zone.id` from `purchase_log.json`!)
2. **Cutting `always_use_https` accidentally causes Q3a to also drop the `http://<domain>/` check.**
   - *Removal (done-criterion):* Keep *both* `http://<domain>/` and `https://www.<domain>/` assertions in Q3a even while the `always_use_https` PATCH is Off route—the read-only HTTP check needs zero Cloudflare credentials and is directly provable against any public HTTPS-enforced URL today.
3. **Leaving no clean seam for the follow-up `always_use_https` leaf.**
   - *Removal (part of option):* Expose `zone_id` on `readDomainPurchaseLog` (`dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`, reading `zone?.id` from `purchase_log.json` as optional) so the future Off-route `always_use_https` leaf drops cleanly into first deploy without re-touching purchase-log parsing.

### 5. Unasked questions and missed options

- **Unasked question:** Could the chart simply **split out** only the tiny `always_use_https` PATCH into a separate parked leaf (rather than parking the whole chart or dropping it informally to Off route), AND once N2 (read-only) lands, verify the exact response shape via a read-only `GET /zones/{zone_id}/settings/always_use_https` on `everis-milpitas-ca-2026-11` (which already has `always_use_https: "on"` from #855) plus Cloudflare's stable v4 API spec? That gives a zero-write charting proof of the exact endpoint, token scope, and response envelope without even needing a throwaway zone!
- **Missed option:** Check whether the `everis-milpitas-ca-2026-11` consumer repo logs from 2026-11-23 already recorded the exact `PATCH /zones/{zone_id}/settings/always_use_https` response from when the agent turned `always_use_https` on for all 5 zones (#855). If that real recorded response already exists in the consumer repo (just like `ankle-and-foot-surgery-llc` supplied `test/fixtures/recorded/*.json`!), it could serve as a recorded-response proof under N2 without any new live zone write at all.
