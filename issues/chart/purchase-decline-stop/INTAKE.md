# Intake: purchase-decline-stop

## Scope

The residual of Tamdoma/tamdoma-framework#628, split out by A at the mirrored-seeds-617-630 opening map (2026-11-13, autopilot; issues/chart/mirrored-seeds-617-630/slots/map-merged.md, Split adopted). The main ask (one purchase run per network, blueprint `route: default`) is delivered (e4bc7d8e2c, domain-lane purchase-command e54aa9f3dd). Remaining: a billing decline on one site does not stop the run, and `error_code` does not reach the site message or the `NETWORK_INCOMPLETE` summary. Handed by the operator's 2026-11-13T20:29:43Z changed list.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#628 (moved from issues/chart/mirrored-seeds-617-630/INTAKE.md, 2026-11-13)
- Operator: 2026-11-13T20:29:43Z, door t3k, changed list (form-delivery signposts `## Needs`, C1)

## Source: Tamdoma/tamdoma-framework#628

# satellite-network-v2 buys each satellite domain in a separate per-site dispatch minutes apart, and the series of small charges gets the operator card declined (billing_auth_failed on two accounts)

Source: Tamdoma/tamdoma-framework#628
URL: https://github.com/Tamdoma/tamdoma-framework/issues/628

Origin repo: MDConsultingNY/ethos-training-academy

Unverified intake.

## Observation

On 2026-11-13, network `ethos-training-academy-2026-q4` (5 sites, 5 Cloudflare accounts, approved at `network-human-gate` with caps network 75 / account 15) entered `per-site-domain-purchase`. Following the blueprint's `route: per-site`, each site was dispatched as its own `dev-cf-domain-purchase` run, one after another.

- site-1 `injectorpathway.com` on account `5610a2de…` failed.
- site-2 `firstsyringenotes.com` on a different account `81b94f33…` failed about 4 minutes later.

Both registration-status polls returned:

```
"state":"failed","error":{"code":"billing_auth_failed","message":"Failed to charge your payment method"}
```

Both were reported as `CF_HOSTING_ACCOUNT_BILLING_FAILURE`. `lookupExisting` confirmed neither domain was registered, so nothing was charged. Sites 3 to 5 were held back.

The operator reports that buying each domain separately, as a run of small 11.17 USD charges spread over several minutes, gets the credit card flagged by the bank. The operator asks that the blueprint buy all approved domains for a network at once, right after approval.

## Location

- Blueprint `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, phase `per-site-domain-purchase` (`skill: dev-cf-domain-purchase`, `route: per-site`)
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md`
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`: `runRendererPurchase` (per-site loop) and `registerDomainRequest` (line 297)

## Reproduction

1. Approve a 0.4.0 network with several `new`-mode sites at `network-human-gate` with caps.
2. Run `per-site-domain-purchase` as the blueprint routes it: one `route: per-site` dispatch per `site_id`.
3. Each registration is a separate charge, minutes apart. In this case the first two were declined with `billing_auth_failed`.

Frequency: seen once, on the first two attempts in this network. The operator says it is a recurring bank fraud-flag pattern.

## Expected behavior

After approval, one purchase pass registers every approved domain of the network together (issued back to back in a single run), instead of one dispatch per site spread over minutes. The per-site route stays for resume and repair of a single site.

## Urgency

Purchases are blocked until the operator clears the card with the bank and retries, and the domain names stay unprotected in the meantime. Workaround: the operator confirms with the card issuer, then the remaining sites are retried. A retry is safe because the domains are confirmed unregistered.

## Suspected cause

Suspected. The blueprint pins `route: per-site` for the main purchase phase. But `per-site.md` describes that route as "Use this route for targeted resume or repair of one `site_id`". So the normal path dispatches one forked worker per site, each with its own startup, approval check, availability recheck and registration poll. That spaces the charges several minutes apart. The `default` route (`phases/per-network`, `runRendererPurchase`) already covers every pending site in one run, but the blueprint doesn't use it.

Contributing: `registerDomainRequest` turns a failed terminal state into `CF_REGISTRATION_REJECTED` with only `terminal_status`, and drops `result.error.code` (`billing_auth_failed`). The billing cause only showed up through a separate status lookup.

Whose view: the operator (bank flag, requested change) and the agent (route reading, error-code loss).

Files read: the blueprint phase list, `subroutines/phases/per-site.md`, `libraries/purchase-approval.ts` lines 240-320. These are the consumer's vendored framework copy, not the destination source.

Not inspected / would disprove: the bank's actual decline reason. Whether a single back-to-back pass avoids the flag has not been tested. Whether Cloudflare offers a multi-domain registration call.

Related reports:
- Tamdoma/tamdoma-framework#613 (closed): it moved per-site workers off `runRendererPurchase` because that function buys every pending site. This report asks for that all-sites behavior as the normal path.
- Tamdoma/tamdoma-framework#580 (closed): per-site dispatches overlap at step-commit.

Searched Tamdoma/tamdoma-framework, all states: the author's reports since 2026-11-11 (limit 30), "domain purchase per-site" (limit 10) and "billing_auth_failed" (limit 10, none found).


## Source: operator 2026-11-13T20:29:43Z answers and changed list

- Operator answer 2026-11-13T20:29:43Z, door t3k, verbatim: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
  - C1 yes, read with "Chart everything you need to": every mirrored seed not in an open or closed leaf's `sources` or any chart intake is added to the handed list (changed list).

## Agent findings

From issues/chart/mirrored-seeds-617-630/slots/map-merged.md (four blind maps, HEAD bd0c54cfd7): #628 main ask delivered: blueprint `route: default` since e4bc7d8e2c, one `purchase-domains.ts` run per network (domain-lane purchase-command, e54aa9f3dd) (A,B,C,D). Open residual: `CF_REGISTRATION_REJECTED` is not in `RUN_SCOPED_HALTS`, so after a billing decline on site 1 the run still POSTs sites 2 to 5 against the same card (C,D). `error_code` reaches the halt context but not the site message or the `NETWORK_INCOMPLETE` summary (D). Charges stay POST-then-poll per site; nothing shows all-POST-first helps the bank (B,C). Options at the map: a billing-coded failure stops the run, keyed on the code (C,D); carry `error_code` into messages (D). Every change to what blocks is the operator's (signpost 4a): a run-scoped billing halt is one.
