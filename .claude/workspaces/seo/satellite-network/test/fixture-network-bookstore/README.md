# fixture-network-bookstore

Checked-in fixture root for `run-satellite-live-replay.ts --fixture-root`. It seeds the neutral-identities
proof with a non-trade niche: independent bookstores in Portland OR and Eugene OR.

Every provider, pool entry, citation and fact in this directory is synthetic and fictional. The businesses,
page titles and districts are invented, and no claim here describes a real business or a real page. Every
`source_url`, `url`, `final_url` and `website` points at an `*.example` host that does not resolve.

Layout:

- `control/satellite-network-config.json` — network config, four sites, one client storefront NAP.
- `00-network/provider-observations.json` — eight fictional Portland bookstores.
- `00-network/operator-ranking.json` — operator-supplied rating ranking for those eight.
- `00-network/pool-observations.json` — name topics, slug pools, Q&A topics and questions, neighborhoods,
  geo scopes, page records and citations.
