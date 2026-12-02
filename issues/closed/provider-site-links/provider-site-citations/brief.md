# Brief: provider-site-citations

## What

Keep every ranked provider's site, and the client's site, out of `00-network/citations.json`, the one source dilutors are drawn from, and delete the assembly veto that duplicated this rule badly.

1. One host-or-subdomain predicate, exported from `arch-discover-providers/scripts/build-providers.ts` and used by its `matchField`.
2. `build-pools.ts` drops each citation whose URL is on a provider's or the client's site (or a subdomain of it) when it builds or appends citations, printing one line per drop, and `--check` refuses a frozen `citations.json` that still holds one, naming the repair.
3. `PROVIDER_WEBSITE_LINKED` and its plumbing are deleted from `write-satellite-content/scripts/content-weaver-contract.ts` and `finding-records.ts`; `OUTBOUND_LINK_UNPLANNED` and `PROVIDER_LINK_WRONG_TARGET` already refuse such links.
4. One sentence in `arch-discover-providers/subroutines/discovery/search-pools-citations.md` tells the researcher not to collect those pages.

Observable result: a network whose research turns up `https://catalog.fscj.edu/programs/5101` while `www.fscj.edu` is a ranked provider freezes no such citation, so dilutor fit never sees it and no page can plan it.

## Why

In `nbco-academy-st-johns-fl-2026-12` the dilutor fit bound program pages on seven ranked providers' sites, the client's included, and writers linked them from info pages (#998). The repair cost 139 links on 51 pages. Assembly's `PROVIDER_WEBSITE_LINKED` missed them: it compares hosts exactly, so `catalog.fscj.edu` passes `www.fscj.edu` (#999), and it is empty on info pages, which run with `EMPTY_GEOGRAPHY`. The cause is split truth: two matchers decide "is this the provider's site" differently, and the stage where citations are born never asks. No reader of `citations.json` needs a provider-site URL.

## Done-criteria

1. A citations build over observations holding, for a provider whose website is `https://www.<provider>/`, a citation on `catalog.<provider>`, one on the bare provider host, one on the client's site, and one whose `probe.final_url` lands on a provider site, writes a `citations.json` with none of them in `citations`, `sources` or `item_sources`, prints one line per drop naming the URL and the provider, and keeps a citation on an unrelated host. Proof: own test at the `build-pools.ts` CLI.
2. On a recorded network whose frozen `citations.json` holds a provider-site URL, `build-pools.ts --check` exits non-zero naming the URL, the provider and the repair (the exact rebuild command with the network's existing `pool-observations.json`, then the dilutor-fit and topic-facts refit, then `predeploy-dilutor-swap.ts <network_id> <url>` for citing pages). Running the printed rebuild command rewrites `citations.json` without the URL, on both the recorded route and the planned, not-live route (`--pages plan`), after which `--check` no longer names it. When the rebuild's observations also hold one new provider-site citation, one new citation whose `probe.final_url` lands on a provider site, and one new unrelated citation, only the unrelated one is appended. Proof: own test at the CLI per route, red on the base for the check. (A,C)
3. A citations build, an append, or a `--check` that finds citations halts naming the missing file when `<output dir>/providers.json` is absent; `--about-titles` and a `--check` that reports `EMPTY` behave as before. Proof: own test at the CLI.
4. A satellite page body linking `https://catalog.<provider>/...` under an anchor that names no provider, on a page with empty geography, is refused at assembly with `OUTBOUND_LINK_UNPLANNED`, and the `outbound_link_unplanned` finding record's remedy holds "cite the provider's website host in plain text, no link". `PROVIDER_WEBSITE_LINKED` and `provider_website_linked` no longer exist in `.claude/`. Proof: own test in the content-weaver contract tests, an assertion on the finding record where assembly or `finding-records.test.ts` reads it, and a repo grep in the implementation report. (A,B)
5. Excluded-provider domain matching in `build-providers.ts` keeps its behavior: a domain entry still drops a provider on that host or any subdomain, and a near-miss host stays. Proof: the existing provider-exclusion tests, unchanged, pass.
