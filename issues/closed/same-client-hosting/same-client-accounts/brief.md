# Brief: same-client-accounts

## What

`foundation-init` (`arch-plan-satellite-network/scripts/init.ts`) and the team hosting ledger (`_shared/libraries/hosting-ledger/index.ts` `assign`) keep every network of one consumer repo on accounts no other network of that repo holds. Accounts count as held by a sibling when an unreleased ledger row's `network_key` starts with the same `<owner>/<repo>/`, or when another network config in the repo's `.spec/workspaces/seo/satellite-network/` resolves one of its sites to that account and the site is not `archived` or `aborted`. When the free accounts cannot cover the new network, or a pin names a held account, init halts `INIT_HOSTING_CLIENT_COLLISION` and writes no rows.

## Why

Tamdoma/tamdoma-framework#525: init put all 5 sites of `metro-pain-ardsley-2026-q4` on the accounts of 5 sites of the same client's live `metro-pain-clifton-2026-q4`, so both networks publish the same nameserver pairs while linking to one money site. `assign` excludes only the same `network_key`, and Clifton, initialized before its rows reached the ledger, was invisible to any ledger count.

## Done-criteria

1. With the ledger holding unreleased rows of `o/r/net-a` on the least-used accounts and enough other enabled accounts, initializing `o/r/net-b` puts every site on an account none of `net-a`'s rows hold.
2. With no ledger rows for a sibling but its `satellite-network-config.json` in the repo resolving its sites to accounts, initializing a new network avoids those accounts; a sibling site whose `ledger.json` state is `archived` or `aborted` leaves its account assignable.
3. When fewer free accounts remain than the new network's sites, init halts `INIT_HOSTING_CLIENT_COLLISION` naming the new network, each sibling network and the accounts it holds, and the ledger holds no row for the new network key.
4. A `per_site_overrides` pin naming an account a sibling holds halts `INIT_HOSTING_CLIENT_COLLISION` naming the site, the label and the sibling network, and the ledger holds no row for the new network key.
5. Accounts held only by another repo's networks stay assignable, and a repo `o/r_x` neither matches nor is matched by `o/r-x` or `o/r_xy`.
6. Within one network, two sites still never share an account, and a released row still frees its account for a same-repo network.
