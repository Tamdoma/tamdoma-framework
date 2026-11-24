# Intake: satellite-live-edge

## Scope

A satellite network commits no spend the operator did not see (renewal shown at approval and logged), runs its purchase preflight before a live registration, and ends deployed with http and www redirecting to the https apex, checked.

Split at the session opening map (issues/chart/merge-suite-truth/slots/map-merged.md, 2026-11-23).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#852 (mirrored seed issues/seeds/852-dev-cf-domain-purchase-hard-codes-auto.md)
- GitHub: Tamdoma/tamdoma-framework#853 (mirrored seed issues/seeds/853-dev-cf-domain-purchase-per-network-never.md)
- GitHub: Tamdoma/tamdoma-framework#855 (mirrored seed issues/seeds/855-satellite-deploys-end-live-with-http.md)
- Operator: 2026-11-23 /chart-issues in door t1xr

## Source: operator 2026-11-23 /chart-issues

I just pulled 67 issues. I need you to consolidate them, categorize them, and then chart them out. The slot B consultant will be Claude Fable 5.2 high effort, and slot C consultant will be AGY Neon high effort. Simplicity, clarity, and elegance. Where you can remove code and redundancies to fix the problem, do that rather than adding new code. Only add new code when necessary. Look at all of the issues from the system's perspective. Look at all of the reinforcing and balancing loops and then the stock and flow analysis. See where the actual problem is and fix it and make it that nothing else breaks. Look at the previous merges and see what the mistakes were. Do not create flaky tests and any other redundancies, just for the sake of solving the current problems fast. You are a systems thinker first.The consultants should be as well. Full autopilot mode, even the signposts.
## Source: Tamdoma/tamdoma-framework#852

# dev-cf-domain-purchase hard-codes auto_renew: true on every registration, but the human gate approves only a first-year spend cap and the purchase log does not record that renewal was requested

Source: Tamdoma/tamdoma-framework#852
URL: https://github.com/Tamdoma/tamdoma-framework/issues/852

Origin repo: MDConsultingNY/gill-aesthetic-institute

Unverified intake.

## Observation

On network `gill-aesthetic-lodi-ca-2026-11` the operator approved caps of 150 USD (network) and 15 USD (account). `per-site-domain-purchase` then registered 10 domains at 11.17 USD each on 2026-11-23. Every registration request carries `auto_renew: true`, so all 10 accounts are set up for a yearly charge. The operator learned this only from the worker's report after the purchase.

- The recorded `purchase_approval` holds `approved_at`, `currency`, `gate_handoff_id`, `max_account_spend`, `max_network_spend` and the sites. Nothing covers renewal.
- `STATUS.html` contains the word "renew" 0 times. `admin-satellite-approve` contains it 0 times.
- In all 10 `purchase_log.json` files `registration_response.auto_renew_requested`, `auto_renew_returned` and `expires_at` are absent, although the log type declares them. No other code in the skill writes `auto_renew_requested`.

## Location

Blueprint `satellite-network-v2`, phases `network-human-gate` and `per-site-domain-purchase`. `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts:474`; `.claude/skills/dev-cf-domain-purchase/subroutines/connectors/cf-registrar-register.md:11`; `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:162` and `:701`; `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`.

## Reproduction

1. Take a network with `new` domains to `network-human-gate` and approve it with both caps.
2. Run `per-site-domain-purchase`.
3. Read `registration_response` in each `site-N/08-domain/purchase_log.json`, and the recorded approval in the ledger.

Frequency: 10 of 10 sites.

## Expected behavior

The operator knows about a recurring charge when approving the purchase, and the purchase log records the renewal setting requested.

## Urgency

Recurring yearly cost the operator did not explicitly approve, on every account in every network. It also affects decommissioning. No workaround inside the framework. The operator can turn renewal off per account in the Cloudflare dashboard.

## Suspected cause

`purchase-domains.ts` passes a literal `auto_renew: true`. The approval contract models only registration cost, so renewal has no field at the gate or in the written log.

Whose view: agent.

Files read: the files under Location, the ledger approval, all 10 purchase logs. The consumer copy was read, then `purchase-domains.ts`, `admin-satellite-approve/SKILL.md` and `resolve-gate.ts` were searched on this repo's `main` at 093980a491389ecea929508622a8f7195a79c978, with the same result.

Not inspected: Cloudflare's actual renewal setting on the registered domains, and raw API replies for a renewal field. An approval prompt that states renewal somewhere else would disprove it.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, "auto renew", "auto_renew domain" and "renewal", limit 4 to 6, plus the account's own reports since 2026-11-16, limit 60.

## Source: Tamdoma/tamdoma-framework#853

# dev-cf-domain-purchase per-network never runs validation/preflight, so the required payment-method confirmation is not collected and a declined card first shows up as CF_REGISTRATION_REJECTED on the live purchase

Source: Tamdoma/tamdoma-framework#853
URL: https://github.com/Tamdoma/tamdoma-framework/issues/853

Origin repo: MDConsultingNY/gill-aesthetic-institute

Unverified intake.

## Observation

On network `gill-aesthetic-lodi-ca-2026-11` (10 sites, 10 Cloudflare accounts), the r1 run of `per-site-domain-purchase` on 2026-11-19 ran the availability dry run, then posted the site-1 registration. Cloudflare answered `billing_auth_failed: Failed to charge your payment method`. The run stopped with `CF_REGISTRATION_REJECTED`, 0 USD spent and sites 2 to 10 not tried. The operator retried on 2026-11-23 and all 10 registered.

No payment-method confirmation was asked for or recorded before either run. The r1 log's `local_plans` lists `phases/per-network` and `phases/dry-run-availability`. The r2 log adds `connectors/cf-zone-resolve`, `validation/verify-activation` and `validation/post-purchase`. Neither lists `validation/preflight`. None of the 10 purchase logs holds `preflight_notes`. The r2 worker reported that the per-network route does not list preflight while the skill checklist does.

## Location

Blueprint `satellite-network-v2`, phase `per-site-domain-purchase`. `.claude/skills/dev-cf-domain-purchase/SKILL.md:87` (catalog: "Before any domain purchase pass") and the checklist line "Account preflight completes before registration"; `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md`; `.claude/skills/dev-cf-domain-purchase/subroutines/validation/preflight.md`; `.claude/skills/dev-cf-domain-purchase/data/empirical-verification-decisions.json`.

## Reproduction

1. Approve a network at `network-human-gate` and dispatch `dev-cf-domain-purchase` with route `default`.
2. Compare the log's `local_plans` with the preflight checklist line.

Frequency: 2 of 2 runs on this network.

## Expected behavior

`preflight.md` requires a recorded operator confirmation of each account's default payment method, registrant contact and Registrar agreement, and a HALT naming any that is missing, before a live purchase call.

## Urgency

Moderate. A payment problem appears only after the approved purchase starts, and stops the run on the first account. Workaround: the operator checks every account's payment method by hand before approving, then reruns. A preflight confirmation would not prove that a charge will succeed.

## Suspected cause

The route's only target is `phases/per-network`, which goes straight to the purchase command and never names `validation/preflight`. No script calls it. The skill catalog and checklist still describe it as mandatory, so the obligation has no step that runs it.

Whose view: agent.

Files read: the files under Location, both run logs, all 10 purchase logs. The consumer copy was read, then `per-network.md`, `per-site.md`, `SKILL.md`, `preflight.md` and `purchase-domains.ts` were checked on this repo's `main` at 093980a491389ecea929508622a8f7195a79c978, with the same result: neither phase file mentions preflight.

Not inspected: why Cloudflare declined the first charge, and what changed before the retry. A confirmation collected in an earlier phase would disprove the missing-confirmation part.

Related reports: Tamdoma/tamdoma-framework#628 (closed, delivered by decline-stop: covers spaced small charges and stopping after a decline, not the unrun preflight); Tamdoma/tamdoma-framework#602 (closed, delivered by early-check: account tokens checked late, not payment confirmations). Searched Tamdoma/tamdoma-framework, all states, "domain purchase preflight", "payment method", "operator confirmation preflight", "billing_auth_failed", limit 4 to 6, plus the account's own reports since 2026-11-16, limit 60.

## Source: Tamdoma/tamdoma-framework#855

# Satellite deploys end "live" with http:// answering 200 instead of redirecting and www not resolving on all 5 sites; no purchase, deploy or smoke step sets or checks either

Source: Tamdoma/tamdoma-framework#855
URL: https://github.com/Tamdoma/tamdoma-framework/issues/855

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

Network `everis-milpitas-ca-2026-11` (satellite-network-v2, framework release 9c8aae0f4) completed 17/17 on 2026-11-23 with all 5 sites `live` and liveness and url_smoke passing. Right after the deploy, on all 5 domains:

- `http://<domain>/` answered 200 with no redirect to https.
- `https://www.<domain>/` did not connect. The zone held one DNS record, AAAA `100::` for the apex, and none for www.
- Zone setting `always_use_https` read `off`.

After the operator asked, an agent set `always_use_https` to `on` per zone and added one redirect Worker per account on the www host. Both now answer 301. The network's deploy tokens listed `#zone_settings:edit`, `#worker:edit` and `#dns_records:edit`. Reading the zone's dynamic redirect ruleset returned 403.

## Location

- `.claude/skills/dev-cf-domain-purchase` (zone steps)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` and `validation/liveness/index.ts`
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (routes)

## Reproduction

Deploy a new-mode satellite network, then run `curl -I http://<domain>/` and `curl -I https://www.<domain>/`. Seen on 5 of 5 sites of one network. Other networks were not checked.

## Expected behavior

A deployed satellite answers http and www with a permanent redirect to its canonical https apex URL, or the deploy reports that it does not.

## Urgency

Medium. Every page is reachable at two addresses (canonicals point at https), and www visitors get a connection error. Workaround: change each Cloudflare account by hand. Hand-made www Workers are not recorded in the ledger, so shutdown will not know about them.

## Suspected cause

No network step owns zone HTTPS or www setup: Wrangler routes come only from `customDomains`, the deploy test config registers the apex only, and a search of the purchase, deploy, audit and seo workspace folders at upstream main 093980a491 finds no `always_use_https`. url-smoke requests only URLs emitted in the dist (sitemap, canonical, og:url, anchors and forms), which are all https apex URLs, so neither gap can fail it.
Whose view: agent.
Files read: url-smoke/index.ts, cf-workers-deploy/index.ts (search hits), deploy-core.test.ts (search hits), all from the fetched upstream ref 093980a491.
Not inspected or would disprove: the shutdown Worker paths, and whether account provisioning outside the repo is meant to set these.
Related reports: Tamdoma/tamdoma-framework#601 (closed, redirect-continuity never requests the deployed host; website lane, not satellite). Searched Tamdoma/tamdoma-framework for "satellite www", "satellite https", "always use https", "www redirect", "http redirect", "url-smoke", all states, limit 5-6.

## Agent findings

See issues/chart/merge-suite-truth/slots/map-merged.md and map-A/B/C.md for the HEAD evidence behind this chart's group.
