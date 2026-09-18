# Design: go-live-public-resolution

## Binding decisions, verbatim
### go-live-domain-probe/forks/resolution-path.md · Taken
Operator 2026-09-18: "7a | 8a"
Public readiness gate with one resolved target, full certificate verification, four distinct outcomes, local resolver reported separately. Propagation: per-resolver results recorded; success is at least two of three resolvers returning a working IPv4 address; IPv6 recorded, not required. Foreclosed: hostname connect, single designated resolver.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: non-browser flow; unit fixtures cover every failure class with certificate verification on through a local TLS fixture; the live read-only invocation is operator-owned acceptance and its JSON is the artifact. Never mock trust. Agent-owned otherwise.

## Leaf architecture
Owned surfaces: `domain-readiness.ts`, `contracts.ts:287-330`, `deploy-core.ts:960-992,1729,1851`, `data/deploy-log.schema.json`, `data/deploy-error.schema.json`, schema fixtures, `scripts/test/deploy-core.test.ts`.
Interfaces: `resolvePublicAddresses`, `probeTls({address, servername})`, `probeRoutes({address, host})`, `classifyReadiness(outcomes)`.
Exclusions: DNS record creation; Wrangler version; browser-runtime leaves.
Dependencies: none.
Credentials: none for tests. Live acceptance uses the deploy skill's env-bound Cloudflare account credentials as registered by dev-cf-workers-setup; names not enumerated here (env reads declined).

