---
parent_skill: dev-cf-domain-purchase
---

# Cloudflare Zone Resolve

Read `data/empirical-verification-decisions.json` at startup.

- `auto_zone_branch.status == "enabled"`: consume the captured registration response's zone object and record `zone.branch: "auto"`.
- `blocked_pending_smoke_test` or `disabled`: list zones and create an explicit same-account zone only if absent; record `zone.branch: "explicit"`.

Use shared Cloudflare HTTP, semaphore, idempotency, and halt utilities.
