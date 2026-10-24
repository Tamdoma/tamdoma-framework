# Brief: dilutor-probe-identity

## What

The satellite-network audit's dilutor liveness probe (`test-audit-satellite-network/scripts/audit-core.ts`, `fetchDilutorOnce`) stops sending the fabricated Chrome user agent `DILUTOR_USER_AGENT` and sends the runtime's default request identity, the same request headers the sourcing probe `arch-discover-providers/scripts/probe-source.ts` sends. Redirect handling, hop limit, timeout, retry, verdicts and evidence rows are unchanged.

## Why

Tamdoma/tamdoma-framework#313: network-build halted with `DILUTOR_LIVENESS_UNVERIFIED` because dos.ny.gov (Cloudflare) and cdc.gov (Akamai) answer the fake Chrome user agent with 403 or a challenge, while the sourcing probe, which sends Bun's default identity, gets 200 for the same URLs. Every site citing them failed. The fake user agent also breaks the `orchestrator.md` `## Browser Access` rule against UA-spoofed fetches.

## Done-criteria

1. Against one loopback server, the request `probe-source.ts --url <loopback url>` sends and the request the per-site audit's dilutor liveness check sends for a dilutor citing that URL carry identical request header sets (names and values), and neither carries a browser-style user agent.
2. A loopback host that answers 403 with `cf-mitigated: challenge` to a Chrome-style user agent and 200 otherwise is reported `live` by the audit's dilutor liveness check.
