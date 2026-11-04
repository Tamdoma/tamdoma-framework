# Intake: same-client-hosting

## Scope

A new satellite network is never assigned a Cloudflare account that already hosts another network of the same client; init halts naming the collision when no separate account is free.

Merged map chart 7; D rebuttal 1 (local SQLite) refuted by hosting-ledger/index.ts requestCf and TAMDOMA_LEDGER_D1_TOKEN.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#525
- Operator: door pane wA:pMT 2026-11-02T18:26:29Z

## Source: Tamdoma/tamdoma-framework#525

# satellite foundation-init put every site of a new network on Cloudflare accounts already hosting a sibling network of the same client, so both networks share nameserver pairs

Source: Tamdoma/tamdoma-framework#525
URL: https://github.com/Tamdoma/tamdoma-framework/issues/525

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

On 2026-11-02, `foundation-init` (`arch-plan-satellite-network`, `scripts/init.ts`) for a new 5-site network `metro-pain-ardsley-2026-q4` (client Metro Pain Centers, money page `https://www.metropaincenters.com/locations/ardsley-ny/`) assigned all 5 sites to Cloudflare accounts that already host sites of the same client's other network, `metro-pain-clifton-2026-q4` (live, links to `https://www.metropaincenters.com/locations/clifton-nj/`). Ardsley site-1..5 landed on the accounts of Clifton site-9, site-7, site-5, site-8 and site-6.

Sites in one Cloudflare account share that account's nameserver pair. So each Ardsley site would publish the same NS pair as a Clifton site while both link to www.metropaincenters.com. That is a visible cross-network footprint.

The team hosting ledger (`hosting-ledger cli.ts list`) shows no rows for `metro-pain-clifton-2026-q4`. Every account already lists 4-5 other networks, so sharing accounts across different clients is normal. Sharing across networks of the same client is what was seen here.

## Location

satellite-network-v2 `foundation-init`:
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts`, hosting assignment (around lines 186-230)
- `.claude/skills/_shared/libraries/hosting-ledger/index.ts`, `assign()` and its `candidateValue` SQL (around lines 315-330)

## Reproduction

1. Have a live network for client X whose accounts are not recorded in the D1 hosting ledger. Here it was initialized on 2026-10-19, with its pool written by the operator's local assign script (see #279).
2. Write a config for a second network of client X. It may already carry an `infrastructure.cf_hosting_pool` without `per_site_overrides` pins.
3. Run foundation-init. The new sites get the least-used ledger accounts, and here those were exactly the first network's accounts.

Seen once (5 of 5 sites).

## Expected behavior

Two networks for the same client or money site never share a Cloudflare account, or init halts naming the collision.

## Urgency

Every multi-location client gets PBN networks linked by shared nameservers unless the operator notices and pins accounts by hand.

Workaround used:
1. Release the 5 rows (`cli.ts release`).
2. Pin each site through `per_site_overrides` to an account not used by the sibling network.
3. Re-init under a new network id (`metro-pain-ardsley-ny-2026-q4`).

The new id was needed because a released network_key cannot be re-assigned. The `assign()` statement-0 guard rejects any existing row for the key, and the adopt path refuses released rows, ending `INIT_HOSTING_ASSIGN_CONFLICT`.

## Suspected cause

`assign()` picks unpinned accounts with `candidateValue`. It excludes only accounts already assigned to the same `network_key`, then orders by `a.other_sites` plus active assignment count. Nothing considers other networks of the same client, although the network key carries the repo origin (`MDConsultingNY/metro-pain-centers/<network_id>`) and the config carries `client.primary_site`.

Contributing:
- `init.ts` only honours `per_site_overrides` pins. An existing `cf_hosting_pool` without pins is not treated as a choice.
- A network initialized before its rows existed in the ledger is invisible to the usage count, so its accounts look least used.

Even with the sibling's rows recorded, the ordering alone could still pick them when they are least used.

Whose view: both.

Files read: `scripts/init.ts` (pin resolution and assign call), `_shared/libraries/hosting-ledger/index.ts` (`assign`, `release`), `hosting-ledger/cli.ts list` output. These are the operator repo's framework snapshot at release 521ffe4a, not the destination source.

Not inspected: whether the ledger has a sanctioned way to backfill rows for a non-legacy network initialized before the ledger existed.

Related reports: Tamdoma/tamdoma-framework#279 (closed). It introduced framework-native account assignment and covered within-network distinctness, not same-client separation. Searches run on Tamdoma/tamdoma-framework, all states: "hosting ledger account" limit 10, "nameserver footprint" limit 10, "same client cloudflare account" limit 8, and author @me since 2026-10-31 limit 30.

## Source: operator door pane wA:pMT 2026-11-02T18:26:29Z

"Analyze the pulled issues, consolidate them and chart them out. Elegance, clarity and simplicity. All the fixes need to be done in the context of systems thinking: can we make something simpler, remove redundant code that breaks things, etc, instead of just cramming more and more code and patching to infinity. Use slot b consultant (codex), slot c consultant (pi) and slot d consultant (agy). Use autopilot mode."

## Agent findings

Shared opening map (blind maps A, B, C, D merged with attribution, one rebuttal per peer): issues/chart/fixture-clock/slots/map-merged.md, with map-B.md, map-C.md, map-D.md, rebuttal-B.md, rebuttal-C.md, rebuttal-D.md beside it.
