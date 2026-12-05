# Intake: satellite-edge-check

## Scope

Split from parked-needs at its shared opening map, 2026-12-03 (A, Full autopilot). Reports: Tamdoma/tamdoma-framework#855. Destination repo: framework. Base: satellite-live-edge/forks/edge-redirects.md (design recorded; setters off route).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#855
- Operator: 2026-12-03 door messages (needs answers and switch-on), copied from parked-needs/INTAKE.md

## Source: operator 2026-12-03 door messages

Needs answers: "n5 - they're already there. I approve the buffalo-live-readback | n6 - they seem to be good, but you can always check if they need to be improved | n7 no test deploys, do your best | n8 yes, allowed | n9 - agents can read other people's folders for this particular task."

N8 follow-up: "try doing it without me, pleas"

Switch-on, answering A's question "Should I start the chart pass for #795, #809 to #811, #848, #855, #856 and #858 now, on Full autopilot with B and C?": "yes, go full autopilot"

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

- Shared opening map: parked-needs/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md, rebuttals map-rebuttal-B.md and map-rebuttal-C.md (2026-12-03, main 7277b65be1).
