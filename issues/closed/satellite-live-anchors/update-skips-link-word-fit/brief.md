# Brief: update-skips-link-word-fit

## What

`clientLinkSitesForPreview` returns an empty list on an update cycle, so both its callers (the dilutor-fit preview and `build-pools.ts --check`) list no `client_link_sites`, so network-research judges no client-link words on an update run. Fresh plans keep listing and judging them as today. `dilutor-fit.md` states it.

## Why

#1059: on the Good Gene relink, network-research judged new client-link words for six sites, and `network-plan.ts` ignores them on an update run. The model is paid for words nothing reads, and the operator sees words that never reach a page.

## Done-criteria

1. On a throwaway live network with update-cycle history, the dilutor-fit preview's fit input holds `client_link_sites: []` for existing sites, `build-pools.ts --check` does not exit `MISSING_WORDS`, and judgments that still hold `client_links` are refused.
2. On a fresh network, the preview still lists every off-rank branded and partial_match site and still refuses when their words are missing.
