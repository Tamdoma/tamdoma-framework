# Blind notes, slot B: edge-redirects

Code read at origin/main 09f2d80419. Cloudflare pages read 2026-11-24. No Cloudflare API call made, no `.env` read. I did not open any other slot's return file.

System view. Two stocks matter. The first is edge resources per site (Workers, DNS records, zone settings): they flow in at deploy and out at decommission, and decommission can only remove what it can name. The everis hand fix added Workers outside that flow. The second is sites marked `live` whose edge is wrong: nothing gates that inflow today, because url-smoke requests only the https apex URLs the dist emits. The fix needs a setter and a check that travel together, and a resource decommission can name without a new record.

## Q1. How www reaches the apex

### 1. Pick: (a), a script-only redirect Worker per site on the `www.<domain>` custom domain

I pick it because it is the only option that works with the token deploy holds and leaves the site Worker's config unchanged. Without the lock in signpost 7a I would pick (b). See MO1.

Shape I would defend:

- A1. One fixed script for every site. It redirects any request to `https://` plus the host without its `www.` prefix, keeping path and query, status 301. No per-site templating, so one unit test covers it.
- A2. The name is derived, not stored: one exported function in `_shared/libraries/cf-workers-deploy` returns `<site worker name>-www`. Deploy and decommission both import it (signposts 1a and 3a). The deploy log's `wrangler_invocations` already records the call as evidence.
- A3. Decommission deletes by the derived name for every site. `workerScriptDeleteOutcome` already treats 404 with code 10007 as `already_absent`, so sites from older walks pass with no flag and no migration.
- A4. It is deployed on the first-deploy branch only (Q2).

Cost: one more Worker per site for the site's life, one more Wrangler call on first deploy, one more delete call at decommission, and a second config renderer because `WorkersStaticAssetsConfig` requires `assets`.

### 2. Rejected

- (b) Zone Single Redirect rule plus a proxied `www` record. This is what Cloudflare's own Custom Domains page prescribes (E3), and it is the smaller system: no Worker, no decommission work, no quota use. Rejected under the lock: the rule needs `Zone > Single Redirect > Edit` (E4), everis tokens answered 403 on the ruleset read, and no proof reaches it before handoff.
- (c) Script on the site Worker with `www` as a second custom domain and `run_worker_first`. It looks like the least machinery (one Worker, no decommission change) but it fails on three points. It puts every page view through the script, and on the Workers Free plan that turns an uncapped static site into one capped at 100,000 requests a day per account: over the limit, `run_worker_first` requests "receive a 429 ... instead of falling back to static asset serving" (E1, E2). It changes the config of every site Worker, including live ones on older walks at their next redeploy, where `versions upload` ships the script but never attaches `www` (E5). That is an uncontrolled half migration against signpost 8a. And `_headers` and `_redirects` rules stop applying to responses the script returns (E6), a trap for any later change that adds them.

### 3. Evidence

- E1. better-than-training, primary doc. Static assets billing, https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ : "Requests to static assets are free and unlimited." With `run_worker_first`, "requests matching the specified patterns will always invoke your Worker script", and over the free limit "these requests will receive a 429 (Too Many Requests) response instead of falling back to static asset serving".
- E2. better-than-training, primary doc. Limits, https://developers.cloudflare.com/workers/platform/limits/ : "Accounts on the Workers Free plan have a daily request limit of 100,000 requests". "Workers per account | 100 | 500".
- E3. better-than-training, primary doc. Custom Domains, https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ : "a Worker attached to `example.com` will not receive requests sent to `www.example.com`". "To make both versions of your domain work, set up a redirect rule". "Add a proxied DNS `A` record for `www` pointing to `192.0.2.0`, or a proxied `AAAA` record pointing to `100::`". "Cloudflare will create DNS records and issue necessary certificates on your behalf". "You can add multiple Custom Domains." "You cannot create a Custom Domain on a hostname with an existing CNAME DNS record".
- E4. better-than-training, primary doc. Single Redirects API, https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-api/ : the token "must have at least the following permission: Zone > Single Redirect > Edit". Free plan: 10 rules per zone (https://developers.cloudflare.com/rules/url-forwarding/).
- E5. better-than-training, primary doc. Deployment management, https://developers.cloudflare.com/workers/versions-and-deployments/deployment-management/ : "To apply changes to a Worker's triggers (routes, domains, or cron triggers), use the `wrangler triggers deploy` command." A version holds code, static assets, bindings and compatibility settings.
- E6. better-than-training, primary doc. Headers, https://developers.cloudflare.com/workers/static-assets/headers/ : "Custom headers defined in the `_headers` file are not applied to responses generated by your Worker code". Redirects page: domain-level redirects in `_redirects` are unsupported, so no file-only answer exists.
- E7. better-than-training, inspected code, 2026-11-24. `_shared/libraries/cf-workers-deploy/index.ts` `renderWorkersStaticAssetsConfig`: assets only, routes are custom domains only. `dev-cf-pages-deploy/scripts/deploy-core.ts` `runSingleSiteDeploy` passes `customDomains: [run.domain]`.
- E8. better-than-training, inspected code. `admin-satellite-network-decommission/scripts/teardown-core.ts` `workerNameForSite` derives `site.cf_worker_name ?? <network_id>-<site_id>`. `run-delete-worker.ts` deletes one script by name and accepts `already_absent`.
- E9. operator intake, unverified. #855: 5 of 5 everis sites had http 200 and no `www` record, tokens listed `#zone_settings:edit`, `#worker:edit`, `#dns_records:edit`, and the ruleset read returned 403.
- E10. model-knowledge only. Deleting a Worker script also removes its custom domains and their DNS records. Searched the script delete API page, the Workers domains API pages, the Custom Domains page and the `wrangler delete` section. None states it. The delete page describes only `force` for references from other Workers.

### 4. Pitfalls

- R1. The quota projection undercounts. `assertProjectQuota` in `validation/preflight/index.ts` projects one new script per site against `cf_account_project_hard_limit` (default 25). A new site now adds two. Removed by a part of the option: the projection counts both on a first deploy.
- R2. Name length. The deploy log schema caps `cf_worker_name` at 63 characters and the suffix adds four. Removed by a part of the option: the derive function is called in preflight, so an over-long name halts before any upload.
- R3. The `www` host is already taken: a CNAME on an adopted zone (E3) or a hand-made Worker as on everis. Wrangler's deploy fails and the deploy halts naming the host. Removed by a named operator step: delete the conflicting record or Worker, rerun. Everis never reaches this under signpost 8a because its sites are past first deploy.
- R4. Decommission may leave the `www` DNS record or certificate (E10). This is the same unknown the apex custom domain has today, so it is not a new class. Removed by a probe before handoff that needs no token: a public DNS lookup of the apex of a network already decommissioned. If the record survives, the detach call exists (`DELETE /accounts/{account_id}/workers/domains/{domain_id}`, `Workers Scripts Write`).
- R5. `run-delete-worker.ts` releases the hosting ledger entry when `hosting_network_key` is given. A second call for the `www` Worker would release the same site twice. Removed by a part of the option: the `www` delete handoff omits `hosting_network_key`.
- R6. Wrangler bundles a script Worker. Removed by a done-criterion: the dry-run path renders the second config and the test asserts its shape, as the existing deploy-core tests do for the first.

### 5. Questions and options the fork misses

- MO1. Take (b) when token scopes are touched for any reason. The token contract is written in two places: `dev-cf-domain-purchase/kit/quickref.md` ("Mint a token with Registrar Edit, Account Read, Billing Read, Zone Edit, and DNS Edit scopes") and `.claude/docs/secret-env-operator-setup.md` (`## Satellite Network Registrar Tokens`). Adding Single Redirect Edit there costs one checkbox per new account and one edit per token already minted. In return the Worker, its config renderer, the quota change and the decommission call all go, and the same ruleset call can carry an http rule (Cloudflare's own example redirects `http://store.example.com/admin*`), which removes the zone setting write too. (a) grows a stock by one Worker per site forever. (b) grows nothing. A3 lets both generations coexist, so the switch needs no migration.
- NQ1. Where is the scope list for the deploy token? Both documents in MO1 list purchase scopes and no Workers scope, though the same token deploys the Worker. #855 lists a different set on everis. The recorded `zones-active.json` shows `permissions: ["#zone:read", "#zone_settings:read"]` for another pool's token. Scopes are not uniform, and nothing in the framework says what they must be.
- NQ2. Who detects drift after first deploy (setting turned off, `www` Worker deleted)? Not this fork, but no step owns it.

## Q2. Which step owns zone HTTPS and the www redirect

### 1. Pick: (a), deploy, on the first deploy of a site

Reason: the branch already exists and it is the only place triggers can change. `runSingleSiteDeploy` sends a site whose prior state is `live` through `versions upload` and `versions deploy`, and every other site through `wrangler deploy`. Cloudflare applies routes and custom domains only on `wrangler deploy` or `triggers deploy` (E5). So "first deploy" needs no new flag. `DeployPending.prior_state` carries it into `finishActivatedDeploy` for crash reruns. Both writes are idempotent, so a first deploy that fails half way reruns cleanly. The setter and its check sit in one skill and one run.

Cost: two more outside calls on a site's first deploy. Sites from older walks are never touched.

### 2. Rejected

- (b) Purchase's domain-ready command. Its contract is "sends only GET requests ... makes no zone", and its safe reruns rest on that. It has no Wrangler runner, so it could set the zone setting but not the `www` Worker, which splits one concern across two skills. It puts the setter two phases before the check, so a failure shows up far from its cause.

### 3. Evidence

- E11. better-than-training, inspected code. `deploy-core.ts` `runSingleSiteDeploy`: `if (networkMode && run.priorState === "live")` takes the versions path. `run.priorState` is read from the ledger's `current_state`. `writeDeployPending` records `prior_state`.
- E12. better-than-training, inspected code. `dev-cf-domain-purchase/subroutines/phases/per-network.md`, `## The domain-ready command`.
- E13. better-than-training, primary doc. Always Use HTTPS, https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/ : it "redirects all your visitor requests from `http` to `https`, for all subdomains and hosts in your application". API, https://developers.cloudflare.com/api/resources/zones/subresources/settings/methods/edit/ : `PATCH /zones/{zone_id}/settings/{setting_id}`, "Reply to all requests for URLs that use \"http\" with a 301 redirect to the equivalent \"https\" URL." Accepted permissions: `Zone Settings Write` or `Workers Routes Write`.

### 4. Pitfalls

- R7. The setting is zone-wide (E13). On an `existing` mode site the zone is operator-owned and may serve other hostnames over plain http. Turning it on there is a change the operator did not see, which is what signpost 7a forbids. Removed by a named operator step: the adoption prerequisites say the zone will be set to Always Use HTTPS. See NQ3.
- R8. A token without the scope fails the PATCH after the site Worker is up. The PATCH's own 403 halts the deploy before `live` and names the cause, and the rerun is idempotent. No separate scope check is needed.
- R9. The zone id. Deploy needs it for the PATCH. Removed by a part of the option: read it from the purchase log's `zone.id`, which domain-ready writes, not from a new lookup.

### 5. Questions and options the fork misses

- NQ3. Does an `existing` mode site get the zone setting, or only the `www` Worker and the check? The fork does not separate the modes.
- MO2. http through a scheme-specific Worker route on the redirect Worker (`http://<domain>/*`). Cloudflare documents scheme-specific patterns and that routes "take precedence if configured on the same hostname" as a Custom Domain (https://developers.cloudflare.com/workers/configuration/routing/routes/). It is hostname-scoped, so it avoids R7 and the zone write. I do not pick it: zone-name routes "will require the `Account` scope" on API tokens (Wrangler configuration page), no proof reaches it either, and it is our code doing a job the platform setting does.

## Q3. What proves the edge at deploy

### 1. Pick: (a), a halting check, run where the setter ran

The deploy requests `http://<domain>/` and `https://www.<domain>/` with redirects off and requires a permanent redirect (301 or 308) whose Location is `https://<domain>/`. A failure halts instead of writing `live`.

Reason: a check that cannot fail is what let #855 through. `live` should mean the edge is right.

Cost: two requests per first deploy, plus waiting for the `www` certificate inside the existing liveness budget.

Shape I would defend:

- Reuse `resolveLivenessAddresses` (DNS over HTTPS, so no OS resolver negative cache) and the pinned fetch, with the liveness attempt and backoff settings. No new timing knobs.
- Run it on the first-deploy path only, in the same unit as the setter.

### 2. Rejected

- (b) Report only. The site goes `live` with a wrong edge and the record of it sits in a log nobody is required to read. That is today's failure with more text.

### 3. Evidence

- E14. better-than-training, inspected code. `validation/url-smoke/index.ts` `emittedPageUrls` builds the set from the dist with `url.origin !== origin` dropped, so no http or `www` URL can enter it.
- E15. better-than-training, inspected code. `validation/liveness/index.ts` settles addresses through `RESOLVERS` over DoH and follows redirects by hand with `redirect: "manual"`. The pieces the new check needs exist.

### 4. Pitfalls

- R10. A check on every deploy blocks older networks. Gill and others have http 200 and no `www`, the setter never runs for them, so a redeploy would halt forever. That forces the migration signpost 8a gave up. Removed by a part of the option: the check runs only where the setter ran.
- R11. Certificate and DNS lag on `www` make an early request fail. Removed by a part of the option: the bounded retry loop liveness already uses. A test injects `doh` and `pinned` as the liveness tests do, so no test touches the network.
- R12. The skip paths bypass it. `skip_liveness_check` and `finishLivenessFollowUp` write `live` on a later run. Removed by a done-criterion: on a first deploy, the follow-up path runs the edge check before `transitionToLive`.
- R13. The pinned fetch is used only for https today. `pinnedFetch` in `_shared/libraries/cf-transport/transport.ts` copies `url.href` and swaps only the hostname, so the scheme is kept and http should work as written. Removed by a probe before handoff: one public read-only request through it to any http URL.
- R14. A root-only request does not prove the path is kept. The script is fixed (A1), so its unit test proves path and query. The live check stays at two requests.

### 5. Questions and options the fork misses

- NQ4. Should `http://www.<domain>/` be checked? No. With the setting on it is two hops, each already checked. Without it the request reaches the `www` Worker, which always answers with the https apex (A1).

## Q4. What the contract keeps without a charting proof

### 1. Pick: (a), with one rule added: never ship a halting check without its setter

Keep the `www` Worker and the `www` half of the Q3 check. Both are reached by machinery that runs in production today (Wrangler deploy with a custom domain) and by public requests. The `always_use_https` PATCH and the http half of the check move together: both stay or both go to the Off route with #855 open for them.

Reason: cutting the PATCH while keeping the http check would halt every new deploy. Cutting only what cannot be proven keeps most of #855 moving under full autopilot.

Cost: if the PATCH is cut, http keeps answering 200 on new networks and #855 stays open for that half.

What is unproven is narrow. The call shape and the 301 are in Cloudflare's API reference (E13). The same page accepts `Workers Routes Write`, which a token that deploys custom domains is likely to hold. #855 reports that an agent made this call with the everis deploy tokens. Two read-only proofs can close it before handoff:

- P1. A public request to `http://<an everis domain>/` showing 301 to https proves the effect on a Workers custom-domain zone and the exact shape the Q3 check expects. The operator or door holds the domain names. I do not.
- P2. If N2 is supplied, the zone GET it already asks for returns the token's `permissions` array (the recorded `zones-active.json` shows the field). `#zone_settings:edit` or `#worker:edit` in it answers the scope question with no write.

### 2. Rejected

- (b) Park the chart for a zone write on a throwaway zone. It holds the renewal and preflight leaves behind a human step, which the operator asked not to have. The write it would prove is idempotent, reversible, free, and guarded on every first deploy by the Q3 check, so a wrong call can only halt a deploy. It cannot produce a false `live`.

### 3. Evidence

- E13 above for the call. E9 for the everis report (unverified intake).
- E16. better-than-training, recorded response. `dev-cf-domain-purchase/test/fixtures/recorded/zones-active.json`: a zone GET reply carries `permissions`.
- E17. operator. Signposts `## Needs` N2: pending, and proofs that need it are cut to recorded responses at handoff. No recorded response of the PATCH exists in this repository. I searched `issues/` and the skill fixtures for `always_use_https`.

### 4. Pitfalls

- R15. A half cut leaves a state where `live` means "www right, http unknown". Removed by a done-criterion: the deploy log states which halves were checked, and the open #855 names the http half.
- R16. If the PATCH lands later, sites deployed in between are past first deploy and never get it. Removed by a named operator step at that later leaf, or accepted under signpost 8a. Say which at the cut.

### 5. Questions and options the fork misses

- MO3. The door could accept primary-document evidence plus P1 for the PATCH, because the Q3 check turns an unproven write into a loud failure. That keeps #855 whole. It is the door's rule to set, not mine.
- NQ5. Add the zone `permissions` read to N2's "done looks like". It is the cheapest way to learn what every pool token can do before any leaf depends on it.
