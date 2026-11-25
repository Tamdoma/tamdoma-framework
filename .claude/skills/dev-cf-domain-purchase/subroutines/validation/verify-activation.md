---
parent_skill: dev-cf-domain-purchase
---

# Verify Activation

`scripts/domain-ready.ts` queries `NS <domain>` once per run at each of the two public resolvers (`https://cloudflare-dns.com/dns-query` and `https://dns.google/resolve`) over DNS-over-HTTPS through the shared `cf-transport` `queryDns`, never the OS resolver. Both calls are awaited, each capped at 5000 ms. The check passes when either resolver returns exactly the zone's nameservers and records `propagation_check` with one attempt per resolver (`resolver`, `outcome`, `nameservers` when answered, `timestamp`) and `min_ttl_seconds` and `max_ttl_seconds` as `null`, because TTLs are not collected. When at least one resolver answered a different set and none matched, the site halts `CF_ZONE_DELEGATION_MISMATCH`, its message naming each resolver's returned set and saying a recent nameserver change needs a later rerun. When no resolver returned a set (NXDOMAIN, no answer or a resolver failure), the site halts `CF_ZONE_DELEGATION_UNVERIFIED` with each resolver's outcome in the halt context. Both halts leave the site's log and state unchanged. There is no polling: rerun the command later.
